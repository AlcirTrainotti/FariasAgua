-- 0012_operational_rpc.sql
-- Comandos transacionais do fluxo operacional crítico (ADR-001: API-first, comandos explícitos).
-- RNF-REL-001: comandos críticos são transacionais — cada função abaixo roda em uma única
-- transação implícita do PL/pgSQL; se qualquer validação falhar, nada é gravado.
-- Erros usam o prefixo dos códigos estáveis de docs/api/api-contract-v1.md (ex.: 'INSUFFICIENT_STOCK: ...')
-- para o cliente conseguir mapear a mensagem para um código conhecido.

-- ── UC-001: abrir jornada ────────────────────────────────────────────────────
create or replace function open_journey(p_vehicle_id uuid, p_odometer_start numeric)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_employee_id uuid := current_employee_id();
  v_base_id uuid;
  v_status vehicle_status;
  v_active boolean;
  v_journey_id uuid;
begin
  if current_role_name() <> 'entregador' then
    raise exception 'UNAUTHORIZED_OPERATION: apenas entregadores abrem jornada.';
  end if;
  if v_employee_id is null then
    raise exception 'UNAUTHORIZED_OPERATION: usuário sem funcionário vinculado.';
  end if;

  select base_id, status, active into v_base_id, v_status, v_active
  from vehicles where id = p_vehicle_id for update;

  if v_base_id is null then
    raise exception 'RESOURCE_NOT_FOUND: veículo não encontrado.';
  end if;
  if not v_active or v_status <> 'disponivel' then
    raise exception 'VEHICLE_NOT_AVAILABLE: veículo bloqueado, em manutenção ou já em rota.';
  end if;
  if exists (select 1 from journeys where driver_employee_id = v_employee_id and status in ('aberta','em_retorno')) then
    raise exception 'DRIVER_ALREADY_IN_JOURNEY: já existe uma jornada aberta para este entregador.';
  end if;

  insert into journeys (vehicle_id, driver_employee_id, base_id, status, odometer_start, opened_by)
  values (p_vehicle_id, v_employee_id, v_base_id, 'aberta', p_odometer_start, auth.uid())
  returning id into v_journey_id;

  update vehicles set status = 'em_rota' where id = p_vehicle_id;

  return v_journey_id;
end;
$$;

grant execute on function open_journey(uuid, numeric) to authenticated;

-- ── UC-002: carregar veículo (base -> veículo) ──────────────────────────────
-- p_items: [{"product_id": "...", "container_type_id": null, "quantity": 10}, ...]
create or replace function load_vehicle(p_vehicle_id uuid, p_journey_id uuid, p_items jsonb)
returns uuid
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
begin
  if current_role_name() not in ('administrador','gestor_operacional','estoquista') then
    raise exception 'UNAUTHORIZED_OPERATION: apenas estoquista/gestor/admin carregam veículo.';
  end if;

  select base_id, capacity_units into v_base_id, v_capacity from vehicles where id = p_vehicle_id;
  if v_base_id is null then
    raise exception 'RESOURCE_NOT_FOUND: veículo não encontrado.';
  end if;

  select id into v_base_location from stock_locations where base_id = v_base_id and kind = 'base';
  select id into v_vehicle_location from stock_locations where vehicle_id = p_vehicle_id and kind = 'veiculo';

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

  return v_load_id;
end;
$$;

grant execute on function load_vehicle(uuid, uuid, jsonb) to authenticated;

