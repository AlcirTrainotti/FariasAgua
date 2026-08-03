-- 0008_audit.sql
-- Trilha de auditoria imutável (RF-AUD-001, RN-022, RNF-AUD-001).

create table if not exists audit_events (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  actor_id uuid references user_profiles(id),
  correlation_id uuid,
  before jsonb,
  after jsonb,
  origin text,
  created_at timestamptz not null default now()
);

create index if not exists audit_events_entity_idx on audit_events (entity_type, entity_id, created_at desc);
create index if not exists audit_events_actor_idx on audit_events (actor_id, created_at desc);

-- audit_events nunca é atualizado ou apagado por aplicação: revoga UPDATE/DELETE de authenticated,
-- só INSERT/SELECT conforme política de RLS (ver 0009_rls_policies.sql).

-- Função utilitária genérica para registrar eventos de auditoria a partir de triggers
-- em tabelas operacionais críticas (jornadas, movimentações, fechamentos, pagamentos).
create or replace function log_audit_event()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_actor uuid := auth.uid();
begin
  if tg_op = 'INSERT' then
    insert into audit_events (entity_type, entity_id, action, actor_id, after, origin)
    values (tg_table_name, new.id, 'insert', v_actor, to_jsonb(new), 'db_trigger');
    return new;
  elsif tg_op = 'UPDATE' then
    insert into audit_events (entity_type, entity_id, action, actor_id, before, after, origin)
    values (tg_table_name, new.id, 'update', v_actor, to_jsonb(old), to_jsonb(new), 'db_trigger');
    return new;
  elsif tg_op = 'DELETE' then
    insert into audit_events (entity_type, entity_id, action, actor_id, before, origin)
    values (tg_table_name, old.id, 'delete', v_actor, to_jsonb(old), 'db_trigger');
    return old;
  end if;
  return null;
end;
$$;

do $$
declare
  t text;
begin
  foreach t in array array[
    'journeys', 'stock_movements', 'journey_closings', 'payments',
    'deliveries', 'spot_sales', 'vehicle_loads', 'occurrences'
  ]
  loop
    execute format(
      'drop trigger if exists %I_audit_trigger on %I;
       create trigger %I_audit_trigger
       after insert or update or delete on %I
       for each row execute function log_audit_event();',
      t, t, t, t
    );
  end loop;
end $$;
