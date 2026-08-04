# Convenções de Nomenclatura

- Documentos: inglês em `kebab-case.md`; conteúdo em português.
- Identificadores estáveis: `RF-MOD-NNN`, `RN-NNN`, `UC-NNN`, `ADR-NNN`.
- Branches temporárias: `feat/descricao`, `fix/descricao`, `docs/descricao`,
  `chore/descricao`, sempre derivadas de `Dev`.
- Commits: Conventional Commits (`docs:`, `feat:`, `fix:`, `chore:`).
- Banco: tabelas/colunas em `snake_case`, plural para tabelas, UUID em `id`.
- API: recursos plurais em `kebab-case`; JSON em `camelCase`; comandos verbais.
- TypeScript: componentes/tipos em `PascalCase`, funções/variáveis em `camelCase`.
- Variáveis de ambiente: `UPPER_SNAKE_CASE`; nunca registrar segredo no Git.

Arquivos não devem conter `final`, `novo` ou datas como substituto de versão.
Use histórico Git, cabeçalho de versão e changelog.
