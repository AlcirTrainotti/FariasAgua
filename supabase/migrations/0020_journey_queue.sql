-- 0020_journey_queue.sql
-- Fila de jornada (RF-JOR-001), parte 1/2 — schema apenas.
--
-- IMPORTANTE: `ALTER TYPE ... ADD VALUE` não pode ser usado na mesma transação em
-- que o valor novo é referenciado por uma expressão que o Postgres precisa avaliar
-- imediatamente (ex.: predicado de índice) — dá o erro "unsafe use of new value".
-- Por isso este arquivo só adiciona o valor 'fila' ao enum e ajusta as colunas que
-- passam a aceitar nulo; o índice e as funções que efetivamente usam 'fila' ficam
-- em 0021_journey_queue_rpc.sql, que só pode rodar DEPOIS deste (cole e rode este
-- arquivo sozinho, confirme que terminou, só então rode o 0021).

alter type journey_status add value if not exists 'fila';

alter table journeys alter column vehicle_id drop not null;
alter table journeys alter column odometer_start drop not null;
