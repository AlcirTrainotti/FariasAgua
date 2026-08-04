-- 0017_atendente_vendedor_vendas.sql
-- Habilita o atendente_vendedor a registrar e visualizar vendas avulsas pela tela de
-- Vendas (RF-VAV-001, RF-DSH-001), não só pelo app do entregador. O papel já podia
-- lançar payments (0009_rls_policies.sql: payments_write já incluía
-- 'atendente_vendedor') — este ajuste completa a mesma intenção nas tabelas
-- spot_sales/spot_sale_items e na RPC register_spot_sale, e dá leitura ampla de
-- vendas/entregas/pagamentos para o papel montar o painel de conferência.

drop policy if exists spot_sales_read on spot_sales;
create policy spot_sales_read on spot_sales for select to authenticated
  using (
    is_back_office() or is_read_only_auditor() or current_role_name() = 'atendente_vendedor'
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );

drop policy if exists spot_sales_write on spot_sales;
create policy spot_sales_write on spot_sales for all to authenticated
  using (
    is_back_office()
    or (
      current_role_name() = 'atendente_vendedor'
      and exists (select 1 from journeys j where j.id = journey_id and j.status in ('aberta','em_retorno'))
    )
    or exists (
      select 1 from journeys j where j.id = journey_id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  )
  with check (
    is_back_office()
    or (
      current_role_name() = 'atendente_vendedor'
      and exists (select 1 from journeys j where j.id = journey_id and j.status in ('aberta','em_retorno'))
    )
    or exists (
      select 1 from journeys j where j.id = journey_id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  );

drop policy if exists deliveries_read on deliveries;
create policy deliveries_read on deliveries for select to authenticated
  using (
    is_back_office() or is_read_only_auditor() or current_role_name() = 'atendente_vendedor'
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );

drop policy if exists payments_read on payments;
create policy payments_read on payments for select to authenticated
  using (
    is_back_office() or is_read_only_auditor() or current_role_name() = 'atendente_vendedor'
    or created_by = auth.uid()
  );

-- register_spot_sale: mesma checagem de UNAUTHORIZED_OPERATION, agora também aceitando
-- atendente_vendedor lançando venda contra qualquer jornada ativa (não só a própria).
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
