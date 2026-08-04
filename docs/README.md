# Documentação do Farias Água

Este diretório é a fonte oficial de conhecimento do produto. Os documentos
registram o que será construído, por quê, como será operado e como mudanças
chegam à produção.

## Como navegar

1. Consulte o [Índice Mestre](INDEX.md).
2. Use os identificadores `RF`, `RN`, `UC` e `ADR` para rastrear decisões.
3. Altere documentação na mesma entrega que alterar o comportamento descrito.
4. Registre decisões estruturais em `architecture/decisions/`.

## Estrutura

| Pasta | Conteúdo |
|---|---|
| `functional/` | visão, escopo, requisitos e casos de uso |
| `technical/` | requisitos não funcionais e padrões técnicos |
| `architecture/` | arquitetura e decisões arquiteturais |
| `ux/` | jornadas, princípios e especificações de experiência |
| `business-rules/` | catálogo central de regras de negócio |
| `api/` | contratos e padrões de integração |
| `governance/` | Git, ambientes, nomenclatura e políticas |
| `releases/` | changelog, notas e checklists de promoção |
| `prompts/claude/` | prompts versionados para apoio ao desenvolvimento |

## Responsabilidade

Produto valida requisitos e regras; engenharia valida arquitetura, segurança e
contratos; operação valida fluxos; o responsável pela promoção confirma o
checklist de produção. Documento sem status explícito é considerado `Rascunho`.
