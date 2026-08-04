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
- **Ajustes de usabilidade pós-validação em `farias-agua-dev` (2026-08-03):**
  - Foto de produto (upload) e foto de perfil do usuário, com buckets de storage
    dedicados (`0013_photos_and_storage.sql`).
  - Cadastro de filial e de veículo pela tela de Frota (antes só existiam via SQL
    direto — sem isso, Compras também ficava travado por falta de base cadastrada).
  - Edição de funcionário (nome, telefone, papel, base, ativo/inativo) na tela de
    Usuários, mantendo `user_profiles` sincronizado.
  - Criação de login totalmente automática: Edge Function `create-user` cria
    `auth.users` + `employees` + `user_profiles` numa chamada só, sem passo manual
    no painel do Supabase (ver ADR-002, atualizado). Só administrador/gestor pode
    acionar.
  - Menu "Meu perfil" no canto superior direito: foto, telefone e troca de senha
    self-service.
  - Parceiros: título "Parceiros de negócio" (era "Parceiros (BP)"), edição e
    desativação (soft-delete, RN-025 — histórico nunca é apagado) de fornecedores
    e clientes.
- **Ajustes de usabilidade, parte 2 (2026-08-03):**
  - Filtro "Ativos / Inativos / Todos" nas listagens de Usuários e de Filiais/Frota
    (filiais e veículos em seções separadas) — mesmo padrão de soft-delete (RN-025),
    nunca é possível apagar, só inativar.
  - Edição de filial e de veículo existentes (antes só era possível cadastrar
    novos) na tela de Frota, incluindo o campo "ativo/inativo".
  - Campo de endereço em fornecedores e clientes (`0014_partner_addresses.sql`),
    editável junto com nome/documento/telefone na tela de Parceiros.
  - Edição de produto (nome, unidade, volume, casco) e possibilidade de
    adicionar ou trocar a foto a qualquer momento; alteração de preço no mesmo
    formulário gera novo registro de vigência em vez de sobrescrever o
    histórico (RN-024).
- **Reavaliação de cascos, estoque e compras (2026-08-03):**
  - **Correção importante:** a tela de Jornada nunca enviava o tipo de casco
    (útil/não útil) ao registrar entrega ou venda avulsa — os cascos
    recolhidos do cliente não eram lançados no estoque. Agora cada item tem
    um seletor de tipo de casco (sugerido a partir do produto, editável),
    obrigatório sempre que houver casco recolhido.
  - Novo cadastro "Tipos de casco" (`/cascos`): nome, classificação útil/não
    útil (RN-018) e ativo/inativo — antes só existia via seed SQL.
  - Estoque e Frota agora quebram "vazios" em úteis x não úteis por base, e a
    tela de Estoque mostra um alerta quando cascos não úteis (Imperatriz/Life)
    acumulados numa base passam de um limite configurável (RN-027,
    `0015_container_alert_parameter.sql`).
  - Compras agora modela o giro físico completo (RN-026): ao salvar, a filial
    já entrega os cascos (úteis e/ou não úteis) ao fornecedor e eles saem do
    estoque; ao "Receber", os produtos cheios entram. Tudo transacional via
    `register_purchase`/`receive_purchase` (`0016_purchase_containers_rpc.sql`),
    substituindo o lançamento manual anterior.
  - Vendas ganhou o botão "Adicionar venda" (atendente_vendedor ou back-office
    lança uma venda avulsa contra qualquer jornada ativa) e passou a mostrar
    dados reais de entregas/vendas avulsas/pagamentos em vez do mock. RLS e
    `register_spot_sale` ajustados para o papel atendente_vendedor
    (`0017_atendente_vendedor_vendas.sql`).
- **Reforço anti-desvio nos formulários de venda/entrega (2026-08-03):**
  - Cascos recolhidos passam a ficar numa seção própria, depois da lista de
    itens (antes vinham espremidos na mesma linha do produto, sem rótulo
    visível, gerando confusão sobre o que cada campo era).
  - Preço unitário vem sempre da tabela vigente e fica fechado para edição —
    o vendedor/entregador não digita mais o preço à mão. Aplicado tanto no
    modal "Adicionar venda" (Vendas) quanto no registro de entrega/venda
    avulsa pelo entregador (Jornada).
  - "Valor esperado" virou "Valor total do pedido": calculado automaticamente
    (quantidade × preço de tabela) e fechado para edição — deixa de ser um
    número que a pessoa digita.
  - "Valor recebido" vem pré-carregado com o mesmo valor do total, mas
    continua editável — é ajustando esse campo que a divergência (possível
    desvio) aparece e fica sinalizada.
  - Ao selecionar um cliente cadastrado, endereço e documento são
    preenchidos automaticamente a partir do cadastro.
