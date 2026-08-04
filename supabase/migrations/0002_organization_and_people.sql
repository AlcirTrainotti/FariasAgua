-- 0002_organization_and_people.sql
-- Empresa, unidades, bases, funcionários e perfil de usuário (RF-ORG-001, RF-USR-001).

create table if not exists companies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cnpj text unique,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists business_units (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references companies(id),
  name text not null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists bases (
  id uuid primary key default gen_random_uuid(),
  business_unit_id uuid not null references business_units(id),
  name text not null,
  is_main boolean not null default false,
  address text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Garante no máximo uma base principal por unidade de negócio.
create unique index if not exists bases_one_main_per_unit
  on bases (business_unit_id)
  where is_main;

create table if not exists employees (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  cpf text not null unique,
  phone text,
  role user_role not null,
  base_id uuid references bases(id),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Perfil vinculado ao usuário de autenticação do Supabase (auth.users).
-- RF-AUT-001/002/003: autenticação por CPF, bloqueio de tentativas, perfil e auditoria de acesso.
create table if not exists user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  employee_id uuid references employees(id),
  cpf text not null unique,
  role user_role not null,
  base_id uuid references bases(id),
  active boolean not null default true,
  failed_login_attempts int not null default 0,
  locked_until timestamptz,
  last_login_at timestamptz,
  last_login_device text,
  created_at timestamptz not null default now()
);

create table if not exists parameters (
  key text primary key,
  value jsonb not null,
  description text,
  updated_at timestamptz not null default now(),
  updated_by uuid references user_profiles(id)
);

comment on table parameters is 'Parâmetros operacionais (ex.: max_login_attempts, capacidade padrão). RNF-SEC-001/RF-AUT-002.';
