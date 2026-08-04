-- 0018_container_deposit_and_returns.sql
-- Duas mudanças relacionadas a casco em entrega/venda avulsa:
--
-- 1) products.container_deposit_price: valor cobrado quando o casco vinculado ao
--    produto não volta na troca. O cálculo de cobrança em si acontece no cliente
--    (mesmo padrão já usado para unit_price/amount_expected) — aqui só guardamos o
--    valor de referência.
--
-- 2) Devolução de casco deixa de ser um campo por item vendido (um produto, um tipo
--    de casco) e passa a ser uma lista própria por entrega/venda avulsa, podendo
--    misturar cascos úteis e não úteis na mesma operação — o que o modelo anterior
--    não permitia. delivery_items/spot_sale_items mantêm as colunas antigas
--    (container_type_id, containers_collected) por compatibilidade de leitura do
--    histórico, mas complete_delivery/register_spot_sale passam a gravar as
--    devoluções nas tabelas novas abaixo.

alter table products add column if not exists container_deposit_price numeric(10,2);

comment on column products.container_deposit_price is
  'Valor cobrado quando o casco deste produto (requires_container) não é devolvido na troca (entrega/venda avulsa).';

create table if not exists delivery_container_items (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references deliveries(id) on delete cascade,
  container_type_id uuid not null references container_types(id),
  quantity numeric(12,2) not null check (quantity > 0)
);
create index if not exists delivery_container_items_delivery_idx on delivery_container_items (delivery_id);

create table if not exists spot_sale_container_items (
  id uuid primary key default gen_random_uuid(),
  spot_sale_id uuid not null references spot_sales(id) on delete cascade,
  container_type_id uuid not null references container_types(id),
  quantity numeric(12,2) not null check (quantity > 0)
);
create index if not exists spot_sale_container_items_sale_idx on spot_sale_container_items (spot_sale_id);

alter table delivery_container_items enable row level security;
alter table spot_sale_container_items enable row level security;

create policy delivery_container_items_read on delivery_container_items for select to authenticated
  using (exists (select 1 from deliveries d where d.id = delivery_id));
create policy delivery_container_items_write on delivery_container_items for all to authenticated
  using (
    is_back_office()
    or exists (
      select 1 from deliveries d join journeys j on j.id = d.journey_id
      where d.id = delivery_id and j.driver_employee_id = current_employee_id()
    )
  )
  with check (
    is_back_office()
    or exists (
      select 1 from deliveries d join journeys j on j.id = d.journey_id
      where d.id = delivery_id and j.driver_employee_id = current_employee_id()
    )
  );

create policy spot_sale_container_items_read on spot_sale_container_items for select to authenticated
  using (exists (select 1 from spot_sales s where s.id = spot_sale_id));
create policy spot_sale_container_items_write on spot_sale_container_items for all to authenticated
  using (
    is_back_office()
    or current_role_name() = 'atendente_vendedor'
    or exists (
      select 1 from spot_sales s join journeys j on j.id = s.journey_id
      where s.id = spot_sale_id and j.driver_employee_id = current_employee_id()
    )
  )
  with check (
    is_back_office()
    or current_role_name() = 'atendente_vendedor'
    or exists (
      select 1 from spot_sales s join journeys j on j.id = s.journey_id
      where s.id = spot_sale_id and j.driver_employee_id = current_employee_id()
    )
  );

-- ── complete_delivery: agora recebe p_container_items separado de p_items ──────────
drop function if exists complete_delivery(uuid, uuid, uuid, text, jsonb, jsonb);

