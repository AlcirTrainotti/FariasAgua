-- 0015_container_alert_parameter.sql
-- Parâmetro configurável para o alerta de acúmulo de cascos não úteis (Imperatriz/Life,
-- RN-018) na tela de Estoque, e função de leitura acessível a qualquer usuário
-- autenticado — a tabela parameters é restrita a back-office (0009_rls_policies.sql),
-- mas o alerta precisa aparecer também para estoquista/atendente/financeiro/auditor,
-- que enxergam a tela de Estoque sem serem is_back_office(). Mesmo padrão de bypass
-- controlado usado em check_login_allowed (0011_auth_functions.sql).

insert into parameters (key, value, description) values
  ('non_useful_container_alert_threshold', '60',
   'Quantidade de cascos não úteis (Imperatriz/Life) acumulados numa base que dispara alerta na tela de Estoque.')
on conflict (key) do nothing;

create or replace function get_non_useful_container_alert_threshold()
returns numeric
language sql stable security definer set search_path = public as $$
  select coalesce(
    (select (value #>> '{}')::numeric from parameters where key = 'non_useful_container_alert_threshold'),
    60
  );
$$;

grant execute on function get_non_useful_container_alert_threshold() to authenticated;
