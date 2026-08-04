-- 0005_purchases_and_loads.sql
-- Compras (base) e carregamento de veículo (RF-CMP-001, RF-CAR-001, RN-011).

create table if not exists purchases (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id),
  base_id uuid not null references bases(id),
  invoice_number text,
  status purchase_status not null default 'rascunho',
  total numeric(12,2) not null default 0,
  created_by uuid references user_profiles(id),
  confirmed_by uuid references user_profiles(id),
  received_by uuid references user_profiles(id),
  created_at timestamptz not null default now(),
  received_at timestamptz
);

create table if not exists purchase_items (
  id uuid primary key default gen_random_uuid(),
  purchase_id uuid not null references purchases(id) on delete cascade,
  product_id uuid not null references products(id),
  quantity numeric(12,2) not null check (quantity > 0),
  unit_price numeric(10,2) not null check (unit_price >= 0)
);

create index if not exists purchase_items_purchase_idx on purchase_items (purchase_id);

-- Carregamento/recarga do veículo. Confirmação gera uma stock_movements do tipo transferência
-- (base -> veículo) por item, validando saldo da base e capacidade do veículo (RN-011) na camada de aplicação.
create table if not exists vehicle_loads (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references vehicles(id),
  base_id uuid not null references bases(id),
  journey_id uuid,
  status load_status not null default 'rascunho',
  created_by uuid references user_profiles(id),
  confirmed_by uuid references user_profiles(id),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);

create table if not exists vehicle_load_items (
  id uuid primary key default gen_random_uuid(),
  vehicle_load_id uuid not null references vehicle_loads(id) on delete cascade,
  product_id uuid not null references products(id),
  container_type_id uuid references container_types(id),
  quantity numeric(12,2) not null check (quantity > 0)
);

create index if not exists vehicle_load_items_load_idx on vehicle_load_items (vehicle_load_id);
