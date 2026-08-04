# Auditoria de aderência — implementação versus documentação

**Projeto:** Farias Água  
**Data da auditoria:** 2026-08-03  
**Commit auditado:** `d418146` (`feat/mvp-operational-core`)  
**Escopo:** documentação, frontend web, Supabase/PostgreSQL, Edge Function, testes e entrega  
**Natureza:** revisão estática e verificações locais; nenhuma mudança funcional

## 1. Resumo executivo

A implementação possui uma base coerente com a visão do produto: React/Vite no frontend, Supabase Auth, PostgreSQL com RLS, ledger imutável de estoque e RPCs transacionais para o fluxo operacional. O build e a verificação TypeScript passam. Há cobertura parcial ou substancial dos cadastros, compras, estoque, jornada, entrega, venda avulsa, pagamentos e fechamento.

O sistema, porém, **não deve ser promovido para produção no estado auditado**. Foram encontrados riscos críticos de autorização e integridade operacional:

1. qualquer usuário autenticado pode tentar alterar todas as colunas do próprio `user_profiles`, inclusive `role`, `base_id` e `active`, criando caminho de elevação para administrador;
2. tabelas operacionais aceitam escrita direta por RLS, contornando as RPCs e suas regras transacionais;
3. a proibição de saldo negativo não é garantida no banco sob concorrência e pode ser contornada por inserção direta;
4. não existe idempotência de comandos críticos, apesar de ser requisito explícito;
5. o contrato `/api/v1` documentado não foi implementado: o frontend consome tabelas e RPCs Supabase diretamente;
6. não há testes automatizados nem CI/CD versionado.

Classificação geral estimada: **aderência parcial, com bloqueadores de produção**.

## 2. Método, escopo e limitações

Foram lidos os documentos do índice mestre, visão, requisitos, casos de uso, regras, arquitetura, ADRs, UX, API, requisitos não funcionais, governança, ambientes, versionamento, changelog, checklist de produção e instruções Supabase. Foram inspecionados os arquivos TypeScript/React, as 17 migrações, a Edge Function `create-user`, configurações e estado Git.

Verificações executadas:

| Verificação | Resultado |
|---|---|
| `git status` | árvore limpa; branch `feat/mvp-operational-core`, 1 commit à frente da origem |
| TypeScript / script `lint` | passou; o script é apenas `tsc --noEmit` |
| Build Vite | passou; bundle principal 912,40 KB (248,62 KB gzip), com alerta de chunk > 500 KB |
| Testes automatizados | não há script nem arquivos de teste |
| Auditoria de dependências de produção | 2 vulnerabilidades moderadas no React Router |
| CI/CD | nenhum workflow/configuração versionado localizado |

Não foram executados testes contra um projeto Supabase real, testes de carga, concorrência, penetração, acessibilidade, restauração ou deploy Vercel/Supabase. Não foi validado o estado remoto dos ambientes. A presença de `.env.local` foi observada, mas seu conteúdo não foi lido nem incluído nesta auditoria.

Durante a verificação final surgiram na árvore, por atividade paralela, três migrations não rastreadas (`0018_container_deposit_and_returns.sql`, `0019_order_driver_queue.sql` e `0020_journey_queue.sql`) que não estavam presentes no inventário inicial. Elas não foram inspecionadas nem alteradas e ficam fora do commit `d418146` e do escopo conclusivo desta versão do relatório.

## 3. Aderência por domínio

