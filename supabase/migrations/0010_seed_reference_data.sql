-- 0010_seed_reference_data.sql
-- Dados de referência mínimos para qualquer ambiente funcionar (não é dado de demonstração).
-- RN-018: cascos Imperatriz e Life são classificados como não úteis no MVP.
-- Idempotente (ON CONFLICT DO NOTHING) — seguro rodar em dev e produção (docs/governance/environment-strategy.md).

insert into container_types (name, classification) values
  ('Retornável 20L', 'util'),
  ('Retornável 10L', 'util'),
  ('Imperatriz', 'nao_util'),
  ('Life', 'nao_util')
on conflict (name) do nothing;

insert into parameters (key, value, description) values
  ('max_login_attempts', '5', 'Tentativas inválidas antes de bloquear o usuário (RF-AUT-002).'),
  ('login_lock_minutes', '15', 'Minutos de bloqueio após exceder max_login_attempts.')
on conflict (key) do nothing;
