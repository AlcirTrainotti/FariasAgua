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
| RN-028 | Se a soma dos cascos devolvidos numa entrega/venda avulsa for menor que o volume de itens vendidos que exigem casco, a diferença é cobrada pelo valor do casco do produto e somada ao total do pedido. | cascos/vendas |
| RN-029 | Registrar uma venda contra um entregador nunca é bloqueado pela ausência de jornada ativa: se ele estiver em rota, o pedido é atribuído direto à jornada; senão, fica pendente e é atribuído automaticamente assim que ele abrir jornada. | pedidos/jornada |
| RN-030 | Uma jornada pode ser criada "na fila" (sem veículo) para um entregador; ao abrir a própria jornada ele assume essa mesma linha e só então escolhe o veículo — não cria uma segunda jornada. Só é permitida se não houver jornada aberta, em retorno ou já na fila para o entregador (estende RN-003). | jornada |
| RN-031 | Jornadas devem ser sempre finalizadas no mesmo dia em que foram abertas. | jornada |
| RN-032 | Preço unitário de um item vendido é sempre o preço vigente resolvido no servidor no momento do comando — nunca um valor recebido do cliente. | vendas/produtos |
| RN-033 | Pagamento recebido e cascos devolvidos só são confirmados no momento da entrega (pelo entregador); registrar uma venda antecipadamente (fila) não coleta esses dados. | vendas/entrega |

## Padrão para novas regras

Adicionar descrição, motivação, aplicação, exceções, casos de uso, módulos e
indicação de parametrização. Nunca reutilizar identificador removido; marcar a
regra como descontinuada e apontar sua substituta.