| Domínio | Aderência | Síntese |
|---|---:|---|
| Governança documental | Parcial | boa estrutura e IDs estáveis; divergência `Dev` versus `dev`, rastreabilidade no código quase ausente e changelog mais assertivo que a implementação |
| Autenticação | Parcial | login por CPF implementado; bloqueio pode ser abusado para bloquear CPFs conhecidos e sessão móvel única não existe |
| Autorização | Crítica | RLS existe, mas há elevação de privilégio e escrita direta ampla em documentos críticos |
| Organização e usuários | Parcial | CRUD básico e criação de login existem; operação não é atomicamente transacional entre Auth e banco |
| Produtos e preços | Parcial | histórico modelado, mas a UI tenta fechar a vigência com `UPDATE` que a RLS não permite |
| Clientes/fornecedores | Parcial | CRUD básico; cliente usa endereço único na UI apesar do requisito de múltiplos endereços; produtos/condições de fornecedor não estão completos |
| Frota | Parcial | cadastro e estados existem; motorista pode atualizar colunas arbitrárias do veículo vinculado pela política atual |
| Estoque | Crítica | ledger derivado é boa base, mas saldo não negativo não é uma invariável concorrente nem protegida de inserções diretas |
| Compras | Parcial | giro de cascos/produtos implementado; concorrência na base e idempotência ausentes |
| Carregamento | Parcial | RPC e capacidade existem; concorrência entre carregamentos de veículos distintos pode consumir o mesmo saldo |
| Jornadas | Parcial | abertura/retorno/fechamento existem; escrita direta permite contornar comandos e estados |
| Pedidos/distribuição | Baixa | schema existe; interface e distribuição/reordenação/notificação não existem |
| Entregas/vendas | Parcial | RPCs registram itens, estoque e pagamento; preços são aceitos do cliente e não validados contra vigência no servidor |
| Cascos | Parcial | catálogo, classificação e movimentos existem; regras dependem de dados enviados pelo cliente |
| Pagamentos/fechamento | Parcial | registros e aprovação existem; pagamentos podem ser alterados por back-office e fechamento não faz conferência calculada de saldos/recebimentos |
| Ocorrências | Baixa | schema/RLS existem; não foi localizada interface funcional |
| Dashboard/relatórios | Baixa | dashboard usa dados mockados |
| Auditoria | Parcial | triggers em algumas tabelas; correlação não é propagada e várias tabelas relevantes não são auditadas |
| Mobile/offline | Baixa | não há app; existe apenas fluxo web responsivo e preview mockado; não há fila offline/idempotente |
| API | Baixa | RPCs Supabase não correspondem ao contrato REST `/api/v1`, envelopes, paginação ou erros definidos |
| Observabilidade | Baixa | sem correlação ponta a ponta, logs estruturados, monitoramento ou versão no erro |
| Entrega Vercel/Supabase | Baixa | não há `vercel.json`, workflow, `supabase/config.toml` ou automação de migração/deploy |

## 4. Matriz de rastreabilidade

