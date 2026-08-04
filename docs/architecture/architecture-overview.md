# Visão de Arquitetura

## Contexto

Aplicação web administrativa e experiência móvel do entregador consomem uma
API central. Supabase fornece PostgreSQL, autenticação, armazenamento e recursos
de segurança; Vercel hospeda as aplicações e funções compatíveis.

## Princípios

- API-first: regras críticas residem no backend/banco, não somente na interface.
- Operações de estoque, entrega e pagamento são transacionais.
- Mudanças de estado usam comandos explícitos; documentos confirmados são imutáveis.
- Autorização é aplicada na API e reforçada por RLS.
- Ambientes de desenvolvimento e produção não compartilham banco, segredos ou dados.

## Domínios

Identidade; organização; catálogo; clientes/fornecedores; estoque; frota;
jornadas; pedidos/entregas; cascos; pagamentos; fechamento; auditoria.

## Fluxo crítico

Interface → autenticação/autorização → serviço de aplicação → validação de
regras → transação PostgreSQL → auditoria/evento → resposta padronizada.

## Dados

IDs UUID; datas em UTC e exibição no fuso da operação; valores monetários em
decimal; concorrência controlada em saldos; anexos em storage privado com URL
temporária. Dados de demonstração nunca são promovidos à produção.
