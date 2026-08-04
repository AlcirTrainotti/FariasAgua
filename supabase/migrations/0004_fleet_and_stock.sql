-- 0004_fleet_and_stock.sql
-- Frota, localizações de estoque e ledger de movimentações (RF-VEI-001, RF-EST-001/002, RF-MOV-001).
-- RN-006/007/008/009/010: todo saldo deriva de movimentações confirmadas; nunca editado direto;
-- saldo negativo proibido salvo exceção; movimento confirmado não é excluído, só estornado;
-- transferência debita origem e credita destino atomicamente.

create table if not exists vehicles (
  id uuid primary key default gen_random_uuid(),
  plate text not null unique,
  model text,
  capacity_units numeric(10,2) not null default 0,
  base_id uuid not null references bases(id),
  status vehicle_status not null default 'disponivel',
  odometer_km numeric(10,1) not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Toda localização de estoque é uma base OU um veículo, nunca ambos (RN-006).
create table if not exists stock_locations (
  id uuid primary key default gen_random_uuid(),
  kind location_kind not null,
  base_id uuid references bases(id),
  vehicle_id uuid references vehicles(id),
  name text not null,
  active boolean not null default true,
  constraint stock_locations_kind_check check (
    (kind = 'base' and base_id is not null and vehicle_id is null) or
    (kind = 'veiculo' and vehicle_id is not null and base_id is null)
  )
);

create unique index if not exists stock_locations_base_unique on stock_locations (base_id) where kind = 'base';
create unique index if not exists stock_locations_vehicle_unique on stock_locations (vehicle_id) where kind = 'veiculo';

-- Ledger imutável de movimentações. Saldo = view agregada (ver stock_balances), nunca coluna editável.
create table if not exists stock_movements (
  id uuid primary key default gen_random_uuid(),
  movement_type movement_type not null,
  product_id uuid references products(id),
  container_type_id uuid references container_types(id),
  quantity numeric(12,2) not null check (quantity > 0),
  origin_location_id uuid references stock_locations(id),
  destination_location_id uuid references stock_locations(id),
  reference_type text,
  reference_id uuid,
  reversed_movement_id uuid references stock_movements(id),
  correlation_id uuid not null default gen_random_uuid(),
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now(),
  constraint stock_movements_location_check check (
    origin_location_id is not null or destination_location_id is not null
  ),
  constraint stock_movements_item_check check (
    product_id is not null or container_type_id is not null
  )
);

comment on column stock_movements.product_id is
  'Nulo quando o movimento é só de casco vazio (devolução avulsa) — nesse caso container_type_id é obrigatório.';

create index if not exists stock_movements_product_idx on stock_movements (product_id, created_at desc);
create index if not exists stock_movements_origin_idx on stock_movements (origin_location_id);
create index if not exists stock_movements_destination_idx on stock_movements (destination_location_id);
create index if not exists stock_movements_reference_idx on stock_movements (reference_type, reference_id);

-- Saldo por localização/produto/tipo de casco, sempre derivado do ledger (RN-007).
create or replace view stock_balances as
with credits as (
  select destination_location_id as location_id, product_id, container_type_id, quantity
  from stock_movements
  where destination_location_id is not null
),
debits as (
  select origin_location_id as location_id, product_id, container_type_id, -quantity as quantity
  from stock_movements
  where origin_location_id is not null
)
select location_id, product_id, container_type_id, sum(quantity)::numeric(14,2) as balance
from (select * from credits union all select * from debits) t
group by location_id, product_id, container_type_id;

comment on view stock_balances is
  'Saldo derivado do ledger stock_movements. Nunca gravar saldo diretamente (RN-007).';

-- Toda base e todo veículo ganham automaticamente sua stock_location (RN-006):
-- ninguém precisa lembrar de criar a localização manualmente.
create or replace function ensure_base_stock_location()
returns trigger language plpgsql as $$
begin
  insert into stock_locations (kind, base_id, name) values ('base', new.id, new.name)
  on conflict (base_id) where kind = 'base' do nothing;
  return new;
end;
$$;

drop trigger if exists bases_stock_location_trigger on bases;
create trigger bases_stock_location_trigger
  after insert on bases
  for each row execute function ensure_base_stock_location();

create or replace function ensure_vehicle_stock_location()
returns trigger language plpgsql as $$
begin
  insert into stock_locations (kind, vehicle_id, name) values ('veiculo', new.id, 'Veículo ' || new.plate)
  on conflict (vehicle_id) where kind = 'veiculo' do nothing;
  return new;
end;
$$;

drop trigger if exists vehicles_stock_location_trigger on vehicles;
create trigger vehicles_stock_location_trigger
  after insert on vehicles
  for each row execute function ensure_vehicle_stock_location();