| ID | Estado | Evidência principal | Lacuna/desvio |
|---|---|---|---|
| RF-AUT-001 | Implementado | `src/lib/auth.ts:25-57`; `0011_auth_functions.sql:8-34` | CPF apenas por e-mail sintético, conforme ADR-002 |
| RF-AUT-002 | Parcial | `0011_auth_functions.sql:15-59` | RPC anônima permite provocar bloqueio de um CPF; sem rate limit por origem |
| RF-AUT-003 | Parcial | `0011_auth_functions.sql:62-75` | registra user-agent, mas não há correlação/origem consistente |
| RF-ORG-001 | Parcial | `src/pages/Frota.tsx:19-31,227-291` | criação implícita de empresa/unidade na tela de frota; governança multiunidade incompleta |
| RF-USR-001 | Parcial | `src/pages/Usuarios.tsx`; `functions/create-user/index.ts` | falha de autorização crítica em `user_profiles`; sem garantia transacional Auth+banco |
| RF-PRD-001 / RN-024 | Parcial | `src/pages/Produtos.tsx:328-354` | `UPDATE product_prices` é bloqueado pela RLS, portanto troca de preço tende a falhar |
| RF-CLI-001 | Parcial | `src/pages/Parceiros.tsx`; tabelas em `0003` | UI usa `customers.address`; múltiplos endereços e histórico de pedidos não estão completos |
| RF-FOR-001 | Parcial | `src/pages/Parceiros.tsx` | produtos fornecidos e condições não aparecem no fluxo funcional |
| RF-VEI-001 | Parcial | `src/pages/Frota.tsx`; `0004:7-17` | política permite ao entregador alterar campos além do status |
| RF-EST-001 | Parcial | `src/pages/Estoque.tsx`; `src/lib/stock.ts` | consulta existe; ausência de garantias de consistência sob concorrência |
| RF-EST-002 | Não implementado | nenhuma interface/RPC específica localizada | contagem física e ajuste justificado não existem como fluxo completo |
| RF-MOV-001 / RN-009 | Parcial | `0004:36-84`; `0012:405-442` | estorno concorre sem lock/índice único; inserção direta contorna comandos |
| RF-CAS-001 / RN-018/027 | Implementado parcial | `src/pages/Cascos.tsx`; `0015` | regra “Imperatriz/Life” depende de seed/classificação mutável; alerta sem testes |
| RF-CMP-001 / RN-026 | Implementado parcial | `0016`; `src/pages/Compras.tsx` | falta lock por saldo/base, idempotência e validação de duplicidade dos itens JSON |
| RF-CAR-001 / UC-002 / RN-011 | Parcial | `0012:53-124` | capacidade validada; concorrência de saldo entre veículos distintos não é serializada |
| RF-JOR-001 / UC-001 | Parcial | `0012:9-49`; `src/pages/Jornada.tsx` | exclusividade apoiada em consulta/RPC, porém escrita direta em `journeys` contorna fluxo |
| RF-PED-001 / RF-DIS-001 / UC-003 | Não implementado | apenas schema/RLS em `0006`/`0009` | sem UI, ordenação operacional, notificação ou regras de elegibilidade completas |
| RF-ENT-001 / UC-004 | Parcial | `0012:129-214` | transação existe; preço e totais vêm do cliente; sem idempotência/localização comprovada |
| RF-VAV-001 / UC-005 | Parcial | `0017:59-140`; `src/pages/Vendas.tsx` | preço vem do cliente e não é validado no servidor; repetição duplica venda/estoque/pagamento |
| RF-PAG-001 | Parcial | `0007`; RPCs operacionais | sem conciliação completa; back-office pode atualizar pagamento diretamente |
| RF-RET-001 / RF-FEC-001 / UC-006 | Parcial | `0012:299-402` | flags de conferência são informadas pelo cliente; não há reconciliação calculada de carga, cascos e valores |
| RF-OCO-001 | Parcial baixo | schema/RLS em `0007`/`0009` | sem interface identificada |
| RF-DSH-001 | Não implementado com dados reais | `src/pages/Dashboard.tsx:6` | usa `src/data/mock.ts` |
| RF-AUD-001 / RN-022 | Parcial | `0008` | correlação fica nula nos triggers e cobertura de entidades é incompleta |
| RN-001 | Parcial | perfil ativo no login/RLS | sessão já emitida não é explicitamente revogada ao inativar usuário |
| RN-002 | Não implementado | nenhuma estrutura de sessão/dispositivo único | múltiplas sessões móveis possíveis |
| RN-003/004 | Parcial | RPC `open_journey` | faltam índices únicos parciais no banco; escrita direta pode furar exclusividade |
| RN-005 | Parcial | carga/movimentos | “estoque inicial imutável” não aparece como snapshot inequívoco protegido |
| RN-006/007 | Implementado estrutural | `0004:19-84` | ledger/view coerentes |
| RN-008 | Não garantido | checks nas RPCs | inserção direta e corrida entre transações permitem saldo negativo |
| RN-010 / RN-016 | Parcial | transações PostgreSQL | atomicidade existe por RPC, mas pode ser contornada por escrita direta |
| RN-012/013 | Parcial | `open_journey` | fechamento anterior impeditivo não foi demonstrado integralmente |
| RN-014 | Não garantido | políticas `orders_write for all` | pedidos concluídos continuam editáveis diretamente |
| RN-019/020/021 | Parcial | RPCs de fechamento | justificativa e segregação em RPC; RLS direta permite atualizar fechamento sem a checagem do executor |
| RN-023 / RNF-REL-001 | Não implementado | nenhum armazenamento/chave idempotente | todos os comandos críticos podem ser repetidos |
| RN-025 | Parcial | UI usa inativação | políticas `for all` ainda permitem `DELETE` em vários cadastros |
| UC-007 | Parcial | `reverse_stock_movement` | corrida de estorno duplicado e ausência de garantia de saldo após o movimento inverso |

## 5. Achados por severidade

### Críticos

#### C-01 — Elevação de privilégio pelo próprio usuário

`supabase/migrations/0009_rls_policies.sql:147-151` autoriza `UPDATE` do próprio `user_profiles` verificando somente o `id`. PostgreSQL RLS não restringe colunas; um cliente autenticado pode enviar `role='administrador'`, `base_id` ou `active`. Como `current_role_name()` confia nessa tabela (`0009:14-18`), isso concede privilégios de back-office e acesso à Edge Function de criação de usuários.

