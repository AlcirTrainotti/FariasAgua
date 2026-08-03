# Catálogo de Regras de Negócio

**Status:** Base consolidada; numeração é estável.

| ID | Regra | Aplicação |
|---|---|---|
| RN-001 | Apenas usuários ativos podem autenticar ou renovar sessão. | autenticação |
| RN-002 | Um usuário não pode manter duas sessões móveis simultâneas. | aplicativo |
| RN-003 | Um motorista possui no máximo uma jornada aberta. | jornada |
| RN-004 | Um veículo possui no máximo uma jornada aberta. | jornada |
| RN-005 | Estoque inicial da jornada é imutável; erro gera ajuste. | jornada/estoque |
| RN-006 | Todo estoque pertence a uma localização válida. | estoque |
| RN-007 | Todo saldo é consequência de movimentações confirmadas. | estoque |
| RN-008 | Saldo negativo é proibido, salvo exceção formal parametrizada. | estoque |
| RN-009 | Movimento confirmado não é excluído; somente estornado. | estoque/auditoria |
| RN-010 | Transferência debita origem e credita destino atomicamente. | estoque |
| RN-011 | Carregamento respeita saldo da base e capacidade do veículo. | carregamento |
| RN-012 | Veículo bloqueado ou em manutenção não inicia jornada. | frota |
| RN-013 | Nova jornada exige fechamento anterior sem pendência impeditiva. | jornada |
| RN-014 | Pedido concluído não pode ser livremente alterado. | pedidos |
| RN-015 | Entrega exige jornada ativa e estoque suficiente no veículo. | entrega |
| RN-016 | Entrega registra quantidade, cascos e pagamento numa transação. | entrega |
| RN-017 | Venda avulsa só ocorre em jornada ativa e com permissão. | vendas |
| RN-018 | Cascos Imperatriz e Life são classificados como não úteis no MVP. | cascos |
| RN-019 | Divergência de estoque ou pagamento exige justificativa. | fechamento |
| RN-020 | Usuário executor não aprova o próprio ajuste relevante. | controle |
| RN-021 | Fechamento exige conferência de carga, cascos e recebimentos. | fechamento |
| RN-022 | Ações críticas registram usuário, data, correlação e origem. | auditoria |
| RN-023 | Repetição de comando crítico com a mesma chave é idempotente. | API |
| RN-024 | Alteração de preço gera histórico e vigência. | produtos |
| RN-025 | Registros com histórico não são apagados; são inativados. | cadastros |
| RN-026 | Compra debita da base os cascos entregues ao fornecedor e credita os produtos cheios só no recebimento. | compras |
| RN-027 | Acúmulo de cascos não úteis (Imperatriz/Life) acima de um limite parametrizável gera alerta na tela de Estoque. | cascos |

## Padrão para novas regras

Adicionar descrição, motivação, aplicação, exceções, casos de uso, módulos e
indicação de parametrização. Nunca reutilizar identificador removido; marcar a
regra como descontinuada e apontar sua substituta.
