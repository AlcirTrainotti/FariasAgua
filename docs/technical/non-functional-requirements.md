# Requisitos Não Funcionais

- `RNF-SEC-001`: menor privilégio, RLS no Supabase e segredos fora do código.
- `RNF-SEC-002`: senha nunca em texto puro; sessões expiram e podem ser revogadas.
- `RNF-AUD-001`: operações críticas possuem trilha e identificador de correlação.
- `RNF-REL-001`: comandos críticos são transacionais e idempotentes.
- `RNF-REL-002`: migrações são versionadas, testadas e possuem plano de retorno.
- `RNF-PER-001`: consultas operacionais usuais devem responder em até 2 s no p95.
- `RNF-UX-001`: web responsiva e aplicativo tolerante a conexão instável.
- `RNF-ACC-001`: controles acessíveis por teclado, com rótulos e contraste adequado.
- `RNF-OBS-001`: erros têm correlação, ambiente, versão e contexto sem dados sensíveis.
- `RNF-PRV-001`: coleta e retenção observam LGPD e necessidade operacional.
- `RNF-BKP-001`: produção possui backup e restauração periodicamente testada.
- `RNF-CMP-001`: contratos públicos têm compatibilidade ou versão explícita.

Metas quantitativas definitivas de disponibilidade, RPO, RTO e retenção devem
ser aprovadas antes do go-live.