**Correção:** remover a política self-update ou limitar privilégios de coluna; manter autoatendimento apenas na RPC `update_own_profile`; adicionar teste negativo para alteração de `role`, `base_id`, `cpf`, `active` e vínculos.

#### C-02 — Regras transacionais podem ser contornadas por escrita direta

As políticas permitem `INSERT/UPDATE/DELETE` diretos em jornadas, entregas, itens, vendas, compras, carregamentos, fechamentos e estoque (`0009:176-221,225-331,353-361`). Isso contradiz ADR-001. Um usuário com papel permitido pode criar documentos concluídos, alterar estados, lançar movimentos sem saldo ou aprovar fechamento sem passar pelas RPCs.

**Correção:** revogar escrita direta de `authenticated` nas tabelas críticas, expor somente RPCs `SECURITY DEFINER` estreitas, validar papel/estado dentro delas e testar todas as negações.

#### C-03 — Saldo negativo não é uma invariável do banco

`stock_balances` é uma view (`0004:67-81`). As RPCs consultam saldo e depois inserem movimentos, mas não há linha de saldo bloqueável, advisory lock, serialização nem constraint que impeça negativo. `register_purchase` (`0016:53-66`) pode concorrer na mesma base; `load_vehicle` pode concorrer entre veículos distintos. Além disso, `stock_movements_write` permite inserção direta (`0009:176-190`).

**Correção:** implementar mecanismo concorrente de saldo (tabela materializada mantida transacionalmente com `SELECT ... FOR UPDATE`, ou lock determinístico por localização/item), negar movimento direto e criar testes concorrentes.

### Altos

#### A-01 — Idempotência ausente

O contrato exige `Idempotency-Key`, RN-023 e RNF-REL-001. Nenhuma tabela, parâmetro ou chamada de frontend carrega chave idempotente. Reenvio por duplo clique/rede instável duplica venda, entrega, compra, carregamento, pagamento e estoque.

#### A-02 — Estorno duplicável sob concorrência

`reverse_stock_movement` consulta o original sem `FOR UPDATE` e verifica reversão sem índice único (`0012:419-435`). Duas transações podem passar na verificação e inserir dois estornos.

#### A-03 — Preço aceito do cliente

`complete_delivery` e `register_spot_sale` recebem `unit_price` e `amount_expected` em JSON e persistem esses valores. Desabilitar o campo na UI não é controle de segurança. Um cliente modificado pode alterar preço/total. O servidor deve buscar o preço vigente ou exigir permissão e justificativa formal para exceção.

#### A-04 — Fechamento e documentos podem ser alterados sem segregação

`journey_closings_approve` permite update direto para qualquer back-office (`0009:359-361`), sem impedir que `closed_by` aprove o próprio fechamento. A proteção de RN-020 existe somente na RPC e é contornável. Situação semelhante ocorre com estados de jornadas/entregas/vendas.

#### A-05 — Contrato de API não corresponde à solução entregue

Não existe `/api/v1`, OpenAPI, envelopes `data/meta`, paginação padrão, códigos HTTP/erro padronizados ou `X-Correlation-Id`. O frontend usa PostgREST/RPC Supabase diretamente. É necessário atualizar a arquitetura/contrato ou implementar a camada definida.

#### A-06 — Nenhum teste automatizado e nenhuma CI

Não existem arquivos de teste, script `test` ou workflows. Os fluxos que movimentam estoque e dinheiro não têm proteção contra regressões, concorrência ou falhas de autorização.

#### A-07 — Bloqueio de login pode ser usado para negação de serviço

`register_login_failure(text)` é executável por `anon` e incrementa o CPF informado sem comprovar que houve falha no Auth (`0011:37-59`). Um atacante pode chamar a RPC repetidamente e bloquear contas conhecidas. A resposta de `check_login_allowed` ainda diferencia conta bloqueada e pode contribuir para enumeração.

#### A-08 — RLS do motorista permite atualizar colunas arbitrárias

`vehicles_write_driver` (`0009:121-139`) verifica apenas vínculo com a jornada, sem limitar colunas. O entregador pode tentar mudar placa, base, capacidade, hodômetro, ativo e status. `journeys_write_driver` tem problema equivalente para o documento da jornada (`0009:229-233`).

### Médios

