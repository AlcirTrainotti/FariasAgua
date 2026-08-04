# ADR-003 — App mobile nativo em React Native + Expo, separado do sistema web

**Status:** Aceita

**Data:** 2026-08-03

## Contexto

O sistema web (`src/`) cobre back-office e a operação do entregador via
navegador (`src/pages/Jornada.tsx`), mas o uso real em campo — entregador
dirigindo, sem teclado/mouse, muitas vezes com conexão instável — pede um app
que rode nativamente no celular (iOS e Android), com melhor UX touch,
possibilidade de acesso a câmera/GPS/notificações no futuro, e instalação via
loja (sem depender de abrir o navegador e navegar até a URL certa a cada
turno). O pedido do cliente foi explícito: "criar o aplicativo de celular...
para rodar nativamente no iOS e Android, acessando as mesmas bases", com
perfis de entregador e, depois, gestor operacional.

## Decisão

1. **Stack:** React Native + Expo (SDK gerenciado, TypeScript). Reaproveita o
   conhecimento de React já usado no app web e permite compilar para binário
   nativo real em ambas as plataformas a partir de um único código-fonte, sem
   precisar de Xcode/Android Studio para o dia a dia de desenvolvimento
   (`expo start`, Expo Go / dev client).
2. **Localização:** pasta nova `mobile/` na raiz do mesmo repositório
   (`FariasAgua`), como um segundo pacote independente (`package.json`,
   `node_modules` e `tsconfig.json` próprios) — não um monorepo com
   workspaces compartilhados. Documentação e schema do banco continuam
   únicos e compartilhados por ambos os apps.
3. **Backend:** o app mobile aponta para o **mesmo projeto Supabase** do app
   web (mesmas tabelas, RPCs `SECURITY DEFINER` e políticas RLS — ver
   ADR-001). Nenhuma RPC ou tabela nova foi criada para o mobile; ele reusa
   integralmente `supabase/migrations/*.sql`.
4. **Autenticação:** mesmo esquema de login por CPF via e-mail sintético
   (ADR-002), com `@supabase/supabase-js` configurado com
   `@react-native-async-storage/async-storage` como adaptador de sessão (RN
   não tem `localStorage`). `navigator.userAgent`, usado no app web para
   identificar o dispositivo em `register_login_success`, foi substituído por
   `expo-device` (`Device.modelName`/`Device.osName`) — mesma finalidade,
   fonte de dado equivalente para o ambiente nativo.
5. **Escopo do v1:** só o perfil **entregador** (abrir jornada, ver estoque
   do veículo, atender pedidos atribuídos, registrar entrega/venda avulsa,
   iniciar retorno e fechar jornada — espelhando `DriverJourney` em
   `src/pages/Jornada.tsx`). O perfil de gestor operacional fica para uma
   fase seguinte; o app já bloqueia qualquer outro papel com uma tela de
   aviso, então adicionar esse perfil depois é aditivo, não uma reescrita.

## Consequências

- Duas bases de código React (web e mobile) compartilham conceitos e nomes de
  RPC, mas **não compartilham código-fonte** neste momento — mudanças na
  lógica de negócio (ex.: regras de fechamento de jornada, cálculo de
  cobrança de casco) precisam ser replicadas manualmente nos dois lugares
  (`src/lib/*.ts` no web, `mobile/src/lib/*.ts` no mobile) até que exista um
  pacote compartilhado. Isso é aceito para o v1 pelo baixo volume de lógica
  duplicada e para não acoplar o cronograma dos dois apps.
- Rodar o app requer Expo CLI (`npx expo start`) e, para build de
  loja/instalação em device físico sem Expo Go, EAS Build — não coberto por
  este ADR, fica para quando houver necessidade de publicar nas lojas.
- `mobile/.env.local` (não versionado) precisa das mesmas credenciais Supabase
  do `.env.local` do app web, só que com prefixo `EXPO_PUBLIC_*` em vez de
  `VITE_*` (convenção do Expo para variáveis expostas ao bundle do cliente).
- O picker nativo (`<select>` do HTML não existe em RN) foi implementado com
  `@react-native-picker/picker`-like modal próprio (`mobile/src/components/ui.tsx#Select`)
  para manter a mesma UX de lista do web sem depender de biblioteca de picker
  nativo por plataforma.

## Alternativas rejeitadas

- **PWA (web app instalável) em vez de app nativo:** rejeitado porque o
  pedido do cliente foi explicitamente por app nativo, e PWA no iOS tem
  limitações relevantes de push notification e acesso a hardware que
  provavelmente serão necessárias nas fases seguintes (GPS de entrega,
  notificação de novo pedido atribuído).
- **Flutter:** rejeitado para não introduzir uma segunda linguagem/stack
  (Dart) quando a equipe já domina React/TypeScript no app web — React
  Native reaproveita esse conhecimento diretamente.
- **Monorepo com workspaces compartilhando `src/lib`:** considerado, mas
  adiado — adicionaria complexidade de build (resolução de módulos entre
  pacotes, que já causou conflito com o CLI do Expo tentando detectar raiz de
  workspace neste repositório) sem benefício imediato para um v1 de escopo
  pequeno (só entregador). Reavaliar quando o gestor operacional entrar no
  app mobile e a duplicação de lógica crescer.
