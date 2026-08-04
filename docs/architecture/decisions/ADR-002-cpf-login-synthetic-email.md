# ADR-002 — Login por CPF sobre Supabase Auth via e-mail sintético

**Status:** Aceita

**Data:** 2026-08-03

## Contexto

`RF-AUT-001` exige autenticação por CPF/usuário e senha. O Supabase Auth,
usado pela arquitetura (ADR-001, `docs/architecture/architecture-overview.md`),
autentica nativamente por e-mail e senha — não há campo de login alternativo
por CPF sem customizar o serviço de auth (GoTrue) ou operar um servidor de
autenticação próprio, o que contradiria a decisão de usar o Supabase gerenciado.

## Decisão

Cada usuário recebe, no Supabase Auth, um e-mail sintético e determinístico
derivado do CPF: `{cpf_apenas_digitos}@cpf.farias-agua.internal`. A tela de
login (`src/pages/Login.tsx`) captura o CPF, converte para esse e-mail
(`src/lib/auth.ts#cpfToEmail`, espelhado no banco por
`login_email_for_cpf()` em `supabase/migrations/0011_auth_functions.sql`) e
chama `supabase.auth.signInWithPassword`. O domínio `.internal` nunca recebe
e-mail de verdade — é só uma chave de login.

Bloqueio por tentativas inválidas (`RF-AUT-002`) não pode consultar
`user_profiles` antes da sessão existir (RLS exige `auth.uid()`), então duas
funções `SECURITY DEFINER` sem exigência de sessão fazem essa ponte:
`check_login_allowed(cpf)` (antes da tentativa) e `register_login_failure(cpf)`
/ `register_login_success()` (depois). Parâmetros de bloqueio ficam na tabela
`parameters` (`max_login_attempts`, `login_lock_minutes`), ajustáveis sem
deploy.

## Consequências

- **Atualização 2026-08-03:** a criação de login deixou de ser manual. A Edge
  Function `create-user` (`supabase/functions/create-user/`) usa a service
  role no servidor para criar `auth.users` + `employees` + `user_profiles`
  numa chamada só, acionada pela tela de Usuários. Só quem já é
  administrador/gestor pode chamar (a função confere o papel de quem chama
  antes de usar a service role). O primeiro admin de cada ambiente ainda
  precisa ser criado manualmente (não existe ninguém pra autorizar o
  primeiro) — passo a passo em `supabase/README.md`.
- O e-mail sintético nunca deve ser usado para envio de e-mail (recuperação de
  senha por e-mail não funciona nesse formato). Recuperação de senha
  self-service não existe ainda — hoje é sempre um admin trocando a senha por
  outro admin (ou o próprio usuário logado trocando a sua, em "Meu perfil").
- Trocar de CPF exige recriar o vínculo de auth (mudar e-mail no
  `auth.users` e em `user_profiles.cpf` na mesma operação) — não é uma
  operação self-service ainda.

## Alternativas rejeitadas

- **Servidor de auth próprio (JWT custom):** rejeitado por contradizer a
  decisão de usar Supabase gerenciado (ADR-001) e adicionar superfície de
  segurança própria sem necessidade real no MVP.
- **Login por e-mail real do funcionário:** rejeitado porque nem todo
  entregador tem e-mail corporativo, e o requisito de produto (`RF-AUT-001`)
  pede explicitamente CPF como identificador.
