-- 0011_auth_functions.sql
-- Funções de apoio ao login por CPF (RF-AUT-001/002/003).
-- Supabase Auth é nativamente por e-mail/senha; o CPF é mapeado para um e-mail
-- sintético `{cpf_digits}@cpf.farias-agua.internal` no momento da criação do usuário
-- (ver ADR-002 em docs/architecture/decisions/). Estas funções rodam antes/depois
-- do supabase.auth.signInWithPassword no cliente, sem exigir sessão prévia.

create or replace function login_email_for_cpf(p_cpf text)
returns text
language sql immutable as $$
  select regexp_replace(p_cpf, '\D', '', 'g') || '@cpf.farias-agua.internal';
$$;

-- Consultado ANTES da tentativa de login para bloquear cedo (RF-AUT-002).
create or replace function check_login_allowed(p_cpf text)
returns table (allowed boolean, locked_until timestamptz)
language plpgsql security definer set search_path = public as $$
declare
  v_locked_until timestamptz;
begin
  select up.locked_until into v_locked_until
  from user_profiles up
  where up.cpf = regexp_replace(p_cpf, '\D', '', 'g') and up.active;

  if v_locked_until is not null and v_locked_until > now() then
    return query select false, v_locked_until;
  else
    return query select true, null::timestamptz;
  end if;
end;
$$;

grant execute on function check_login_allowed(text) to anon, authenticated;
grant execute on function login_email_for_cpf(text) to anon, authenticated;

-- Chamado após supabase.auth.signInWithPassword retornar erro de credencial.
create or replace function register_login_failure(p_cpf text)
returns void
language plpgsql security definer set search_path = public as $$
declare
  v_max int;
  v_lock_minutes int;
begin
  select (value #>> '{}')::int into v_max from parameters where key = 'max_login_attempts';
  select (value #>> '{}')::int into v_lock_minutes from parameters where key = 'login_lock_minutes';
  v_max := coalesce(v_max, 5);
  v_lock_minutes := coalesce(v_lock_minutes, 15);

  update user_profiles
  set failed_login_attempts = failed_login_attempts + 1,
      locked_until = case
        when failed_login_attempts + 1 >= v_max then now() + make_interval(mins => v_lock_minutes)
        else locked_until
      end
  where cpf = regexp_replace(p_cpf, '\D', '', 'g');
end;
$$;

grant execute on function register_login_failure(text) to anon, authenticated;

-- Chamado após login bem-sucedido: zera contador e registra último acesso (RF-AUT-003).
create or replace function register_login_success(p_device text default null)
returns void
language plpgsql security definer set search_path = public as $$
begin
  update user_profiles
  set failed_login_attempts = 0,
      locked_until = null,
      last_login_at = now(),
      last_login_device = p_device
  where id = auth.uid();
end;
$$;

grant execute on function register_login_success(text) to authenticated;
