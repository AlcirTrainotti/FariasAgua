# Política de Versionamento

O produto usa SemVer `MAJOR.MINOR.PATCH`:

- `MAJOR`: mudança incompatível de contrato ou operação.
- `MINOR`: funcionalidade compatível.
- `PATCH`: correção compatível, inclusive documentação relevante.

Durante desenvolvimento inicial, versões podem permanecer `0.y.z`; `1.0.0`
marca o primeiro go-live aprovado. Tags `vX.Y.Z` são criadas somente a partir de
`main` após promoção. Pre-releases opcionais: `v1.0.0-rc.1`.

API pública é versionada por caminho (`/api/v1`). Banco é versionado por
migrações imutáveis. Documentos registram versão/status e mudanças relevantes
entram no `CHANGELOG.md`, seguindo categorias Added, Changed, Fixed, Deprecated,
Removed e Security.