-- ── UC-004: concluir entrega ─────────────────────────────────────────────────
-- p_items: [{"product_id","quantity","container_type_id","containers_collected"}]
-- p_payment: {"method","amount","amount_expected","change_given","divergence_reason"}
create or replace function complete_delivery(
  p_journey_id uuid,
  p_customer_id uuid,
  p_order_id uuid,
  p_address text,
  p_items jsonb,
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
    as x(product_id uuid, quantity numeric, container_type_id uuid, containers_collected int)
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

    insert into delivery_items (delivery_id, product_id, quantity, container_type_id, containers_collected)
    values (v_delivery_id, v_item.product_id, v_item.quantity, v_item.container_type_id, coalesce(v_item.containers_collected, 0));

    -- Saída do produto entregue (RN-016).
    insert into stock_movements (movement_type, product_id, quantity, origin_location_id, reference_type, reference_id, created_by)
    values ('saida', v_item.product_id, v_item.quantity, v_vehicle_location, 'delivery', v_delivery_id, auth.uid());

    -- Entrada dos cascos recolhidos do cliente, se houver.
    if v_item.container_type_id is not null and coalesce(v_item.containers_collected, 0) > 0 then
      insert into stock_movements (movement_type, container_type_id, quantity, destination_location_id, reference_type, reference_id, created_by)
      values ('entrada', v_item.container_type_id, v_item.containers_collected, v_vehicle_location, 'delivery', v_delivery_id, auth.uid());
    end if;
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

grant execute on function complete_delivery(uuid, uuid, uuid, text, jsonb, jsonb) to authenticated;

-- ── UC-005: venda avulsa (mesmas validações da entrega, sem pedido prévio) ──
create or replace function register_spot_sale(
  p_journey_id uuid,
  p_customer_id uuid,
  p_walk_in_name text,
  p_address text,
  p_items jsonb,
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
  if v_journey.driver_employee_id <> current_employee_id() and not is_back_office() then
    raise exception 'UNAUTHORIZED_OPERATION: venda avulsa só pode ser registrada pelo entregador da jornada.';
  end if;
  if v_journey.status not in ('aberta','em_retorno') then
    raise exception 'JOURNEY_INVALID_STATE: jornada não está ativa (RN-017).';
  end if;

  select id into v_vehicle_location from stock_locations where vehicle_id = v_journey.vehicle_id and kind = 'veiculo';

  insert into spot_sales (journey_id, customer_id, walk_in_name, status, address, created_by)
  values (p_journey_id, p_customer_id, p_walk_in_name, 'concluida', p_address, auth.uid())
  returning id into v_sale_id;

  for v_item in select * from jsonb_to_recordset(p_items)
    as x(product_id uuid, quantity numeric, unit_price numeric, container_type_id uuid, containers_collected int)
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

    insert into spot_sale_items (spot_sale_id, product_id, quantity, unit_price, container_type_id, containers_collected)
    values (v_sale_id, v_item.product_id, v_item.quantity, v_item.unit_price, v_item.container_type_id, coalesce(v_item.containers_collected, 0));

    insert into stock_movements (movement_type, product_id, quantity, origin_location_id, reference_type, reference_id, created_by)
    values ('saida', v_item.product_id, v_item.quantity, v_vehicle_location, 'spot_sale', v_sale_id, auth.uid());

    if v_item.container_type_id is not null and coalesce(v_item.containers_collected, 0) > 0 then
      insert into stock_movements (movement_type, container_type_id, quantity, destination_location_id, reference_type, reference_id, created_by)
      values ('entrada', v_item.container_type_id, v_item.containers_collected, v_vehicle_location, 'spot_sale', v_sale_id, auth.uid());
    end if;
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

grant execute on function register_spot_sale(uuid, uuid, text, text, jsonb, jsonb) to authenticated;

-- ── UC-006 (parte 1): iniciar retorno ────────────────────────────────────────
create or replace function start_journey_return(p_journey_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update journeys
  set status = 'em_retorno', return_started_at = now()
  where id = p_journey_id
    and driver_employee_id = current_employee_id()
    and status = 'aberta';

  if not found then
    raise exception 'JOURNEY_INVALID_STATE: jornada não encontrada ou não está aberta.';
  end if;
end;
$$;

grant execute on function start_journey_return(uuid) to authenticated;

-- ── UC-006 (parte 2): registrar fechamento (pendente de aprovação, RN-021) ──
create or replace function submit_journey_closing(
  p_journey_id uuid,
  p_odometer_end numeric,
  p_stock_ok boolean,
  p_containers_ok boolean,
  p_payments_ok boolean,
  p_divergence_notes text
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_closing_id uuid;
begin
  if not exists (
    select 1 from journeys
    where id = p_journey_id and driver_employee_id = current_employee_id() and status in ('aberta','em_retorno')
  ) then
    raise exception 'CLOSING_NOT_ALLOWED: jornada não encontrada ou não pertence ao entregador.';
  end if;

  if not (p_stock_ok and p_containers_ok and p_payments_ok) and coalesce(p_divergence_notes, '') = '' then
    raise exception 'VALIDATION_ERROR: divergência no fechamento exige justificativa (RN-019).';
  end if;

  insert into journey_closings (
    journey_id, status, stock_ok, containers_ok, payments_ok,
    odometer_end, divergence_notes, closed_by, closed_at
  ) values (
    p_journey_id, 'pendente', p_stock_ok, p_containers_ok, p_payments_ok,
    p_odometer_end, p_divergence_notes, auth.uid(), now()
  )
  on conflict (journey_id) do update set
    status = 'pendente', stock_ok = excluded.stock_ok, containers_ok = excluded.containers_ok,
    payments_ok = excluded.payments_ok, odometer_end = excluded.odometer_end,
    divergence_notes = excluded.divergence_notes, closed_by = excluded.closed_by, closed_at = excluded.closed_at,
    approved_by = null, approved_at = null
  returning id into v_closing_id;

  update journeys set status = 'em_retorno', odometer_end = p_odometer_end
  where id = p_journey_id and status = 'aberta';

  return v_closing_id;
end;
$$;

grant execute on function submit_journey_closing(uuid, numeric, boolean, boolean, boolean, text) to authenticated;

-- ── UC-006 (parte 3): aprovar fechamento (RN-020: aprovador ≠ executor) ─────
create or replace function approve_journey_closing(p_closing_id uuid, p_approved boolean, p_notes text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_closing journey_closings%rowtype;
begin
  if not is_back_office() then
    raise exception 'UNAUTHORIZED_OPERATION: só gestor/administrador aprovam fechamento.';
  end if;

  select * into v_closing from journey_closings where id = p_closing_id for update;
  if v_closing.id is null then
    raise exception 'RESOURCE_NOT_FOUND: fechamento não encontrado.';
  end if;
  if v_closing.closed_by = auth.uid() then
    raise exception 'UNAUTHORIZED_OPERATION: aprovador não pode ser quem solicitou o fechamento (RN-020).';
  end if;

  update journey_closings
  set status = case when p_approved then 'aprovado' else 'rejeitado' end,
      approved_by = auth.uid(),
      approved_at = now(),
      divergence_notes = coalesce(p_notes, divergence_notes)
  where id = p_closing_id;

  if p_approved then
    update journeys j
    set status = 'fechada', closed_at = now()
    from vehicles v
    where j.id = v_closing.journey_id and v.id = j.vehicle_id;

    update vehicles set status = 'disponivel'
    where id = (select vehicle_id from journeys where id = v_closing.journey_id);
  end if;
end;
$$;

grant execute on function approve_journey_closing(uuid, boolean, text) to authenticated;

-- ── UC-007: estornar movimentação de estoque ────────────────────────────────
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

  select * into v_original from stock_movements where id = p_movement_id;
  if v_original.id is null then
    raise exception 'RESOURCE_NOT_FOUND: movimentação não encontrada.';
  end if;
  if exists (select 1 from stock_movements where reversed_movement_id = p_movement_id) then
    raise exception 'CONCURRENT_STOCK_MODIFICATION: movimentação já foi estornada.';
  end if;

  -- Estorno = movimento espelhado (origem/destino invertidos), preservando o original (RN-009).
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
