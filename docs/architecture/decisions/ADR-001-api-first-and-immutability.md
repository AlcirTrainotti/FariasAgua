# ADR-001 — API-first e Imutabilidade Operacional

**Status:** Aceita

**Data:** 2026-08-03

## Contexto

Estoque, entrega e fechamento precisam produzir histórico confiável e ser
consistentes entre web, aplicativo móvel e integrações futuras.

## Decisão

A API é a autoridade das regras críticas. Mudanças de estado usam comandos
explícitos. Documentos confirmados não recebem edição genérica; correções criam
estorno, reabertura autorizada ou movimento compensatório auditável.

## Consequências

Há mais comandos e registros, porém melhor rastreabilidade, concorrência e
segurança. Interfaces permanecem simples e compartilham o mesmo comportamento.

## Alternativas rejeitadas

Regras duplicadas em cada cliente e edição direta de saldos/documentos, pois
geram divergência e eliminam evidência operacional.
