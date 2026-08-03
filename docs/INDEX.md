# Índice Mestre

**Versão:** 1.0

**Atualizado em:** 2026-08-03

**Status:** Base documental inicial

## Produto e operação

- [Visão e escopo do MVP](functional/01-product-vision-and-mvp.md)
- [Requisitos funcionais](functional/02-functional-requirements.md)
- [Casos de uso prioritários](functional/03-priority-use-cases.md)
- [Catálogo de regras de negócio](business-rules/business-rules-catalog.md)
- [Princípios e jornadas de UX](ux/ux-principles-and-journeys.md)

## Tecnologia

- [Requisitos não funcionais](technical/non-functional-requirements.md)
- [Visão de arquitetura](architecture/architecture-overview.md)
- [Registro de decisões arquiteturais](architecture/decisions/README.md)
- [ADR-001 — API-first e documentos imutáveis](architecture/decisions/ADR-001-api-first-and-immutability.md)
- [Contrato inicial da API](api/api-contract-v1.md)

## Governança e entrega

- [Convenções de nomenclatura](governance/naming-conventions.md)
- [Fluxo Git Dev → main](governance/git-flow.md)
- [Estratégia Vercel e Supabase](governance/environment-strategy.md)
- [Política de versionamento](governance/versioning-policy.md)
- [Política documental](governance/documentation-policy.md)
- [Checklist de promoção](releases/production-promotion-checklist.md)
- [Changelog](releases/CHANGELOG.md)
- [Prompts para Claude](prompts/claude/README.md)

## Rastreabilidade

Toda implementação deve apontar para requisitos (`RF-...`) e regras (`RN-...`).
Mudanças incompatíveis de arquitetura exigem ADR; mudanças públicas de API
exigem atualização do contrato e do changelog.
