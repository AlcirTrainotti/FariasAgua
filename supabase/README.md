# Migrações Supabase — Farias Água

Schema completo do MVP (ver `docs/functional/`, `docs/business-rules/` e
`docs/architecture/`). Arquivos numerados em `migrations/`, aplicar em ordem.

## Como aplicar num projeto novo (`farias-agua-dev` ou `farias-agua`)

1. Crie o projeto no [Supabase Dashboard](https://supabase.com/dashboard) com o
   nome correspondente ao ambiente (`docs/governance/environment-strategy.md`).
2. Abra **SQL Editor** no projeto e rode cada arquivo de `migrations/`, em
   ordem numérica (`0001_...` até `0023_...`), colando o conteúdo e executando
   um de cada vez (não cole vários arquivos juntos — ver nota sobre 0020/0021
   abaixo).
   Alternativa: instale a [Supabase CLI](https://supabase.com/docs/guides/cli),
   rode `supabase link --project-ref <ref>` e depois `supabase db push`.
3. Copie a URL e a `anon key` do projeto (Project Settings → API) para
   `.env.local` na raiz do repositório (ver `.env.example`).
4. Crie o primeiro usuário (administrador) manualmente — é o único que precisa
   disso, os próximos são criados pela própria tela de Usuários (ver passo 5):
   crie a conta em **Authentication → Add user**, e-mail
   `{cpf}@cpf.farias-agua.internal` (ver ADR-002), senha temporária, com
   **Auto Confirm User** marcado. Depois, no SQL Editor:

   ```sql
   with new_employee as (
     insert into employees (name, cpf, role, active)
     values ('Nome Completo', '00000000000', 'administrador', true)
     returning id
   )
   insert into user_profiles (id, employee_id, cpf, role, active)
   select '<uuid-do-usuario-criado-no-auth>'::uuid, id, '00000000000', 'administrador', true
   from new_employee;
   ```

5. Faça deploy da Edge Function `create-user` (precisa da
   [Supabase CLI](https://supabase.com/docs/guides/cli)):

   ```bash
   supabase link --project-ref <ref-do-projeto>
   supabase functions deploy create-user
   ```

   A partir daí, a tela de Usuários cria login + funcionário + perfil numa
   única ação (só administrador/gestor pode chamar — a função verifica o
   papel de quem chama antes de usar a service role).

## Ordem e conteúdo dos arquivos

| Arquivo | Conteúdo |
|---|---|
| `0001_extensions_and_enums.sql` | Extensões e tipos enumerados |
| `0002_organization_and_people.sql` | Empresa, unidades, bases, funcionários, perfil de usuário |
| `0003_catalog_and_partners.sql` | Produtos, cascos, clientes, fornecedores |
| `0004_fleet_and_stock.sql` | Veículos, localizações de estoque, ledger de movimentações |
| `0005_purchases_and_loads.sql` | Compras e carregamento de veículo |
| `0006_journeys_orders_deliveries.sql` | Jornadas, pedidos, entregas, vendas avulsas |
| `0007_payments_closing_occurrences.sql` | Pagamentos, fechamento de jornada, ocorrências |
| `0008_audit.sql` | Trilha de auditoria (triggers genéricos) |
| `0009_rls_policies.sql` | Funções auxiliares e políticas RLS por papel |
| `0010_seed_reference_data.sql` | Tipos de casco e parâmetros mínimos (idempotente) |
| `0011_auth_functions.sql` | Login por CPF (ver ADR-002) |
| `0012_operational_rpc.sql` | Comandos transacionais do fluxo crítico (UC-001 a UC-007) |
| `0013_photos_and_storage.sql` | Foto de produto/perfil, buckets de storage, `update_own_profile()` |
| `0014_partner_addresses.sql` | Coluna `address` em `suppliers` e `customers` |
| `0015_container_alert_parameter.sql` | Parâmetro e função de alerta de acúmulo de cascos não úteis |
| `0016_purchase_containers_rpc.sql` | `purchase_container_items` + RPCs `register_purchase`/`receive_purchase` |
| `0017_atendente_vendedor_vendas.sql` | RLS e `register_spot_sale` habilitando atendente_vendedor a lançar vendas |
| `0018_container_deposit_and_returns.sql` | `products.container_deposit_price`; devolução de casco vira lista própria (`delivery_container_items`/`spot_sale_container_items`), podendo misturar útil e não útil na mesma entrega/venda; `complete_delivery`/`register_spot_sale` recebem `p_container_items` separado |
| `0019_order_driver_queue.sql` | `orders.preferred_driver_employee_id` + RPC `queue_order_for_driver`: coloca um pedido na fila de um entregador sem jornada ativa |
| `0020_journey_queue.sql` | Status `fila` em jornada (sem veículo) e colunas que passam a aceitar nulo — só schema, sem usar o valor novo do enum na mesma transação (ver nota abaixo) |
| `0021_journey_queue_rpc.sql` | Continuação de 0020: índice `journeys_one_open_per_driver` incluindo `'fila'`, RPC `queue_journey_for_driver`, `open_journey` passa a assumir a jornada em fila e atribuir os pedidos pendentes do entregador — **precisa rodar depois de 0020 já commitado** |
| `0022_unified_order_for_driver.sql` | `orders.delivery_address`; `queue_order_for_driver` é substituída por `create_order_for_driver` — decide sozinha se o pedido vai direto para a jornada ativa do entregador ou fica pendente, nunca bloqueia a venda; preço vem sempre do preço vigente no servidor |
| `0023_security_hardening_p0.sql` | Correções P0 da auditoria de segurança: revoga RLS de self-update em `user_profiles` (C-01) e escrita direta nas tabelas operacionais críticas (C-02); trava por `pg_advisory_xact_lock` + índice único de estorno contra saldo negativo/estorno duplicado sob concorrência (C-03/A-02); `idempotency_keys` + parâmetro de idempotência em `load_vehicle`/`complete_delivery`/`register_spot_sale`/`register_purchase`/`create_order_for_driver` (A-01); `register_spot_sale` passa a usar preço vigente do servidor (A-03) |

**Atenção ao aplicar 0020/0021:** `ALTER TYPE ... ADD VALUE` não pode ser usado
na mesma transação em que o valor novo é referenciado por algo que o Postgres
precisa avaliar imediatamente (ex.: predicado de índice) — dá erro "unsafe use
of new value". Por isso 0020 e 0021 são dois arquivos separados: cole e rode o
0020 sozinho no SQL Editor, confirme que terminou sem erro, e só então cole e
rode o 0021.

## Edge Functions

| Função | Finalidade |
|---|---|
| `create-user` | Cria login (Auth) + `employees` + `user_profiles` numa chamada, chamada pela tela de Usuários. Exige service role (roda no servidor, nunca no navegador) — deploy manual, ver passo 5 acima. |

## Nota sobre RLS

As políticas em `0009_rls_policies.sql` são o baseline da v1 — cobrem os
papéis definidos em `docs/functional/01-product-vision-and-mvp.md`.
`0023_security_hardening_p0.sql` fechou os achados críticos de uma auditoria
de segurança (`docs/reviews/auditoria-implementacao-2026-08-03.md`): escrita
direta nas tabelas operacionais críticas agora é bloqueada por RLS — todo
comando passa a ser possível só pelas RPCs `SECURITY DEFINER`. Os itens P1/P2
dessa auditoria (testes automatizados de RLS/concorrência, CI, rate limit de
login, reconciliação calculada de fechamento, contrato `/api/v1` formal etc.)
ainda estão pendentes — ver o changelog e a auditoria para o plano completo
antes do go-live (ver também `docs/releases/production-promotion-checklist.md`,
item "Autorização/RLS").