- **M-01:** `ProtectedRoute` permite renderizar rota quando há sessão mas `profile` é `null` (`src/components/ProtectedRoute.tsx:24-32`); restrição de papel também é ignorada nesse estado.
- **M-02:** troca de preço tenta atualizar `product_prices.valid_to` (`src/pages/Produtos.tsx:350-351`), mas a RLS só permite `INSERT` (`0009:95-96`).
- **M-03:** auditoria não propaga `correlation_id`: o trigger grava ator/origem, mas deixa correlação nula (`0008:25-45`). Cadastros, preços, itens, perfis e parâmetros não estão na lista auditada.
- **M-04:** fotos de perfil ficam em bucket público (`0013:14-20,39-55`), divergindo do padrão arquitetural de storage privado. A migração documenta a exceção, mas não há decisão ADR/LGPD formal.
- **M-05:** `create-user` usa compensações entre Auth e banco, não uma transação única (`functions/create-user/index.ts:83-116`); falha na compensação pode deixar órfãos. Papel recebido não é validado por allowlist antes do insert.
- **M-06:** RN-025 não é garantida no banco. Diversas políticas `for all` autorizam `DELETE`; a UI fazer soft-delete não impede chamadas diretas.
- **M-07:** o dashboard e `MobilePreview` usam mocks (`Dashboard.tsx:6`; `MobilePreview.tsx:20`), mas aparecem no aplicativo como funcionalidades.
- **M-08:** não existe experiência offline, detecção de conexão, fila/retry seguro ou estado de conflito, em desacordo com UX/RNF-UX-001.
- **M-09:** dois avisos moderados do React Router foram reportados pela auditoria de dependências; atualizar com validação de compatibilidade.
- **M-10:** bundle principal de 912 KB indica ausência de divisão por rota e risco para aparelhos/conexões limitados.
- **M-11:** frontend faz consultas amplas e agregação no cliente, sem paginação contratada; isso tende a degradar desempenho e expor mais dados que o necessário.
- **M-12:** não há política de retenção/LGPD implementada nem metas RPO/RTO/restore testado.

### Baixos

- **B-01:** script `lint` executa somente TypeScript; não existe ESLint ou verificação de estilo/acessibilidade.
- **B-02:** há artefatos locais residuais (`dist_old_*`, timestamps, `.tmp`, `.DS_Store`) e muitos locks Git antigos no diretório; embora ignorados/não rastreados, indicam processo local frágil.
- **B-03:** `emptyOutDir: false` preserva conteúdo antigo em `dist`, podendo produzir deploy com assets obsoletos.
- **B-04:** documentação diz que a branch integrada atual é `Dev`, enquanto o repositório possui `dev` minúscula; README usa “Dev” e remotos mostram `origin/dev`.
- **B-05:** não há configuração Vercel/Supabase versionada suficiente para reproduzir ambientes; aplicação das migrations é descrita majoritariamente de forma manual.
- **B-06:** a Edge Function devolve mensagens brutas de erro em alguns casos (`index.ts:89,101,116,121`), com risco de informação excessiva e contrato inconsistente.

## 6. Riscos específicos

### Arquitetura

A solução entregue é “Supabase direct”, não a API central REST documentada. Isso pode ser uma decisão válida para o MVP, mas precisa ser assumida em ADR e refletida no contrato. Hoje há duas arquiteturas concorrentes no repositório.

### Segurança e autorização

O principal risco é confiar em RLS de linhas para proteger atributos sensíveis. Políticas amplas somadas a funções baseadas em `user_profiles.role` produzem elevação de privilégio. Funções `SECURITY DEFINER` têm `search_path` fixo, o que é positivo, mas precisam ser o único canal de escrita crítica e ter privilégios públicos explicitamente revogados quando aplicável.

### Estoque e concorrência

Ledger append-only preserva histórico, mas não garante a invariável de saldo. Validação “ler saldo, depois inserir” falha em concorrência. É necessário serializar por `(location_id, product_id, container_type_id)` e testar duas operações simultâneas.

### Idempotência

Ausente em todas as camadas. O risco é especialmente alto no fluxo móvel/web sob conexão instável: uma resposta perdida seguida de retry cria efeito duplo.

### Auditoria

Há boa intenção com triggers imutáveis, porém sem correlação ponta a ponta e cobertura incompleta. Alterações diretas autorizadas por RLS podem ter auditoria, mas não necessariamente justificativa/comando de negócio.