- **Casco por tipo, fila de pedido e fila de jornada (2026-08-03):**
  - Devolução de casco deixa de ser um campo por item vendido e passa a ser
    uma lista própria (útil e/ou não útil, quantos tipos forem necessários)
    tanto em Vendas quanto em Jornada. Se a soma dos cascos devolvidos for
    menor que o volume de itens vendidos, a diferença é cobrada
    automaticamente pelo valor do casco do produto (`container_deposit_price`,
    novo campo em Produtos) e somada ao valor total do pedido
    (`0018_container_deposit_and_returns.sql`).
  - Vendas: quando não há jornada ativa para atender, o vendedor pode colocar
    o pedido na fila de um entregador específico (exige cliente cadastrado) —
    fica pendente e é atribuído automaticamente assim que ele abrir a jornada
    (`0019_order_driver_queue.sql`).
  - Jornada (entregador): ao abrir a jornada, pedidos que já estavam na fila
    aparecem como "Pedidos atribuídos" com um botão "Entregar" que pré-carrega
    cliente, endereço e itens no formulário de entrega.
  - Jornada (back-office): pode criar uma jornada "na fila" para um
    entregador sem veículo definido ainda — ele escolhe o veículo e assume
    essa mesma jornada (não cria uma segunda) ao abrir a própria jornada; só é
    permitido se ele não tiver jornada aberta, em retorno ou já na fila
    (`0020_journey_queue.sql` + `0021_journey_queue_rpc.sql` — separados por
    uma limitação do Postgres, ver `supabase/README.md`).
  - Jornada (back-office): alerta quando alguma jornada aberta/em retorno não
    foi finalizada no mesmo dia em que começou — jornadas devem ser sempre
    fechadas no dia.
- **Correções de uso real em Vendas/Jornada (2026-08-03):**
  - **"Adicionar venda" nunca mais bloqueia:** antes era preciso escolher entre
    "jornada ativa" ou "colocar na fila" e cada caminho tinha um formulário
    diferente; agora é sempre a mesma venda (cliente, endereço, itens) contra
    um entregador — o servidor decide sozinho se ela vai direto para a
    jornada dele (se estiver em rota) ou fica pendente até ele abrir jornada.
    `queue_order_for_driver` foi substituída por `create_order_for_driver`
    (`0022_unified_order_for_driver.sql`).
  - Pagamento e cascos deixam de ser coletados em "Adicionar venda" — só são
    confirmados pelo entregador na entrega, no app (RN-033). O modal mostra
    apenas um valor estimado, informativo.
  - Preço unitário deixa de ser um parâmetro do pedido: `create_order_for_driver`
    busca o preço vigente no servidor (RN-032), o cliente não envia mais
    `unit_price`.
  - Corrigido: endereço do cliente não estava carregando ao selecioná-lo
    quando a venda ia para a fila. Agora o endereço sempre carrega
    automaticamente e continua editável (`orders.delivery_address`), e esse
    valor é o que aparece pré-carregado para o entregador confirmar a
    entrega.
  - Documento do cliente (CPF/CNPJ) passa a ser exibido formatado
    (`src/lib/format.ts`) em Vendas e Jornada.
- **Correções P0 da auditoria de segurança (2026-08-03,
  `docs/reviews/auditoria-implementacao-2026-08-03.md`):**
  - **C-01:** removida a política de RLS que permitia a qualquer usuário
    autenticado alterar a própria `role`, `base_id` ou `active` em
    `user_profiles` (elevação de privilégio) — autoatendimento de perfil
    segue só por `update_own_profile()`.
  - **C-02:** revogada a escrita direta (contornando as RPCs) nas tabelas
    operacionais críticas — jornadas, pedidos, entregas, vendas avulsas,
    compras, carregamentos, fechamentos, pagamentos e movimentações de
    estoque. Todo comando crítico passa a ser possível **só** pelas RPCs
    `SECURITY DEFINER`, como já previa o ADR-001. Isso também fecha o A-04
    (aprovação de fechamento só pela RPC que já valida `closed_by <>
    approved_by`, RN-020).
  - **C-03 / A-02:** saldo negativo sob concorrência — as RPCs que debitam
    estoque (`load_vehicle`, `complete_delivery`, `register_spot_sale`,
    `register_purchase`) agora travam a localização com
    `pg_advisory_xact_lock` antes de checar/debitar saldo. Estorno duplicado
    (`reverse_stock_movement`) passa a ser impedido por índice único parcial,
    não só pela checagem em aplicação.
  - **A-01:** idempotência — `load_vehicle`, `complete_delivery`,
    `register_spot_sale`, `register_purchase` e `create_order_for_driver`
    ganham parâmetro opcional de chave de idempotência (RN-023); o frontend
    gera uma chave por tentativa de envio e reenvia a mesma em caso de retry,
    evitando duplicar venda/entrega/compra/carregamento por rede instável ou
    duplo clique.
  - **A-03:** `register_spot_sale` deixa de aceitar `unit_price` do cliente —
    busca o preço vigente no servidor, mesmo padrão já adotado em
    `create_order_for_driver` (RN-032).
  - Tudo em `0023_security_hardening_p0.sql`.
  - **Gaps que ficam para uma frente dedicada** (P1/P2 do plano de correção da
    auditoria, não cobertos nesta rodada): suíte de testes automatizados de
    RLS/concorrência/idempotência e CI (A-06); rate limit/anti-enumeração no
    bloqueio de login (A-07); colunas restritas nas políticas de
    `vehicles_write_driver`/`journeys` (A-08 residual, já mitigado
    indiretamente pelo C-02); fechamento como reconciliação calculada em vez
    de flags informadas; correlação ponta a ponta na auditoria; contrato
    `/api/v1` formal; code splitting/bundle; acessibilidade; backup/restore e
    LGPD.
