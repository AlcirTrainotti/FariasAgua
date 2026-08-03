-- 0009_rls_policies.sql
-- RLS baseline por menor privilégio (RNF-SEC-001). Ativa RLS em todas as tabelas de negócio
-- e define políticas por papel. Este é o baseline da v1 — revisar por papel antes do go-live
-- (ver checklist docs/releases/production-promotion-checklist.md).

-- ── Funções auxiliares ──────────────────────────────────────────────────────

create or replace function current_profile()
returns user_profiles
language sql stable security definer set search_path = public as $$
  select * from user_profiles where id = auth.uid();
$$;

create or replace function current_role_name()
returns user_role
language sql stable security definer set search_path = public as $$
  select role from user_profiles where id = auth.uid() and active;
$$;

create or replace function current_base_id()
returns uuid
language sql stable security definer set search_path = public as $$
  select base_id from user_profiles where id = auth.uid() and active;
$$;

create or replace function current_employee_id()
returns uuid
language sql stable security definer set search_path = public as $$
  select employee_id from user_profiles where id = auth.uid() and active;
$$;

create or replace function is_back_office()
returns boolean
language sql stable security definer set search_path = public as $$
  select current_role_name() in ('administrador', 'gestor_operacional');
$$;

create or replace function is_read_only_auditor()
returns boolean
language sql stable security definer set search_path = public as $$
  select current_role_name() in ('auditor', 'financeiro');
$$;

-- ── Ativação de RLS ─────────────────────────────────────────────────────────

alter table companies enable row level security;
alter table business_units enable row level security;
alter table bases enable row level security;
alter table employees enable row level security;
alter table user_profiles enable row level security;
alter table parameters enable row level security;
alter table container_types enable row level security;
alter table products enable row level security;
alter table product_prices enable row level security;
alter table customers enable row level security;
alter table customer_addresses enable row level security;
alter table suppliers enable row level security;
alter table supplier_products enable row level security;
alter table vehicles enable row level security;
alter table stock_locations enable row level security;
alter table stock_movements enable row level security;
alter table purchases enable row level security;
alter table purchase_items enable row level security;
alter table vehicle_loads enable row level security;
alter table vehicle_load_items enable row level security;
alter table journeys enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table deliveries enable row level security;
alter table delivery_items enable row level security;
alter table spot_sales enable row level security;
alter table spot_sale_items enable row level security;
alter table payments enable row level security;
alter table journey_closings enable row level security;
alter table occurrences enable row level security;
alter table audit_events enable row level security;

-- ── Catálogo e organização: leitura ampla, escrita restrita ────────────────

create policy org_read on companies for select to authenticated using (true);
create policy org_write on companies for all to authenticated using (is_back_office()) with check (is_back_office());

create policy bu_read on business_units for select to authenticated using (true);
create policy bu_write on business_units for all to authenticated using (is_back_office()) with check (is_back_office());

create policy bases_read on bases for select to authenticated using (true);
create policy bases_write on bases for all to authenticated using (is_back_office()) with check (is_back_office());

create policy container_types_read on container_types for select to authenticated using (true);
create policy container_types_write on container_types for all to authenticated using (is_back_office()) with check (is_back_office());

create policy products_read on products for select to authenticated using (true);
create policy products_write on products for all to authenticated using (is_back_office()) with check (is_back_office());

create policy product_prices_read on product_prices for select to authenticated using (true);
create policy product_prices_write on product_prices for insert to authenticated with check (is_back_office());

