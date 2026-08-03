# Farias Água

Sistema de gestão operacional para distribuição de água da Farias Gás.

## Documentação

A documentação oficial está em [`docs/`](docs/README.md). Comece pelo
[`Índice Mestre`](docs/INDEX.md) para consultar escopo, arquitetura, UX,
regras de negócio, APIs e governança.

## Fluxo de entrega

- `Dev`: desenvolvimento e validação.
- `main`: produção; recebe somente alterações promovidas e aprovadas a partir de `Dev`.

Ambientes: `farias-agua-dev` (desenvolvimento) e `farias-agua` (produção),
em Vercel e Supabase.
