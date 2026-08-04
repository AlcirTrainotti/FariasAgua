-- 0016_purchase_containers_rpc.sql
-- Modela o giro físico da compra (RF-CMP-001): a base leva cascos vazios (úteis e não
-- úteis) até o fornecedor e volta com produtos cheios. Antes só o lado "produto cheio"
-- existia; agora register_purchase debita os cascos da base no mesmo lançamento que
-- confirma a compra, e receive_purchase credita os produtos na base — ambos
-- transacionais, seguindo o padrão de 0012_operational_rpc.sql (ADR-001, RNF-REL-001).

create table if not exists purchase_container_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases(id) on delete cascade,
  container_type_id uuid not null references container_types(id),
  quantity numeric(12,2) not null check (quantity > 0)
);

create index if not exists purchase_container_items_purchase_idx on purchase_container_items (purchase_id);

alter table purchase_container_items enable row level security;

create policy purchase_container_items_read on purchase_container_items for select to authenticated
  using (exists (select 1 from purchases p where p.id = purchase_id));
create policy purchase_container_items_write on purchase_container_items for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','estoquista'))
  with check (current_role_name() in ('administrador','gestor_operacional','estoquista'));

-- ── Registrar compra: confirma a compra e já debita os cascos levados ao fornecedor ──
-- p_product_items: [{"product_id","quantity","unit_price"}, ...] — produtos cheios esperados na volta.
-- p_container_items: [{"container_type_id","quantity"}, ...] — cascos (úteis e/ou não úteis) entregues na ida.
create or replace function register_purchase(
  p_supplier_id uuid,
  p_base_id uuid,
  p_invoice_number text,
  p_product_items jsonb,
  p_container_items jsonb
) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_base_location uuid;
  v_purchase_id uuid;
  v_item record;
  v_total numeric := 0;
  v_available numeric;
  v_has_product boolean := false;
begin
  if current_role_name() not in ('administrador','gestor_operacional','estoquista') then
    raise exception 'UNAUTHORIZED_OPERATION: apenas estoquista/gestor/admin registram compra.';
  end if;

  select id into v_base_location from stock_locations where base_id = p_base_id and kind = 'base';
  if v_base_location is null then
    raise exception 'RESOURCE_NOT_FOUND: base não encontrada.';
  end if;

  -- RN-008: saldo negativo proibido — confere o saldo de cada casco antes de debitar qualquer um.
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

    -- Saída dos cascos da base rumo ao fornecedor — troca física pelo produto cheio.
    insert into stock_movements (
      movement_type, container_type_id, quantity, origin_location_id, reference_type, reference_id, created_by
    ) values (
      'saida', v_item.container_type_id, v_item.quantity, v_base_location, 'purchase', v_purchase_id, auth.uid()
    );
  end loop;

  return v_purchase_id;
end;
$$;

grant execute on function register_purchase(uuid, uuid, text, jsonb, jsonb) to authenticated;

-- ── Receber compra: credita os produtos cheios na base e fecha a compra ─────────────
create or replace function receive_purchase(p_purchase_id uuid)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_purchase purchases%rowtype;
  v_base_location uuid;
  v_item record;
begin
  if current_role_name() not in ('administrador','gestor_operacional','estoquista') then
    raise exception 'UNAUTHORIZED_OPERATION: apenas estoquista/gestor/admin recebem compra.';
  end if;

  select * into v_purchase from purchases where id = p_purchase_id for update;
  if v_purchase.id is null then
    raise exception 'RESOURCE_NOT_FOUND: compra não encontrada.';
  end if;
  if v_purchase.status <> 'confirmada' then
    raise exception 'PURCHASE_INVALID_STATE: compra não está confirmada.';
  end if;

  select id into v_base_location from stock_locations where base_id = v_purchase.base_id and kind = 'base';

  for v_item in select * from purchase_items where purchase_id = p_purchase_id
  loop
    insert into stock_movements (
      movement_type, product_id, quantity, destination_location_id, reference_type, reference_id, created_by
    ) values (
      'entrada', v_item.product_id, v_item.quantity, v_base_location, 'purchase', p_purchase_id, auth.uid()
    );
  end loop;

  update purchases set status = 'recebida', received_by = auth.uid(), received_at = now()
  where id = p_purchase_id;
end;
$$;

grant execute on function receive_purchase(uuid) to authenticated;
