-- 0022_unified_order_for_driver.sql
-- Correções de uso real (2026-08-03):
--
-- 1) "Adicionar venda" (atendente/back-office) nunca deve bloquear a operação: hoje
--    o vendedor preenche a venda inteira e só no fim decide-se, no servidor, se ela
--    vai direto para a jornada ativa do entregador (status 'atribuido') ou fica
--    pendente até ele abrir jornada (status 'pendente', mesmo mecanismo de
--    0019_order_driver_queue.sql). queue_order_for_driver é substituída por
--    create_order_for_driver, que decide isso sozinha — o cliente não escolhe mais
--    "jornada" vs "fila", só o entregador.
-- 2) Pagamento e cascos deixam de ser coletados neste momento: só são confirmados
--    pelo entregador no app, na entrega (complete_delivery), quando ele realmente
--    confere o que voltou do cliente. Por isso create_order_for_driver não recebe
--    pagamento nem casco — só itens.
-- 3) Preço unitário deixa de vir do cliente: create_order_for_driver busca o preço
--    vigente no servidor (mesmo espírito de RN-024), fechando parte do vetor descrito
--    na auditoria de segurança (preço aceito do cliente).
-- 4) orders.delivery_address: endereço de entrega pode ser diferente do cadastro do
--    cliente e é editável no momento da venda; complete_delivery usa esse valor como
--    sugestão ao invés de sempre buscar do cadastro do cliente.

alter table orders add column if not exists delivery_address text;

comment on column orders.delivery_address is
  'Endereço de entrega deste pedido — editável na criação da venda, sobrepõe customers.address como sugestão para o entregador na hora de confirmar a entrega.';

drop function if exists queue_order_for_driver(uuid, uuid, jsonb);

-- p_items: [{"product_id","quantity"}, ...] — preço vem sempre do servidor (vigente).
create or replace function create_order_for_driver(
  p_driver_employee_id uuid,
  p_customer_id uuid,
  p_address text,
  p_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_driver employees%rowtype;
  v_active_journey_id uuid;
  v_order_id uuid;
  v_item record;
  v_price numeric;
  v_has_item boolean := false;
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

  -- Se o entregador já está em rota, o pedido nasce atribuído direto a essa jornada
  -- e aparece para ele em "Pedidos atribuídos" (Jornada); senão fica pendente até
  -- ele abrir jornada, quando é atribuído automaticamente (ver open_journey em
  -- 0021_journey_queue_rpc.sql). A venda nunca é rejeitada por falta de jornada.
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

  return v_order_id;
end;
$$;

grant execute on function create_order_for_driver(uuid, uuid, text, jsonb) to authenticated;
