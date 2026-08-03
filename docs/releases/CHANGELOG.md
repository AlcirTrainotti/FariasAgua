# Changelog

Formato baseado em Keep a Changelog e versões em SemVer.

## [Unreleased]

### Added

- Governança documental inicial.
- Visão funcional, regras de negócio, arquitetura, UX e contrato de API v1.
- Fluxo Git, ambientes Vercel/Supabase, versionamento e checklist de produção.
- Biblioteca inicial de prompts para Claude.
- **Primeira versão do sistema (v1 do MVP, foco no fluxo operacional crítico):**
  - Schema completo do banco (`supabase/migrations/`): organização, cadastros, estoque
    (ledger imutável + saldo derivado), frota, jornadas, pedidos, entregas, vendas
    avulsas, pagamentos, fechamento de jornada, ocorrências e auditoria.
  - RLS por papel em todas as tabelas de negócio (baseline v1 — ver ADR-002 e nota de
    revisão antes do go-live).
  - Comandos transacionais (RPC Postgres) para abrir jornada, carregar veículo,
    concluir entrega, registrar venda avulsa, iniciar retorno, submeter e aprovar
    fechamento, e estornar movimentação de estoque — cobrindo os UC-001 a UC-007.
  - Autenticação real por CPF (Supabase Auth com e-mail sintético — ver ADR-002),
    com bloqueio por tentativas inválidas e trilha de último acesso.
  - Tela de Jornada (web) para entregador (abrir → operar → retornar → fechar) e para
    gestor/administrador (acompanhamento e aprovação de fechamento).
  - Estoque, Frota, Produtos, Parceiros, Usuários e Compras ligados ao Supabase com
    CRUD básico funcional (substituindo os dados mockados do protótipo inicial).

### Known gaps (fora desta versão)

- Dashboard e tela de Vendas ainda usam dados de demonstração (`src/data/mock.ts`);
  serão ligados ao banco numa iteração seguinte.
- Pedidos/distribuição (UC-003) têm apenas o schema; a UI de atribuição de pedido a
  jornada ainda não foi construída — entrega e venda avulsa funcionam sem pedido prévio.
- Criação de conta de autenticação (login) para um novo usuário ainda é manual no
  painel do Supabase; a tela de Usuários cadastra o funcionário e o perfil, não a
  credencial de acesso.
- App mobile nativo do entregador não existe ainda — o fluxo de jornada roda na web,
  responsivo, reaproveitando a mesma API do Supabase.
- Nenhuma migração foi aplicada em um projeto Supabase real: `farias-agua-dev` ainda
  precisa ser criado e as migrações rodadas nele antes de qualquer teste ponta a ponta.
