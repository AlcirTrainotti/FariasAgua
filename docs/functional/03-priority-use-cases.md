# Casos de Uso Prioritários

## UC-001 — Abrir jornada

Entregador autenticado seleciona veículo disponível, confere carga e informa
quilometragem. O sistema valida pendências e exclusividade, registra o estoque
inicial imutável e abre a jornada.

## UC-002 — Carregar veículo

Estoquista informa itens, sistema valida saldo da base e capacidade; após dupla
confirmação, uma transferência reduz a base e aumenta o estoque do veículo.

## UC-003 — Distribuir pedido

Gestor atribui pedido elegível a jornada ativa com carga suficiente, define
prioridade/posição e o sistema notifica o entregador.

## UC-004 — Concluir entrega

Entregador informa quantidades, cascos recolhidos, pagamento, posição e
ocorrências. Uma transação conclui a entrega, baixa estoque e registra financeiro.

## UC-005 — Venda avulsa

Durante jornada ativa, entregador identifica cliente ou consumidor eventual,
registra itens, preço, pagamento e cascos; aplicam-se as mesmas validações da entrega.

## UC-006 — Retornar e fechar jornada

Base confere produtos, cascos, valores e quilometragem. Diferenças exigem
justificativa/ocorrência e, conforme alçada, aprovação antes do fechamento.

## UC-007 — Estornar operação

Usuário autorizado informa motivo. O sistema valida reversibilidade, cria
movimentos compensatórios e mantém o documento e a auditoria originais.
