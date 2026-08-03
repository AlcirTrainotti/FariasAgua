# Fluxo Git: Dev → main

> O repositório usa atualmente `Dev` com D maiúsculo. Nomes de branch são
> sensíveis a maiúsculas; `dev` e `Dev` não são equivalentes.

## Regras

- `main` representa produção e não recebe commits diretos.
- `Dev` representa desenvolvimento integrado e alimenta o ambiente dev.
- Trabalho isolado parte de `Dev` e volta por pull request revisado.
- Promoção ocorre por PR `Dev` → `main`, após checklist e aprovação.
- Correção urgente parte de `main`, é validada e retorna também a `Dev`.
- Não reescrever histórico publicado de `main` ou `Dev`.

## Proteções recomendadas

Exigir PR, ao menos uma aprovação, checks obrigatórios, conversa resolvida,
branch atualizada e bloqueio de force-push/delete. Em `main`, restringir quem
pode promover e exigir aprovação do ambiente de produção.

## Commits e PRs

Commits pequenos e descritivos. PR inclui objetivo, requisitos/regras afetados,
evidência de testes, migrações, riscos, documentação e plano de rollback.
