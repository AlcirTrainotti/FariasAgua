-- 0006_journeys_orders_deliveries.sql
-- Núcleo operacional: jornada, pedidos, entregas e venda avulsa.
-- RF-JOR-001, RF-PED-001, RF-DIS-001, RF-ENT-001, RF-VAV-001, RN-003/004/005/012/013/014/015/016/017.

create table if not exists journeys (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id),
  driver_employee_id uuid not null references employees(id),
  base_id uuid not null references bases(id),
  status journey_status not null default 'aberta',
  odometer_start numeric(10,1) not null,
  odometer_end numeric(10,1),
  opened_by uuid references user_profiles(id),
  started_at timestamptz not null default now(),
  return_started_at timestamptz,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);

-- RN-003/004: no máximo uma jornada aberta por motorista e por veículo.
create unique index if not exists journeys_one_open_per_driver
  on journeys (driver_employee_id)
  where status in ('aberta', 'em_retorno');

create unique index if not exists journeys_one_open_per_vehicle
  on journeys (vehicle_id)
  where status in ('aberta', 'em_retorno');

alter table vehicle_loads
  add constraint vehicle_loads_journey_fk foreign key (journey_id) references journeys(id);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  base_id uuid not null references bases(id),
  status order_status not null default 'pendente',
  priority int not null default 0,
  assigned_journey_id uuid references journeys(id),
  position int,
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity numeric(12,2) not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0)
);

create index if not exists order_items_order_idx on order_items (order_id);
create index if not exists orders_assigned_journey_idx on orders (assigned_journey_id);

create table if not exists deliveries (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references journeys(id),
  order_id uuid references orders(id),
  customer_id uuid references customers(id),
  status delivery_status not null default 'pendente',
  address text,
  lat numeric(9,6),
  lng numeric(9,6),
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists delivery_items (
  id uuid primary key default gen_random_uuid(),
  delivery_id uuid not null references deliveries(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity numeric(12,2) not null check (quantity > 0),
  container_type_id uuid references container_types(id),
  containers_collected int not null default 0
);

create index if not exists delivery_items_delivery_idx on delivery_items (delivery_id);
create index if not exists deliveries_journey_idx on deliveries (journey_id);

-- Venda avulsa: mesmas validações de entrega, sem pedido prévio (RF-VAV-001, UC-005).
create table if not exists spot_sales (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references journeys(id),
  customer_id uuid references customers(id),
  walk_in_name text,
  status delivery_status not null default 'concluida',
  address text,
  lat numeric(9,6),
  lng numeric(9,6),
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists spot_sale_items (
  id uuid primary key default gen_random_uuid(),
  spot_sale_id uuid not null references spot_sales(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity numeric(12,2) not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0),
  container_type_id uuid references container_types(id),
  containers_collected int not null default 0
);

create index if not exists spot_sale_items_sale_idx on spot_sale_items (spot_sale_id);
create index if not exists spot_sales_journey_idx on spot_sales (journey_id);
