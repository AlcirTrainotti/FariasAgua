import { supabase } from "./supabase";

export interface OrderItemInput {
  product_id: string;
  quantity: number;
}

/** Fina camada sobre create_order_for_driver (0022_unified_order_for_driver.sql) —
 * registra uma venda contra um entregador específico. O servidor decide sozinho se
 * ela vai direto para a jornada ativa dele (status 'atribuido') ou fica pendente até
 * ele abrir jornada (status 'pendente', RF-DIS-001) — nunca bloqueia por falta de
 * jornada. Preço vem sempre do preço vigente no servidor; pagamento e cascos só são
 * confirmados pelo entregador na entrega. */
export async function createOrderForDriver(
  driverEmployeeId: string,
  customerId: string,
  address: string,
  items: OrderItemInput[],
  idempotencyKey?: string
) {
  const { data, error } = await supabase.rpc("create_order_for_driver", {
    p_driver_employee_id: driverEmployeeId,
    p_customer_id: customerId,
    p_address: address,
    p_items: items,
    p_idempotency_key: idempotencyKey ?? null,
  });
  if (error) throw error;
  return data as string;
}
