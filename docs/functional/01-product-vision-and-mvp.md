# Visão do Produto e Escopo do MVP

**Status:** Em validação

**Produto:** Farias Água — Farias Gás

## Visão

Centralizar a operação de distribuição de água, conectando base, veículos,
entregadores, pedidos, vendas, pagamentos e cascos em uma única trilha
auditável. O veículo é tratado como estoque móvel e a jornada define a
responsabilidade do entregador pela carga e pelos recebimentos.

## Premissas

- Todo estoque pertence a uma localização.
- Todo saldo deriva de movimentações; saldos não são editados diretamente.
- A base e os veículos compartilham a mesma base de dados.
- Cascos são classificados no MVP como úteis ou não úteis (Imperatriz e Life).
- Documentos confirmados são corrigidos por ajuste ou estorno, sem apagar histórico.

## Escopo do MVP

Autenticação; usuários e perfis; empresas, unidades e bases; produtos; clientes;
fornecedores; veículos; estoques e movimentações; compras; carregamentos;
jornadas; pedidos e distribuição; entregas; vendas avulsas; cascos; pagamentos;
retorno e fechamento; ocorrências; dashboard; relatórios básicos e auditoria.

## Perfis

Administrador, gestor operacional, atendente/vendedor, estoquista, entregador,
financeiro e auditor. Permissões seguem menor privilégio e segregação entre
execução e aprovação de divergências.

## Fora do MVP

Roteirização avançada, portal do cliente, automação por WhatsApp, recorrência,
IA operacional, controle detalhado de validade do casco e integrações fiscais.

## Ordem recomendada

Autenticação e cadastros → organização → estoque → veículos → jornadas →
pedidos → entregas → cascos → recebimentos → fechamento → dashboard/relatórios.
