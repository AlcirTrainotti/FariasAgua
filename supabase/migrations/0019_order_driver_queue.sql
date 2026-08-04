-- 0019_order_driver_queue.sql
-- Fila de pedido para um entregador específico (RF-DIS-001): quando não há jornada
-- ativa, atendente/back-office ainda pode registrar a venda contra o entregador —
-- fica pendente em `orders` até ele abrir jornada, e é atribuída automaticamente
-- nesse momento (ver open_journey em 0021_journey_queue_rpc.sql).

alter table orders add column if not exists preferred_driver_employee_id uuid references employees(id);

comment on column orders.preferred_driver_employee_id is
  'Entregador para quem o pedido foi colocado na fila antes de existir jornada ativa (RF-DIS-001).';

create index if not exists orders_preferred_driver_idx on orders (preferred_driver_employee_id) where status = 'pendente';

-- p_items: [{"product_id","quantity","unit_price"}, ...]
create or replace function queue_order_for_driver(
  p_driver_employee_id uuid,
  p_customer_id uuid,
  p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_driver employees%rowtype;
  v_order_id uuid;
  v_item record;
  v_has_item boolean := false;
begin
  if not is_back_office() and current_role_name() <> 'atendente_vendedor' then
    raise exception 'UNAUTHORIZED_OPERATION: apenas atendente/gestor/admin colocam pedido na fila.';
  end if;

  select * into v_driver from employees where id = p_driver_employee_id;
  if v_driver.id is null or v_driver.role <> 'entregador' or not v_driver.active then
    raise exception 'VALIDATION_ERROR: entregador inválido ou inativo.';
  end if;
  if v_driver.base_id is null then
    raise exception 'VALIDATION_ERROR: entregador sem base cadastrada.';
  end if;

  insert into orders (customer_id, base_id, status, priority, preferred_driver_employee_id, created_by)
  values (p_customer_id, v_driver.base_id, 'pendente', 0, p_driver_employee_id, auth.uid())
  returning id into v_order_id;

  for v_item in select * from jsonb_to_recordset(p_items)
    as x(product_id uuid, quantity numeric, unit_price numeric)
  loop
    if v_item.quantity is null or v_item.quantity <= 0 or v_item.unit_price is null or v_item.unit_price < 0 then
      raise exception 'VALIDATION_ERROR: item de pedido inválido.';
    end if;
    insert into order_items (order_id, product_id, quantity, unit_price)
    values (v_order_id, v_item.product_id, v_item.quantity, v_item.unit_price);
    v_has_item := true;
  end loop;

  if not v_has_item then
    raise exception 'VALIDATION_ERROR: pedido precisa de ao menos um item.';
  end if;

  return v_order_id;
end;
$$;

grant execute on function queue_order_for_driver(uuid, uuid, jsonb) to authenticated;
