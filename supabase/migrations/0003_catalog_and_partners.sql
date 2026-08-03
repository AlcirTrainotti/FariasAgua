-- 0003_catalog_and_partners.sql
-- Catálogo de produtos/cascos e parceiros de negócio (RF-PRD-001, RF-CLI-001, RF-FOR-001, RN-018, RN-024).

create table if not exists container_types (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  classification container_class not null,
  active boolean not null default true
);

comment on column container_types.classification is
  'RN-018: cascos Imperatriz e Life são classificados como não úteis no MVP.';

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  unit text not null default 'un',
  volume_l numeric(6,2),
  requires_container boolean not null default false,
  container_type_id uuid references container_types(id),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- RN-024: alteração de preço gera histórico e vigência; preço atual = maior valid_from sem valid_to.
create table if not exists product_prices (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references products(id),
  price numeric(10,2) not null check (price >= 0),
  valid_from timestamptz not null default now(),
  valid_to timestamptz,
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists product_prices_product_idx on product_prices (product_id, valid_from desc);

create table if not exists customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  document text,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists customer_addresses (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id),
  label text,
  address text not null,
  lat numeric(9,6),
  lng numeric(9,6),
  is_default boolean not null default false
);

create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  document text,
  phone text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists supplier_products (
  id uuid primary key default gen_random_uuid(),
  supplier_id uuid not null references suppliers(id),
  product_id uuid not null references products(id),
  price numeric(10,2) not null check (price >= 0),
  valid_from timestamptz not null default now(),
  valid_to timestamptz
);

create index if not exists supplier_products_supplier_idx on supplier_products (supplier_id, product_id, valid_from desc);
