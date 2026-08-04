# Requisitos Funcionais

**Status:** Base consolidada do MVP

## Autenticação e organização

- `RF-AUT-001`: autenticar por CPF/usuário e senha.
- `RF-AUT-002`: bloquear tentativas inválidas conforme parâmetro.
- `RF-AUT-003`: aplicar perfis e registrar usuário/dispositivo da ação.
- `RF-ORG-001`: manter empresa, unidades, bases e base principal.
- `RF-USR-001`: manter funcionários, usuários, perfis e status sem apagar histórico.

## Cadastros

- `RF-PRD-001`: manter produtos, unidade, volume, preço e exigência de casco.
- `RF-CLI-001`: manter clientes, múltiplos endereços e histórico de pedidos.
- `RF-FOR-001`: manter fornecedores, endereço, produtos fornecidos e condições.
- `RF-VEI-001`: manter veículos, capacidade, base, situação e quilometragem.

## Estoque e suprimentos

- `RF-EST-001`: consultar saldos por localização, produto e tipo de casco,
  distinguindo cascos úteis de não úteis (RN-018) e alertando acúmulo (RN-027).
- `RF-EST-002`: contar fisicamente e gerar ajuste justificado de divergência.
- `RF-MOV-001`: criar, confirmar e estornar movimentações rastreáveis.
- `RF-CAS-001`: manter o catálogo de tipos de casco e sua classificação útil/não útil.
- `RF-CMP-001`: registrar compra (incluindo os cascos entregues ao fornecedor),
  conferência e entrada dos produtos cheios na base (RN-026).
- `RF-CAR-001`: carregar/recarregar veículo validando saldo e capacidade.

## Operação

- `RF-JOR-001`: abrir uma jornada por entregador e veículo, com carga inicial.
- `RF-PED-001`: criar, priorizar, atribuir, alterar e cancelar pedidos elegíveis.
- `RF-DIS-001`: distribuir e reordenar pedidos entre entregadores ativos.
- `RF-ENT-001`: concluir entrega, incluindo quantidades, cascos, localização e ocorrência.
- `RF-VAV-001`: registrar venda avulsa durante jornada autorizada (pelo próprio
  entregador, por atendente_vendedor ou por back-office).
- `RF-PAG-001`: registrar forma, valor, troco e conciliação de pagamento.
- `RF-RET-001`: conferir retorno, estoque, cascos, valores e quilometragem.
- `RF-FEC-001`: fechar e aprovar jornada, justificando divergências.

## Gestão e controle

- `RF-OCO-001`: registrar, classificar, atribuir e encerrar ocorrências.
- `RF-DSH-001`: exibir operação, vendas, estoque, entregas e divergências.
- `RF-AUD-001`: consultar trilha imutável de eventos e alterações.

Detalhes devem ser refinados em histórias e critérios de aceite antes da
implementação. Novos requisitos recebem o próximo número livre do módulo.
