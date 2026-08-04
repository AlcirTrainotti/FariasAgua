-- 0023_security_hardening_p0.sql
-- Correções P0 da auditoria de segurança de 2026-08-03
-- (docs/reviews/auditoria-implementacao-2026-08-03.md):
--
-- C-01 — Elevação de privilégio: user_profiles_self_update permitia a qualquer
--   usuário autenticado alterar role/base_id/active da própria linha (RLS não
--   restringe coluna). Nenhum ponto do frontend usa esse caminho — autoatendimento
--   já passa só por update_own_profile() (0013), que só toca employees.photo_url e
--   employees.phone. Removida.
--
-- C-02 — Escrita direta contornava as RPCs em tabelas operacionais críticas
--   (jornadas, pedidos, entregas, vendas avulsas, compras, carregamentos,
--   fechamentos, pagamentos, estoque). Nenhum ponto do frontend escreve direto
--   nessas tabelas (só usa as RPCs SECURITY DEFINER de 0012/0016/0018/0021) —
--   confirmado antes de remover. As RPCs continuam funcionando: rodam como o
--   owner da função (postgres), que tem BYPASSRLS, então nunca dependeram dessas
--   políticas. Isso também fecha A-04 (aprovação de fechamento só via RPC, que já
--   valida closed_by <> approved_by, RN-020).
--
-- C-03 / A-02 — Saldo negativo sob concorrência e estorno duplicado: as RPCs que
--   debitam saldo liam `stock_balances` e só depois inseriam o movimento, sem
--   travar nada entre as duas operações — duas transações concorrentes podiam ler
--   o mesmo saldo disponível e ambas debitarem, ficando negativo. Adicionado
--   `pg_advisory_xact_lock` por localização antes de checar/debitar saldo em
--   load_vehicle, complete_delivery, register_spot_sale e register_purchase.
--   Estorno duplicado agora é impedido por índice único parcial, não só pela
--   checagem em aplicação.
--
-- A-01 — Idempotência: comandos que movimentam dinheiro/estoque (entrega, venda
--   avulsa, compra, carregamento, registro de pedido) ganham parâmetro opcional
--   p_idempotency_key; repetir a mesma chave devolve o mesmo resultado em vez de
--   duplicar a operação (retry de rede/duplo clique).
--
-- A-03 — Preço aceito do cliente: register_spot_sale usava o unit_price enviado
--   no JSON do item. Passa a buscar o preço vigente no servidor, como
--   create_order_for_driver já faz desde 0021.

-- ── Tabela de chaves de idempotência (RN-023) ───────────────────────────────

create table if not exists idempotency_keys (
  key text primary key,
  endpoint text not null,
  response_id uuid,
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now()
);

alter table idempotency_keys enable row level security;

create policy idempotency_keys_read on idempotency_keys for select to authenticated
  using (created_by = auth.uid() or is_back_office());
-- Escrita só pelas próprias RPCs (SECURITY DEFINER, bypassa RLS) — sem policy de
-- INSERT/UPDATE direto para authenticated, mesmo espírito do restante deste arquivo.

-- ── C-01 ─────────────────────────────────────────────────────────────────────

drop policy if exists user_profiles_self_update on user_profiles;

-- ── C-02: revogar escrita direta nas tabelas operacionais críticas ─────────
-- (mantém as políticas de leitura já existentes — só remove insert/update/delete/for-all)

drop policy if exists journeys_write_back_office on journeys;
drop policy if exists journeys_write_driver on journeys;
drop policy if exists journeys_insert_driver on journeys;

drop policy if exists orders_write on orders;
drop policy if exists order_items_write on order_items;

drop policy if exists deliveries_write on deliveries;
drop policy if exists delivery_items_write on delivery_items;
drop policy if exists delivery_container_items_write on delivery_container_items;

drop policy if exists spot_sales_write on spot_sales;
drop policy if exists spot_sale_items_write on spot_sale_items;
drop policy if exists spot_sale_container_items_write on spot_sale_container_items;

drop policy if exists purchases_write on purchases;
drop policy if exists purchase_items_write on purchase_items;
drop policy if exists purchase_container_items_write on purchase_container_items;

drop policy if exists vehicle_loads_write on vehicle_loads;
drop policy if exists vehicle_load_items_write on vehicle_load_items;

drop policy if exists journey_closings_insert on journey_closings;
drop policy if exists journey_closings_approve on journey_closings;

drop policy if exists payments_write on payments;

drop policy if exists stock_movements_write on stock_movements;

