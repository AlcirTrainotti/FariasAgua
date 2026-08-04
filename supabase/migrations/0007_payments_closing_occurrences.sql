-- 0007_payments_closing_occurrences.sql
-- Pagamentos, fechamento de jornada e ocorrências (RF-PAG-001, RF-RET-001, RF-FEC-001, RF-OCO-001,
-- RN-019, RN-020, RN-021).

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  reference_type text not null check (reference_type in ('delivery', 'spot_sale')),
  reference_id uuid not null,
  method payment_method not null,
  amount numeric(10,2) not null check (amount >= 0),
  amount_expected numeric(10,2) not null check (amount_expected >= 0),
  change_given numeric(10,2) not null default 0,
  divergent boolean not null default false,
  divergence_reason text,
  created_by uuid references user_profiles(id),
  created_at timestamptz not null default now()
);

create index if not exists payments_reference_idx on payments (reference_type, reference_id);

-- RN-019: divergência de pagamento exige justificativa (aplicado na camada de serviço:
-- se amount <> amount_expected, divergence_reason é obrigatório).

create table if not exists journey_closings (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null unique references journeys(id),
  status closing_status not null default 'pendente',
  stock_ok boolean not null default false,
  containers_ok boolean not null default false,
  payments_ok boolean not null default false,
  odometer_end numeric(10,1),
  divergence_notes text,
  closed_by uuid references user_profiles(id),
  approved_by uuid references user_profiles(id),
  closed_at timestamptz,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint journey_closings_approver_check check (
    approved_by is null or closed_by is null or approved_by <> closed_by
  )
);

comment on constraint journey_closings_approver_check on journey_closings is
  'RN-020: usuário executor não aprova o próprio ajuste/fechamento relevante.';

create table if not exists occurrences (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid references journeys(id),
  delivery_id uuid references deliveries(id),
  category text not null,
  description text not null,
  status occurrence_status not null default 'aberta',
  assigned_to uuid references user_profiles(id),
  opened_by uuid references user_profiles(id),
  opened_at timestamptz not null default now(),
  closed_by uuid references user_profiles(id),
  closed_at timestamptz
);

create index if not exists occurrences_journey_idx on occurrences (journey_id);
create index if not exists occurrences_status_idx on occurrences (status);