create policy customers_read on customers for select to authenticated using (true);
create policy customers_write on customers for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'))
  with check (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'));

create policy customer_addresses_read on customer_addresses for select to authenticated using (true);
create policy customer_addresses_write on customer_addresses for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'))
  with check (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'));

create policy suppliers_read on suppliers for select to authenticated using (true);
create policy suppliers_write on suppliers for all to authenticated using (is_back_office()) with check (is_back_office());

create policy supplier_products_read on supplier_products for select to authenticated using (true);
create policy supplier_products_write on supplier_products for all to authenticated using (is_back_office()) with check (is_back_office());

create policy vehicles_read on vehicles for select to authenticated using (true);
create policy vehicles_write on vehicles for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','estoquista'))
  with check (current_role_name() in ('administrador','gestor_operacional','estoquista'));

-- Entregador pode alterar o status do próprio veículo só enquanto tem jornada aberta nele
-- (ex.: disponivel -> em_rota ao abrir, em_rota -> disponivel ao fechar). RN-012.
create policy vehicles_write_driver on vehicles for update to authenticated
  using (
    current_role_name() = 'entregador'
    and exists (
      select 1 from journeys j
      where j.vehicle_id = vehicles.id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  )
  with check (
    current_role_name() = 'entregador'
    and exists (
      select 1 from journeys j
      where j.vehicle_id = vehicles.id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  );

-- ── Pessoas: dados sensíveis ────────────────────────────────────────────────

create policy employees_read on employees for select to authenticated
  using (is_back_office() or is_read_only_auditor() or id = current_employee_id());
create policy employees_write on employees for all to authenticated using (is_back_office()) with check (is_back_office());

create policy user_profiles_read on user_profiles for select to authenticated
  using (is_back_office() or is_read_only_auditor() or id = auth.uid());
create policy user_profiles_write on user_profiles for all to authenticated using (is_back_office()) with check (is_back_office());
create policy user_profiles_self_update on user_profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy parameters_read on parameters for select to authenticated using (is_back_office());
create policy parameters_write on parameters for all to authenticated using (current_role_name() = 'administrador') with check (current_role_name() = 'administrador');

-- ── Estoque ─────────────────────────────────────────────────────────────────

create policy stock_locations_read on stock_locations for select to authenticated using (true);
create policy stock_locations_write on stock_locations for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','estoquista'))
  with check (current_role_name() in ('administrador','gestor_operacional','estoquista'));

create policy stock_movements_read on stock_movements for select to authenticated
  using (
    is_back_office() or is_read_only_auditor()
    or current_role_name() = 'estoquista'
    or created_by = auth.uid()
    or exists (
      select 1 from journeys j
      join stock_locations sl on sl.vehicle_id = j.vehicle_id
      where j.driver_employee_id = current_employee_id()
        and (sl.id = origin_location_id or sl.id = destination_location_id)
    )
  );

create policy stock_movements_write on stock_movements for insert to authenticated
  with check (
    current_role_name() in ('administrador','gestor_operacional','estoquista')
    or (
      current_role_name() = 'entregador'
      and reference_type in ('delivery','spot_sale','vehicle_load')
      and exists (
        select 1 from journeys j
        join stock_locations sl on sl.vehicle_id = j.vehicle_id
        where j.driver_employee_id = current_employee_id()
          and j.status in ('aberta','em_retorno')
          and (sl.id = origin_location_id or sl.id = destination_location_id)
      )
    )
  );

-- Ledger é append-only: estorno é sempre uma nova linha (RN-009), nunca update/delete.
create policy stock_movements_no_update on stock_movements for update to authenticated using (false);
create policy stock_movements_no_delete on stock_movements for delete to authenticated using (false);

create policy purchases_read on purchases for select to authenticated
  using (is_back_office() or is_read_only_auditor() or current_role_name() = 'estoquista');
create policy purchases_write on purchases for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','estoquista'))
  with check (current_role_name() in ('administrador','gestor_operacional','estoquista'));

create policy purchase_items_read on purchase_items for select to authenticated
  using (exists (select 1 from purchases p where p.id = purchase_id));
create policy purchase_items_write on purchase_items for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','estoquista'))
  with check (current_role_name() in ('administrador','gestor_operacional','estoquista'));

create policy vehicle_loads_read on vehicle_loads for select to authenticated
  using (
    is_back_office() or is_read_only_auditor() or current_role_name() = 'estoquista'
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );
create policy vehicle_loads_write on vehicle_loads for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','estoquista'))
  with check (current_role_name() in ('administrador','gestor_operacional','estoquista'));

create policy vehicle_load_items_read on vehicle_load_items for select to authenticated
  using (exists (select 1 from vehicle_loads vl where vl.id = vehicle_load_id));
create policy vehicle_load_items_write on vehicle_load_items for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','estoquista'))
  with check (current_role_name() in ('administrador','gestor_operacional','estoquista'));

-- ── Operação: jornadas, pedidos, entregas, vendas avulsas ──────────────────

create policy journeys_read on journeys for select to authenticated
  using (is_back_office() or is_read_only_auditor() or driver_employee_id = current_employee_id());
create policy journeys_write_back_office on journeys for all to authenticated
  using (is_back_office()) with check (is_back_office());
create policy journeys_write_driver on journeys for update to authenticated
  using (driver_employee_id = current_employee_id())
  with check (driver_employee_id = current_employee_id());
create policy journeys_insert_driver on journeys for insert to authenticated
  with check (current_role_name() = 'entregador' and driver_employee_id = current_employee_id());

create policy orders_read on orders for select to authenticated
  using (
    is_back_office() or is_read_only_auditor()
    or current_role_name() = 'atendente_vendedor'
    or exists (select 1 from journeys j where j.id = assigned_journey_id and j.driver_employee_id = current_employee_id())
  );
create policy orders_write on orders for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'))
  with check (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'));

create policy order_items_read on order_items for select to authenticated
  using (exists (select 1 from orders o where o.id = order_id));
create policy order_items_write on order_items for all to authenticated
  using (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'))
  with check (current_role_name() in ('administrador','gestor_operacional','atendente_vendedor'));

create policy deliveries_read on deliveries for select to authenticated
  using (
    is_back_office() or is_read_only_auditor()
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );
create policy deliveries_write on deliveries for all to authenticated
  using (
    is_back_office()
    or exists (
      select 1 from journeys j where j.id = journey_id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  )
  with check (
    is_back_office()
    or exists (
      select 1 from journeys j where j.id = journey_id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  );

create policy delivery_items_read on delivery_items for select to authenticated
  using (exists (select 1 from deliveries d where d.id = delivery_id));
create policy delivery_items_write on delivery_items for all to authenticated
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

create policy spot_sales_read on spot_sales for select to authenticated
  using (
    is_back_office() or is_read_only_auditor()
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );
create policy spot_sales_write on spot_sales for all to authenticated
  using (
    is_back_office()
    or exists (
      select 1 from journeys j where j.id = journey_id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  )
  with check (
    is_back_office()
    or exists (
      select 1 from journeys j where j.id = journey_id
        and j.driver_employee_id = current_employee_id()
        and j.status in ('aberta','em_retorno')
    )
  );

create policy spot_sale_items_read on spot_sale_items for select to authenticated
  using (exists (select 1 from spot_sales s where s.id = spot_sale_id));
create policy spot_sale_items_write on spot_sale_items for all to authenticated
  using (
    is_back_office()
    or exists (
      select 1 from spot_sales s join journeys j on j.id = s.journey_id
      where s.id = spot_sale_id and j.driver_employee_id = current_employee_id()
    )
  )
  with check (
    is_back_office()
    or exists (
      select 1 from spot_sales s join journeys j on j.id = s.journey_id
      where s.id = spot_sale_id and j.driver_employee_id = current_employee_id()
    )
  );

-- ── Pagamentos, fechamento e ocorrências ────────────────────────────────────

create policy payments_read on payments for select to authenticated
  using (
    is_back_office() or is_read_only_auditor()
    or created_by = auth.uid()
  );
create policy payments_write on payments for insert to authenticated
  with check (
    is_back_office()
    or current_role_name() in ('entregador','atendente_vendedor','financeiro')
  );
create policy payments_no_update on payments for update to authenticated using (is_back_office());
create policy payments_no_delete on payments for delete to authenticated using (false);

create policy journey_closings_read on journey_closings for select to authenticated
  using (
    is_back_office() or is_read_only_auditor()
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );
create policy journey_closings_insert on journey_closings for insert to authenticated
  with check (
    is_back_office()
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );
-- RN-020: aprovação de fechamento é sempre back-office e nunca o próprio criador (checado também na aplicação).
create policy journey_closings_approve on journey_closings for update to authenticated
  using (is_back_office())
  with check (is_back_office());

create policy occurrences_read on occurrences for select to authenticated
  using (
    is_back_office() or is_read_only_auditor()
    or opened_by = auth.uid() or assigned_to = auth.uid()
    or exists (select 1 from journeys j where j.id = journey_id and j.driver_employee_id = current_employee_id())
  );
create policy occurrences_write on occurrences for all to authenticated
  using (is_back_office() or opened_by = auth.uid() or assigned_to = auth.uid())
  with check (is_back_office() or opened_by = auth.uid());

-- ── Auditoria: leitura restrita, escrita só via trigger (security definer) ─

create policy audit_events_read on audit_events for select to authenticated
  using (is_back_office() or current_role_name() = 'auditor');
create policy audit_events_no_direct_write on audit_events for insert to authenticated using (false) with check (false);
