# Princípios e Jornadas de UX

## Princípios

Clareza operacional; confirmação proporcional ao risco; prevenção de erro;
continuidade em telas pequenas; estados e pendências visíveis; linguagem em
português simples; acessibilidade; feedback imediato e recuperação orientada.

## Web administrativa

Dashboard prioriza operação do dia e divergências. Listas permitem busca,
filtros e detalhes rastreáveis. Ações críticas exibem impacto, solicitam motivo
quando aplicável e nunca simulam sucesso antes da confirmação do servidor.

## Aplicativo do entregador

Login → seleção/assunção do veículo → conferência da carga → jornada → fila de
entregas/venda avulsa → confirmação de produto, casco e pagamento → retorno →
fechamento. Botões têm área de toque ampla e estados carregando/sucesso/erro.

## Estados obrigatórios

Carregando, vazio, sucesso, erro recuperável, sem conexão, sem permissão,
conflito de atualização e sessão expirada. Conexão instável não pode duplicar
uma venda ou entrega; comandos críticos usam idempotência.

## Validação

Protótipos devem ser testados com gestor, estoquista e entregador. Registrar
hipóteses, tarefas observadas, falhas e decisão antes de promover mudanças de UX.
