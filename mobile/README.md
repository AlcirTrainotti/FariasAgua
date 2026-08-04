# Farias Água — App do Entregador (mobile)

App nativo (iOS/Android) em React Native + Expo para o perfil **entregador**.
Ver `../docs/architecture/decisions/ADR-003-mobile-app-react-native-expo.md`
para o contexto da decisão. Aponta para o mesmo projeto Supabase do app web
(`../src`) — mesmas tabelas, RPCs e políticas RLS, nenhum schema novo.

## Setup

1. `npm install`
2. Copie `.env.example` para `.env.local` e preencha com as mesmas
   credenciais do `.env.local` do app web (Project Settings → API no
   Supabase Dashboard) — só muda o prefixo (`EXPO_PUBLIC_*` em vez de
   `VITE_*`).
3. `npm run start` (abre o Metro bundler; escaneie o QR code com o app
   **Expo Go** no celular, ou rode `npm run ios` / `npm run android` com um
   simulador/emulador configurado).

## Escopo v1

Só o perfil `entregador`: abrir jornada, ver estoque do veículo, atender
pedidos atribuídos, registrar entrega/venda avulsa (com cascos e pagamento
confirmados na hora), iniciar retorno e fechar jornada. Qualquer outro papel
que fizer login recebe uma tela de aviso — o perfil de gestor operacional é
uma fase futura (ver ADR-003).

## Estrutura

```
mobile/
  App.tsx                        — providers (Auth, SafeArea) + navigator
  src/
    lib/                         — supabase client, auth (CPF), journeyApi, format, deposits, uuid
    types/database.ts            — espelho manual de src/types/database.ts (web)
    contexts/AuthContext.tsx     — sessão + perfil (espelho do web)
    components/ui.tsx            — kit de UI mínimo (Card, Select, Button, Badge...)
    navigation/AppNavigator.tsx  — troca Login ⇄ Jornada conforme sessão/papel
    screens/
      LoginScreen.tsx
      JourneyScreen.tsx          — orquestra a tela do entregador
      journey/
        OpenJourneyForm.tsx
        ActiveJourneyPanel.tsx
        SaleForm.tsx             — entrega e venda avulsa
        ClosingForm.tsx
```

## Importante

- Lógica de negócio (regras de fechamento, cálculo de cobrança de casco,
  formatação de documento) é **duplicada manualmente** de `src/lib/*.ts` do
  app web — não há pacote compartilhado ainda (ver "Alternativas rejeitadas"
  no ADR-003). Ao mudar uma regra de negócio no app web, replique aqui.
- Idempotência (`RN-023`): toda ação de entrega/venda avulsa gera uma chave
  (`mobile/src/lib/uuid.ts`, via `expo-crypto`) uma vez por abertura do
  formulário — importante em campo, onde a conexão cai com frequência.