- **Correção: 0020_journey_queue.sql falhava ao aplicar (2026-08-03):**
  `ALTER TYPE ... ADD VALUE` não pode ser usado na mesma transação em que o
  valor novo é referenciado por algo avaliado imediatamente (o predicado do
  índice `journeys_one_open_per_driver`, que passou a incluir `'fila'`) —
  Postgres recusa com "unsafe use of new value". Migração dividida em
  `0020_journey_queue.sql` (só o enum e as colunas) e
  `0021_journey_queue_rpc.sql` (índice e funções, roda depois do 0020
  commitado). `0021_unified_order_for_driver.sql` e
  `0022_security_hardening_p0.sql` viraram `0022_` e `0023_` por causa disso.
- **Ajustes no "Adicionar venda" após primeiro uso real (2026-08-03):**
  - A tela de Vendas só mostrava entregas/vendas avulsas já concluídas — como
    a venda agora nasce como pedido pendente/atribuído (e só vira entrega
    quando o entregador confirma), a venda recém-criada não aparecia em
    lugar nenhum. A tabela passa a listar também os pedidos pendentes e
    atribuídos, com um selo indicando "Aguardando jornada" ou "Em rota —
    aguardando entrega".
  - Cascos voltaram ao modal como previsão opcional (não são enviados ao
    servidor, só entram no cálculo do valor estimado exibido) — como o casco
    não devolvido pode virar cobrança, o vendedor precisa poder estimar isso
    na hora de vender.
  - Valor estimado do pedido ganhou destaque num card no topo do modal, logo
    abaixo do título.
- **App mobile nativo do entregador (2026-08-03):** primeira versão em
  `mobile/` (React Native + Expo, TypeScript), separado do sistema web —
  ver ADR-003. Cobre o fluxo completo do entregador (abrir jornada, ver
  estoque do veículo, atender pedidos atribuídos, registrar entrega/venda
  avulsa com casco e pagamento confirmados na hora, iniciar retorno, fechar
  jornada), reaproveitando o mesmo projeto Supabase e as mesmas RPCs do app
  web — nenhum schema novo. Login por CPF portado com
  `@react-native-async-storage/async-storage` como storage de sessão e
  `expo-device` no lugar de `navigator.userAgent`. Só o perfil `entregador`
  entra no v1; qualquer outro papel recebe uma tela de aviso.
- Removida do app web a página `/mobile` ("Ver app do entregador") — era só
  uma prévia mockada da ideia do app nativo; agora que o app nativo existe de
  verdade em `mobile/`, a prévia não fazia mais sentido.

### Known gaps (fora desta versão)

- Dashboard ainda usa dados de demonstração (`src/data/mock.ts`); Vendas já foi
  ligada ao banco (entregas, vendas avulsas e pagamentos reais).
- App mobile nativo do entregador (`mobile/`) está no v1 — cobre o fluxo completo de
  jornada, mas ainda não foi rodado/testado num device real nem publicado em loja
  (falta EAS Build); perfil de gestor operacional ainda não existe no app mobile.
- Recuperação de senha self-service (esqueci minha senha) não existe — hoje é sempre
  um admin trocando a senha de outro usuário, ou o próprio usuário logado trocando a
  sua em "Meu perfil".
- A Edge Function `create-user` precisa de deploy manual (`supabase functions
  deploy`) antes de funcionar em cada ambiente — ver `supabase/README.md`.
