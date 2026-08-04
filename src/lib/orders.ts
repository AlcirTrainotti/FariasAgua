import { supabase } from "./supabase";

export interface QueueOrderItemInput {
  product_id: string;
  quantity: number;
  unit_price: number;
}

/** Fina camada sobre queue_order_for_driver (0019_order_driver_queue.sql) — coloca um
 * pedido na fila de um entregador específico quando ele não tem jornada ativa; é
 * atribuído automaticamente à jornada assim que ele a abrir (RF-DIS-001). */
export async function queueOrderForDriver(
  driverEmployeeId: string,
  customerId: string,
  items: QueueOrderItemInput[]
) {
  const { data, error } = await supabase.rpc("queue_order_for_driver", {
    p_driver_employee_id: driverEmployeeId,
    p_customer_id: customerId,
    p_items: items,
  });
  if (error) throw error;
  return data as string;
}
