# Migrações Supabase — Farias Água

Schema completo do MVP (ver `docs/functional/`, `docs/business-rules/` e
`docs/architecture/`). Arquivos numerados em `migrations/`, aplicar em ordem.

## Como aplicar num projeto novo (`farias-agua-dev` ou `farias-agua`)

1. Crie o projeto no [Supabase Dashboard](https://supabase.com/dashboard) com o
   nome correspondente ao ambiente (`docs/governance/environment-strategy.md`).
2. Abra **SQL Editor** no projeto e rode cada arquivo de `migrations/`, em
   ordem numérica (`0001_...` até `0012_...`), colando o conteúdo e executando.
   Alternativa: instale a [Supabase CLI](https://supabase.com/docs/guides/cli),
   rode `supabase link --project-ref <ref>` e depois `supabase db push`.
3. Copie a URL e a `anon key` do projeto (Project Settings → API) para
   `.env.local` na raiz do repositório (ver `.env.example`).
4. Crie ao menos um usuário de teste: insira uma linha em `bases`/`employees`
   (pela UI, depois de logado como algum usuário, ou direto no SQL Editor para
   o primeiro admin) e crie a conta correspondente em **Authentication → Add
   user**, usando o e-mail sintético `{cpf}@cpf.farias-agua.internal`
   (ver ADR-002) e uma senha temporária. Depois insira a linha em
   `user_profiles` vinculando `id` (uid gerado pelo Supabase Auth) ao
   `employee_id` e ao `cpf`.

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

## Nota sobre RLS

As políticas em `0009_rls_policies.sql` são o baseline da v1 — cobrem os
papéis definidos em `docs/functional/01-product-vision-and-mvp.md`, mas
merecem uma revisão de segurança dedicada antes do go-live (ver
`docs/releases/production-promotion-checklist.md`, item "Autorização/RLS").
