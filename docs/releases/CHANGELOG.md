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

### Known gaps (fora desta versão)

- Dashboard ainda usa dados de demonstração (`src/data/mock.ts`); Vendas já foi
  ligada ao banco (entregas, vendas avulsas e pagamentos reais).
- Pedidos/distribuição (UC-003) têm apenas o schema; a UI de atribuição de pedido a
  jornada ainda não foi construída — entrega e venda avulsa funcionam sem pedido prévio.
- App mobile nativo do entregador não existe ainda — o fluxo de jornada roda na web,
  responsivo, reaproveitando a mesma API do Supabase.
- Recuperação de senha self-service (esqueci minha senha) não existe — hoje é sempre
  um admin trocando a senha de outro usuário, ou o próprio usuário logado trocando a
  sua em "Meu perfil".
- A Edge Function `create-user` precisa de deploy manual (`supabase functions
  deploy`) antes de funcionar em cada ambiente — ver `supabase/README.md`.
