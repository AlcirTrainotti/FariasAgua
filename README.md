# Farias Água

Sistema de gestão operacional para distribuição de água da Farias Gás.

- **Sistema web** (back-office + operação via navegador): raiz deste repositório (`src/`).
- **App mobile do entregador** (React Native + Expo, nativo iOS/Android): [`mobile/`](mobile/README.md) — ver [ADR-003](docs/architecture/decisions/ADR-003-mobile-app-react-native-expo.md).

## Documentação

A documentação oficial está em [`docs/`](docs/README.md). Comece pelo
[`Índice Mestre`](docs/INDEX.md) para consultar escopo, arquitetura, UX,
regras de negócio, APIs e governança.

## Fluxo de entrega

- `Dev`: desenvolvimento e validação.
- `main`: produção; recebe somente alterações promovidas e aprovadas a partir de `Dev`.

Ambientes: `farias-agua-dev` (desenvolvimento) e `farias-agua` (produção),
em Vercel e Supabase.