create or replace function complete_delivery(
  p_journey_id uuid,
  p_customer_id uuid,
  p_order_id uuid,
  p_address text,
  p_items jsonb,
  p_container_items jsonb,
  p_payment jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_journey journeys%rowtype;
  v_vehicle_location uuid;
  v_delivery_id uuid;
  v_item record;
  v_available numeric;
  v_amount numeric := (p_payment->>'amount')::numeric;
  v_expected numeric := (p_payment->>'amount_expected')::numeric;
  v_divergent boolean;
begin
  select * into v_journey from journeys where id = p_journey_id for update;
  if v_journey.id is null then
    raise exception 'RESOURCE_NOT_FOUND: jornada não encontrada.';
  end if;
  if v_journey.driver_employee_id <> current_employee_id() and not is_back_office() then
    raise exception 'UNAUTHORIZED_OPERATION: entrega só pode ser registrada pelo entregador da jornada.';
  end if;
  if v_journey.status not in ('aberta','em_retorno') then
    raise exception 'JOURNEY_INVALID_STATE: jornada não está ativa.';
  end if;

  select id into v_vehicle_location from stock_locations where vehicle_id = v_journey.vehicle_id and kind = 'veiculo';

  insert into deliveries (journey_id, order_id, customer_id, status, address, created_by, completed_at)
  values (p_journey_id, p_order_id, p_customer_id, 'concluida', p_address, auth.uid(), now())
  returning id into v_delivery_id;

  for v_item in select * from jsonb_to_recordset(p_items)
    as x(product_id uuid, quantity numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'DELIVERY_INVALID_QUANTITY: quantidade inválida na entrega.';
    end if;

    select coalesce(sum(balance), 0) into v_available
    from stock_balances
    where location_id = v_vehicle_location and product_id is not distinct from v_item.product_id;

    if v_available < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK: estoque insuficiente no veículo para concluir a entrega (RN-015).';
    end if;

    insert into delivery_items (delivery_id, product_id, quantity)
    values (v_delivery_id, v_item.product_id, v_item.quantity);

    -- Saída do produto entregue (RN-016).
    insert into stock_movements (movement_type, product_id, quantity, origin_location_id, reference_type, reference_id, created_by)
    values ('saida', v_item.product_id, v_item.quantity, v_vehicle_location, 'delivery', v_delivery_id, auth.uid());
  end loop;

  -- Cascos devolvidos pelo cliente — lista própria, pode misturar útil e não útil (RN-018).
  for v_item in select * from jsonb_to_recordset(p_container_items)
    as x(container_type_id uuid, quantity numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'VALIDATION_ERROR: quantidade de casco inválida.';
    end if;

    insert into delivery_container_items (delivery_id, container_type_id, quantity)
    values (v_delivery_id, v_item.container_type_id, v_item.quantity);

    insert into stock_movements (movement_type, container_type_id, quantity, destination_location_id, reference_type, reference_id, created_by)
    values ('entrada', v_item.container_type_id, v_item.quantity, v_vehicle_location, 'delivery', v_delivery_id, auth.uid());
  end loop;

  v_divergent := v_amount is distinct from v_expected;
  if v_divergent and coalesce(p_payment->>'divergence_reason', '') = '' then
    raise exception 'PAYMENT_REQUIRED: divergência de pagamento exige justificativa (RN-019).';
  end if;

  insert into payments (reference_type, reference_id, method, amount, amount_expected, change_given, divergent, divergence_reason, created_by)
  values (
    'delivery', v_delivery_id, (p_payment->>'method')::payment_method,
    v_amount, v_expected, coalesce((p_payment->>'change_given')::numeric, 0),
    v_divergent, p_payment->>'divergence_reason', auth.uid()
  );

  if p_order_id is not null then
    update orders set status = 'concluido' where id = p_order_id;
  end if;

  return v_delivery_id;
end;
$$;

grant execute on function complete_delivery(uuid, uuid, uuid, text, jsonb, jsonb, jsonb) to authenticated;

-- ── register_spot_sale: mesma mudança (p_container_items separado) ─────────────────
drop function if exists register_spot_sale(uuid, uuid, text, text, jsonb, jsonb);

create or replace function register_spot_sale(
  p_journey_id uuid,
  p_customer_id uuid,
  p_walk_in_name text,
  p_address text,
  p_items jsonb,
  p_container_items jsonb,
  p_payment jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_journey journeys%rowtype;
  v_vehicle_location uuid;
  v_sale_id uuid;
  v_item record;
  v_available numeric;
  v_amount numeric := (p_payment->>'amount')::numeric;
  v_expected numeric := (p_payment->>'amount_expected')::numeric;
  v_divergent boolean;
begin
  select * into v_journey from journeys where id = p_journey_id for update;
  if v_journey.id is null then
    raise exception 'RESOURCE_NOT_FOUND: jornada não encontrada.';
  end if;
  if v_journey.driver_employee_id <> current_employee_id()
     and not is_back_office()
     and current_role_name() <> 'atendente_vendedor' then
    raise exception 'UNAUTHORIZED_OPERATION: venda avulsa só pode ser registrada pelo entregador da jornada, atendente ou back-office.';
  end if;
  if v_journey.status not in ('aberta','em_retorno') then
    raise exception 'JOURNEY_INVALID_STATE: jornada não está ativa (RN-017).';
  end if;

  select id into v_vehicle_location from stock_locations where vehicle_id = v_journey.vehicle_id and kind = 'veiculo';

  insert into spot_sales (journey_id, customer_id, walk_in_name, status, address, created_by)
  values (p_journey_id, p_customer_id, p_walk_in_name, 'concluida', p_address, auth.uid())
  returning id into v_sale_id;

  for v_item in select * from jsonb_to_recordset(p_items)
    as x(product_id uuid, quantity numeric, unit_price numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'DELIVERY_INVALID_QUANTITY: quantidade inválida na venda avulsa.';
    end if;

    select coalesce(sum(balance), 0) into v_available
    from stock_balances
    where location_id = v_vehicle_location and product_id is not distinct from v_item.product_id;

    if v_available < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK: estoque insuficiente no veículo para a venda avulsa.';
    end if;

    insert into spot_sale_items (spot_sale_id, product_id, quantity, unit_price)
    values (v_sale_id, v_item.product_id, v_item.quantity, v_item.unit_price);

    insert into stock_movements (movement_type, product_id, quantity, origin_location_id, reference_type, reference_id, created_by)
    values ('saida', v_item.product_id, v_item.quantity, v_vehicle_location, 'spot_sale', v_sale_id, auth.uid());
  end loop;

  for v_item in select * from jsonb_to_recordset(p_container_items)
    as x(container_type_id uuid, quantity numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'VALIDATION_ERROR: quantidade de casco inválida.';
    end if;

    insert into spot_sale_container_items (spot_sale_id, container_type_id, quantity)
    values (v_sale_id, v_item.container_type_id, v_item.quantity);

    insert into stock_movements (movement_type, container_type_id, quantity, destination_location_id, reference_type, reference_id, created_by)
    values ('entrada', v_item.container_type_id, v_item.quantity, v_vehicle_location, 'spot_sale', v_sale_id, auth.uid());
  end loop;

  v_divergent := v_amount is distinct from v_expected;
  if v_divergent and coalesce(p_payment->>'divergence_reason', '') = '' then
    raise exception 'PAYMENT_REQUIRED: divergência de pagamento exige justificativa (RN-019).';
  end if;

  insert into payments (reference_type, reference_id, method, amount, amount_expected, change_given, divergent, divergence_reason, created_by)
  values (
    'spot_sale', v_sale_id, (p_payment->>'method')::payment_method,
    v_amount, v_expected, coalesce((p_payment->>'change_given')::numeric, 0),
    v_divergent, p_payment->>'divergence_reason', auth.uid()
  );

  return v_sale_id;
end;
$$;

grant execute on function register_spot_sale(uuid, uuid, text, text, jsonb, jsonb, jsonb) to authenticated;