### Dados e API

O modelo cobre muitos domínios, porém não é acompanhado por OpenAPI ou tipos gerados do schema. `src/types/database.ts` é manual, com risco de deriva. O contrato REST documentado não é verificável contra a implementação.

### UX

Faltam estados obrigatórios de offline, conflito e sem permissão em vários fluxos. Há componentes extensos (`Jornada.tsx`, `Vendas.tsx`, `Frota.tsx`) com muita lógica e baixa testabilidade. Dashboard e preview mockados podem induzir percepção incorreta de dados reais.

## 7. Itens fora de escopo ou antecipados

Não foi localizada implementação material dos itens explicitamente fora do MVP (roteirização avançada, WhatsApp, IA, portal do cliente, fiscal). Fotos públicas de produto/perfil foram adicionadas sem estarem claramente priorizadas na visão inicial; são úteis, mas competiram com lacunas de segurança, testes, pedidos e idempotência. `MobilePreview` é um protótipo demonstrativo e não o aplicativo móvel definido.

## 8. Dívida técnica e cobertura de testes necessária

Cobertura atual: **0 testes automatizados localizados**. Prioridade mínima:

1. testes de autorização/RLS por papel e por coluna;
2. testes concorrentes de saldo, carregamento, compra, venda e estorno;
3. testes de idempotência com repetição simultânea e sequencial;
4. testes de estado das jornadas/pedidos/fechamentos;
5. testes de preço vigente e divergência de pagamento;
6. testes de criação/inativação de usuário e revogação de sessão;
7. testes de componentes para erro, vazio, loading, conflito e offline;
8. smoke tests contra Supabase dev e build/deploy Vercel.

Também devem ser reduzidos componentes monolíticos, gerados tipos Supabase a partir do schema, criada validação compartilhada de entrada e eliminadas operações encadeadas não atômicas do frontend.

## 9. Plano de correção priorizado

### P0 — antes de qualquer validação com dados sensíveis

1. corrigir `user_profiles_self_update` e revisar políticas de coluna/linha de todas as tabelas;
2. revogar escrita direta nas tabelas críticas e exigir RPCs;
3. garantir saldo não negativo sob concorrência e unicidade de estorno;
4. implementar idempotência persistente nos comandos críticos;
5. validar preço vigente e totais exclusivamente no servidor;
6. criar suíte de testes RLS/concorrência/idempotência e torná-la check obrigatório.

### P1 — antes do piloto operacional

7. escolher e documentar a arquitetura real de API; alinhar contrato/ADR/implementação;
8. endurecer login contra bloqueio abusivo, enumeração e ausência de rate limit;
9. tornar fechamento uma reconciliação calculada, não apenas flags do cliente;
10. corrigir histórico de preço e RN-025 no banco;
11. completar auditoria/correlação e observabilidade;
12. corrigir `ProtectedRoute`, atualizar React Router e adicionar code splitting;
13. criar CI com typecheck, lint real, testes, build, audit e validação de migrations.

### P2 — antes da produção

14. completar pedidos/distribuição, ocorrências, dashboard real e relatórios básicos;
15. implementar estratégia mobile/offline ou reduzir formalmente o escopo/documentação;
16. automatizar Vercel/Supabase por ambiente, migrations, rollback e smoke tests;
17. validar acessibilidade, desempenho p95, backup/restore, LGPD, RPO/RTO;
18. limpar resíduos locais e normalizar `dev`/`Dev` em governança e proteções.

## 10. Decisão recomendada

**Bloquear promoção para `main`.** Continuar em ambiente de desenvolvimento, corrigir P0 e executar revisão dedicada de RLS e concorrência antes de novo aceite funcional. Após P0, repetir esta matriz com evidência de testes automatizados e validação em `farias-agua-dev`.

## 11. Estado Git e entrega desta auditoria

No início da auditoria a árvore estava limpa, porém a branch ativa era `feat/mvp-operational-core`, um commit à frente de `origin/feat/mvp-operational-core`, e não `dev`. Durante a auditoria apareceram três migrations não rastreadas, evidenciando trabalho concorrente. Para não trocar de branch nem interferir no trabalho local, este relatório foi gerado sem alteração funcional e **não foi commitado**. A promoção para `main` não foi executada.
