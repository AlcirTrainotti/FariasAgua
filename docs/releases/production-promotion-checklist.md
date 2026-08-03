# Checklist de Promoção para Produção

## Aprovação

- [ ] PR é exclusivamente `Dev` → `main`, revisado e aprovado.
- [ ] Escopo, versão, changelog, responsáveis e janela estão definidos.
- [ ] Requisitos, regras, UX, API e ADRs afetados estão atualizados.

## Qualidade e segurança

- [ ] Build, lint, tipos e testes passam no commit exato.
- [ ] Fluxos críticos e responsividade foram validados em `farias-agua-dev`.
- [ ] Autorização/RLS, logs e ausência de segredos foram revisados.
- [ ] Dependências e vulnerabilidades críticas foram avaliadas.

## Vercel e Supabase

- [ ] Destinos confirmados: `farias-agua` e nunca `farias-agua-dev`.
- [ ] Variáveis/domínios de produção conferidos sem expor valores.
- [ ] Migrações testadas em dev, ordenadas e compatíveis.
- [ ] Backup/restauração, rollback e impacto de dados estão validados.

## Publicação e pós-deploy

- [ ] Responsável autorizou o merge e a implantação.
- [ ] Migração e aplicação foram publicadas na ordem planejada.
- [ ] Smoke test cobre login, estoque, jornada, entrega, pagamento e fechamento.
- [ ] Logs, erros, latência e integrações foram monitorados.
- [ ] Tag/release foi criada e resultado comunicado.
- [ ] Em falha, rollback executado e incidente registrado.