-- ── load_vehicle: lock por localização + idempotência ───────────────────────

drop function if exists load_vehicle(uuid, uuid, jsonb);

create or replace function load_vehicle(
  p_vehicle_id uuid,
  p_journey_id uuid,
  p_items jsonb,
  p_idempotency_key text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_base_id uuid;
  v_base_location uuid;
  v_vehicle_location uuid;
  v_capacity numeric;
  v_load_id uuid;
  v_item record;
  v_available numeric;
  v_total_qty numeric := 0;
  v_existing uuid;
begin
  if current_role_name() not in ('administrador','gestor_operacional','estoquista') then
    raise exception 'UNAUTHORIZED_OPERATION: apenas estoquista/gestor/admin carregam veículo.';
  end if;

  if p_idempotency_key is not null then
    select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
    if v_existing is not null then
      return v_existing;
    end if;
    begin
      insert into idempotency_keys (key, endpoint, created_by) values (p_idempotency_key, 'load_vehicle', auth.uid());
    exception when unique_violation then
      select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
      if v_existing is not null then
        return v_existing;
      end if;
      raise exception 'IDEMPOTENCY_CONFLICT: comando com esta chave já está em processamento, tente novamente.';
    end;
  end if;

  select base_id, capacity_units into v_base_id, v_capacity from vehicles where id = p_vehicle_id;
  if v_base_id is null then
    raise exception 'RESOURCE_NOT_FOUND: veículo não encontrado.';
  end if;

  select id into v_base_location from stock_locations where base_id = v_base_id and kind = 'base';
  select id into v_vehicle_location from stock_locations where vehicle_id = p_vehicle_id and kind = 'veiculo';

  -- C-03: trava as duas localizações envolvidas antes de checar/debitar saldo,
  -- em ordem determinística (evita deadlock com outra transação concorrente).
  if v_base_location < v_vehicle_location then
    perform pg_advisory_xact_lock(hashtext(v_base_location::text));
    perform pg_advisory_xact_lock(hashtext(v_vehicle_location::text));
  else
    perform pg_advisory_xact_lock(hashtext(v_vehicle_location::text));
    perform pg_advisory_xact_lock(hashtext(v_base_location::text));
  end if;

  insert into vehicle_loads (vehicle_id, base_id, journey_id, status, created_by)
  values (p_vehicle_id, v_base_id, p_journey_id, 'rascunho', auth.uid())
  returning id into v_load_id;

  for v_item in select * from jsonb_to_recordset(p_items)
    as x(product_id uuid, container_type_id uuid, quantity numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'VALIDATION_ERROR: quantidade inválida no carregamento.';
    end if;

    select coalesce(sum(balance), 0) into v_available
    from stock_balances
    where location_id = v_base_location
      and product_id is not distinct from v_item.product_id
      and container_type_id is not distinct from v_item.container_type_id;

    if v_available < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK: saldo insuficiente na base para o item do carregamento.';
    end if;

    insert into vehicle_load_items (vehicle_load_id, product_id, container_type_id, quantity)
    values (v_load_id, v_item.product_id, v_item.container_type_id, v_item.quantity);

    insert into stock_movements (
      movement_type, product_id, container_type_id, quantity,
      origin_location_id, destination_location_id, reference_type, reference_id, created_by
    ) values (
      'transferencia', v_item.product_id, v_item.container_type_id, v_item.quantity,
      v_base_location, v_vehicle_location, 'vehicle_load', v_load_id, auth.uid()
    );

    v_total_qty := v_total_qty + v_item.quantity;
  end loop;

  if v_total_qty > v_capacity then
    raise exception 'VEHICLE_NOT_AVAILABLE: carregamento excede a capacidade do veículo (RN-011).';
  end if;

  update vehicle_loads set status = 'confirmado', confirmed_by = auth.uid(), confirmed_at = now()
  where id = v_load_id;

  if p_idempotency_key is not null then
    update idempotency_keys set response_id = v_load_id where key = p_idempotency_key;
  end if;

  return v_load_id;
end;
$$;

grant execute on function load_vehicle(uuid, uuid, jsonb, text) to authenticated;

-- ── complete_delivery: lock por localização + idempotência ──────────────────

drop function if exists complete_delivery(uuid, uuid, uuid, text, jsonb, jsonb, jsonb);

create or replace function complete_delivery(
  p_journey_id uuid,
  p_customer_id uuid,
  p_order_id uuid,
  p_address text,
  p_items jsonb,
  p_container_items jsonb,
  p_payment jsonb,
  p_idempotency_key text default null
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
  v_existing uuid;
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

  if p_idempotency_key is not null then
    select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
    if v_existing is not null then
      return v_existing;
    end if;
    begin
      insert into idempotency_keys (key, endpoint, created_by) values (p_idempotency_key, 'complete_delivery', auth.uid());
    exception when unique_violation then
      select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
      if v_existing is not null then
        return v_existing;
      end if;
      raise exception 'IDEMPOTENCY_CONFLICT: comando com esta chave já está em processamento, tente novamente.';
    end;
  end if;

  select id into v_vehicle_location from stock_locations where vehicle_id = v_journey.vehicle_id and kind = 'veiculo';

  -- C-03: uma única localização (o veículo) é debitada/creditada nesta RPC.
  perform pg_advisory_xact_lock(hashtext(v_vehicle_location::text));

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

    insert into stock_movements (movement_type, product_id, quantity, origin_location_id, reference_type, reference_id, created_by)
    values ('saida', v_item.product_id, v_item.quantity, v_vehicle_location, 'delivery', v_delivery_id, auth.uid());
  end loop;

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

  if p_idempotency_key is not null then
    update idempotency_keys set response_id = v_delivery_id where key = p_idempotency_key;
  end if;

  return v_delivery_id;
end;
$$;

grant execute on function complete_delivery(uuid, uuid, uuid, text, jsonb, jsonb, jsonb, text) to authenticated;

-- ── register_spot_sale: lock, idempotência e preço vigente no servidor (A-03) ──

drop function if exists register_spot_sale(uuid, uuid, text, text, jsonb, jsonb, jsonb);

create or replace function register_spot_sale(
  p_journey_id uuid,
  p_customer_id uuid,
  p_walk_in_name text,
  p_address text,
  p_items jsonb,
  p_container_items jsonb,
  p_payment jsonb,
  p_idempotency_key text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_journey journeys%rowtype;
  v_vehicle_location uuid;
  v_sale_id uuid;
  v_item record;
  v_available numeric;
  v_price numeric;
  v_amount numeric := (p_payment->>'amount')::numeric;
  v_expected numeric := (p_payment->>'amount_expected')::numeric;
  v_divergent boolean;
  v_existing uuid;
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

  if p_idempotency_key is not null then
    select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
    if v_existing is not null then
      return v_existing;
    end if;
    begin
      insert into idempotency_keys (key, endpoint, created_by) values (p_idempotency_key, 'register_spot_sale', auth.uid());
    exception when unique_violation then
      select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
      if v_existing is not null then
        return v_existing;
      end if;
      raise exception 'IDEMPOTENCY_CONFLICT: comando com esta chave já está em processamento, tente novamente.';
    end;
  end if;

  select id into v_vehicle_location from stock_locations where vehicle_id = v_journey.vehicle_id and kind = 'veiculo';

  perform pg_advisory_xact_lock(hashtext(v_vehicle_location::text));

  insert into spot_sales (journey_id, customer_id, walk_in_name, status, address, created_by)
  values (p_journey_id, p_customer_id, p_walk_in_name, 'concluida', p_address, auth.uid())
  returning id into v_sale_id;

  -- A-03: preço unitário nunca vem do cliente — é sempre o vigente no servidor.
  for v_item in select * from jsonb_to_recordset(p_items)
    as x(product_id uuid, quantity numeric)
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

    select price into v_price from product_prices
    where product_id = v_item.product_id and valid_to is null;

    if v_price is null then
      raise exception 'VALIDATION_ERROR: produto sem preço vigente cadastrado.';
    end if;

    insert into spot_sale_items (spot_sale_id, product_id, quantity, unit_price)
    values (v_sale_id, v_item.product_id, v_item.quantity, v_price);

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

  if p_idempotency_key is not null then
    update idempotency_keys set response_id = v_sale_id where key = p_idempotency_key;
  end if;

  return v_sale_id;
end;
$$;

grant execute on function register_spot_sale(uuid, uuid, text, text, jsonb, jsonb, jsonb, text) to authenticated;

-- ── register_purchase: lock por base + idempotência ─────────────────────────

drop function if exists register_purchase(uuid, uuid, text, jsonb, jsonb);

create or replace function register_purchase(
  p_supplier_id uuid,
  p_base_id uuid,
  p_invoice_number text,
  p_product_items jsonb,
  p_container_items jsonb,
  p_idempotency_key text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_base_location uuid;
  v_purchase_id uuid;
  v_item record;
  v_total numeric := 0;
  v_available numeric;
  v_has_product boolean := false;
  v_existing uuid;
begin
  if current_role_name() not in ('administrador','gestor_operacional','estoquista') then
    raise exception 'UNAUTHORIZED_OPERATION: apenas estoquista/gestor/admin registram compra.';
  end if;

  if p_idempotency_key is not null then
    select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
    if v_existing is not null then
      return v_existing;
    end if;
    begin
      insert into idempotency_keys (key, endpoint, created_by) values (p_idempotency_key, 'register_purchase', auth.uid());
    exception when unique_violation then
      select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
      if v_existing is not null then
        return v_existing;
      end if;
      raise exception 'IDEMPOTENCY_CONFLICT: comando com esta chave já está em processamento, tente novamente.';
    end;
  end if;

  select id into v_base_location from stock_locations where base_id = p_base_id and kind = 'base';
  if v_base_location is null then
    raise exception 'RESOURCE_NOT_FOUND: base não encontrada.';
  end if;

  perform pg_advisory_xact_lock(hashtext(v_base_location::text));

  for v_item in select * from jsonb_to_recordset(p_container_items)
    as x(container_type_id uuid, quantity numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'VALIDATION_ERROR: quantidade de casco inválida.';
    end if;
    select coalesce(sum(balance), 0) into v_available
    from stock_balances
    where location_id = v_base_location and container_type_id = v_item.container_type_id;
    if v_available < v_item.quantity then
      raise exception 'INSUFFICIENT_STOCK: saldo de cascos insuficiente na base para levar ao fornecedor.';
    end if;
  end loop;

  for v_item in select * from jsonb_to_recordset(p_product_items)
    as x(product_id uuid, quantity numeric, unit_price numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 or v_item.unit_price is null or v_item.unit_price < 0 then
      raise exception 'VALIDATION_ERROR: item de compra inválido.';
    end if;
    v_total := v_total + v_item.quantity * v_item.unit_price;
    v_has_product := true;
  end loop;

  if not v_has_product then
    raise exception 'VALIDATION_ERROR: compra precisa de ao menos um produto.';
  end if;

  insert into purchases (supplier_id, base_id, invoice_number, status, total, created_by, confirmed_by)
  values (p_supplier_id, p_base_id, p_invoice_number, 'confirmada', v_total, auth.uid(), auth.uid())
  returning id into v_purchase_id;

  for v_item in select * from jsonb_to_recordset(p_product_items)
    as x(product_id uuid, quantity numeric, unit_price numeric)
  loop
    insert into purchase_items (purchase_id, product_id, quantity, unit_price)
    values (v_purchase_id, v_item.product_id, v_item.quantity, v_item.unit_price);
  end loop;

  for v_item in select * from jsonb_to_recordset(p_container_items)
    as x(container_type_id uuid, quantity numeric)
  loop
    insert into purchase_container_items (purchase_id, container_type_id, quantity)
    values (v_purchase_id, v_item.container_type_id, v_item.quantity);

    insert into stock_movements (
      movement_type, container_type_id, quantity, origin_location_id, reference_type, reference_id, created_by
    ) values (
      'saida', v_item.container_type_id, v_item.quantity, v_base_location, 'purchase', v_purchase_id, auth.uid()
    );
  end loop;

  if p_idempotency_key is not null then
    update idempotency_keys set response_id = v_purchase_id where key = p_idempotency_key;
  end if;

  return v_purchase_id;
end;
$$;

grant execute on function register_purchase(uuid, uuid, text, jsonb, jsonb, text) to authenticated;

-- ── create_order_for_driver: idempotência ───────────────────────────────────

drop function if exists create_order_for_driver(uuid, uuid, text, jsonb);

create or replace function create_order_for_driver(
  p_driver_employee_id uuid,
  p_customer_id uuid,
  p_address text,
  p_items jsonb,
  p_idempotency_key text default null
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_driver employees%rowtype;
  v_active_journey_id uuid;
  v_order_id uuid;
  v_item record;
  v_price numeric;
  v_has_item boolean := false;
  v_existing uuid;
begin
  if not is_back_office() and current_role_name() <> 'atendente_vendedor' then
    raise exception 'UNAUTHORIZED_OPERATION: apenas atendente/gestor/admin registram venda.';
  end if;

  select * into v_driver from employees where id = p_driver_employee_id;
  if v_driver.id is null or v_driver.role <> 'entregador' or not v_driver.active then
    raise exception 'VALIDATION_ERROR: entregador inválido ou inativo.';
  end if;
  if v_driver.base_id is null then
    raise exception 'VALIDATION_ERROR: entregador sem base cadastrada.';
  end if;
  if p_customer_id is null then
    raise exception 'VALIDATION_ERROR: venda precisa de um cliente cadastrado.';
  end if;

  if p_idempotency_key is not null then
    select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
    if v_existing is not null then
      return v_existing;
    end if;
    begin
      insert into idempotency_keys (key, endpoint, created_by) values (p_idempotency_key, 'create_order_for_driver', auth.uid());
    exception when unique_violation then
      select response_id into v_existing from idempotency_keys where key = p_idempotency_key;
      if v_existing is not null then
        return v_existing;
      end if;
      raise exception 'IDEMPOTENCY_CONFLICT: comando com esta chave já está em processamento, tente novamente.';
    end;
  end if;

  select id into v_active_journey_id from journeys
  where driver_employee_id = p_driver_employee_id and status in ('aberta', 'em_retorno')
  limit 1;

  if v_active_journey_id is not null then
    insert into orders (customer_id, base_id, status, priority, assigned_journey_id, delivery_address, created_by)
    values (p_customer_id, v_driver.base_id, 'atribuido', 0, v_active_journey_id, p_address, auth.uid())
    returning id into v_order_id;
  else
    insert into orders (customer_id, base_id, status, priority, preferred_driver_employee_id, delivery_address, created_by)
    values (p_customer_id, v_driver.base_id, 'pendente', 0, p_driver_employee_id, p_address, auth.uid())
    returning id into v_order_id;
  end if;

  for v_item in select * from jsonb_to_recordset(p_items)
    as x(product_id uuid, quantity numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 then
      raise exception 'VALIDATION_ERROR: quantidade inválida no item do pedido.';
    end if;

    select price into v_price from product_prices
    where product_id = v_item.product_id and valid_to is null;

    if v_price is null then
      raise exception 'VALIDATION_ERROR: produto sem preço vigente cadastrado.';
    end if;

    insert into order_items (order_id, product_id, quantity, unit_price)
    values (v_order_id, v_item.product_id, v_item.quantity, v_price);
    v_has_item := true;
  end loop;

  if not v_has_item then
    raise exception 'VALIDATION_ERROR: pedido precisa de ao menos um item.';
  end if;

  if p_idempotency_key is not null then
    update idempotency_keys set response_id = v_order_id where key = p_idempotency_key;
  end if;

  return v_order_id;
end;
$$;

grant execute on function create_order_for_driver(uuid, uuid, text, jsonb, text) to authenticated;

-- ── reverse_stock_movement: impedir estorno duplicado por constraint (A-02) ──

create unique index if not exists stock_movements_reversed_movement_unique
  on stock_movements (reversed_movement_id)
  where reversed_movement_id is not null;

create or replace function reverse_stock_movement(p_movement_id uuid, p_reason text)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_original stock_movements%rowtype;
  v_reversal_id uuid;
begin
  if not is_back_office() then
    raise exception 'UNAUTHORIZED_OPERATION: só gestor/administrador estornam movimentações.';
  end if;
  if coalesce(p_reason, '') = '' then
    raise exception 'VALIDATION_ERROR: estorno exige motivo.';
  end if;

  select * into v_original from stock_movements where id = p_movement_id for update;
  if v_original.id is null then
    raise exception 'RESOURCE_NOT_FOUND: movimentação não encontrada.';
  end if;

  -- A checagem abaixo cobre o caso comum; o índice único em
  -- stock_movements_reversed_movement_unique é quem garante a regra mesmo sob
  -- concorrência (duas transações tentando estornar o mesmo movimento ao mesmo
  -- tempo — a segunda falha na inserção, não só nesta leitura).
  if exists (select 1 from stock_movements where reversed_movement_id = p_movement_id) then
    raise exception 'CONCURRENT_STOCK_MODIFICATION: movimentação já foi estornada.';
  end if;

  insert into stock_movements (
    movement_type, product_id, container_type_id, quantity,
    origin_location_id, destination_location_id, reference_type, reference_id,
    reversed_movement_id, correlation_id, created_by
  ) values (
    'estorno', v_original.product_id, v_original.container_type_id, v_original.quantity,
    v_original.destination_location_id, v_original.origin_location_id, v_original.reference_type, v_original.reference_id,
    p_movement_id, v_original.correlation_id, auth.uid()
  ) returning id into v_reversal_id;

  return v_reversal_id;
end;
$$;

grant execute on function reverse_stock_movement(uuid, text) to authenticated;
