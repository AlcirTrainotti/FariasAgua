import { supabase } from "./supabase";

// Espelho de src/lib/journey.ts (app web) — fina camada sobre as RPCs
// transacionais de supabase/migrations/0012_operational_rpc.sql e seguintes.

export interface JourneyItemInput {
  product_id: string;
  quantity: number;
}

export interface ContainerItemInput {
  container_type_id: string;
  quantity: number;
}

export interface PaymentInput {
  method: "dinheiro" | "pix" | "cartao" | "fiado";
  amount: number;
  amount_expected: number;
  change_given?: number;
  divergence_reason?: string;
}

export const journeyApi = {
  async openJourney(vehicleId: string, odometerStart: number) {
    const { data, error } = await supabase.rpc("open_journey", {
      p_vehicle_id: vehicleId,
      p_odometer_start: odometerStart,
    });
    if (error) throw error;
    return data as string;
  },

  /** idempotencyKey: gerar uma vez por tentativa de envio e reenviar a MESMA
   * chave em caso de retry — evita duplicar a entrega se a resposta se perder
   * por rede instável (RN-023), especialmente relevante em conexão de campo. */
  async completeDelivery(
    journeyId: string,
    customerId: string | null,
    orderId: string | null,
    address: string,
    items: JourneyItemInput[],
    containerItems: ContainerItemInput[],
    payment: PaymentInput,
    idempotencyKey?: string
  ) {
    const { data, error } = await supabase.rpc("complete_delivery", {
      p_journey_id: journeyId,
      p_customer_id: customerId,
      p_order_id: orderId,
      p_address: address,
      p_items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
      p_container_items: containerItems,
      p_payment: payment,
      p_idempotency_key: idempotencyKey ?? null,
    });
    if (error) throw error;
    return data as string;
  },

  async registerSpotSale(
    journeyId: string,
    customerId: string | null,
    walkInName: string | null,
    address: string,
    items: JourneyItemInput[],
    containerItems: ContainerItemInput[],
    payment: PaymentInput,
    idempotencyKey?: string
  ) {
    const { data, error } = await supabase.rpc("register_spot_sale", {
      p_journey_id: journeyId,
      p_customer_id: customerId,
      p_walk_in_name: walkInName,
      p_address: address,
      p_items: items.map((i) => ({ product_id: i.product_id, quantity: i.quantity })),
      p_container_items: containerItems,
      p_payment: payment,
      p_idempotency_key: idempotencyKey ?? null,
    });
    if (error) throw error;
    return data as string;
  },

  async startReturn(journeyId: string) {
    const { error } = await supabase.rpc("start_journey_return", { p_journey_id: journeyId });
    if (error) throw error;
  },

  async submitClosing(
    journeyId: string,
    odometerEnd: number,
    stockOk: boolean,
    containersOk: boolean,
    paymentsOk: boolean,
    notes: string
  ) {
    const { data, error } = await supabase.rpc("submit_journey_closing", {
      p_journey_id: journeyId,
      p_odometer_end: odometerEnd,
      p_stock_ok: stockOk,
      p_containers_ok: containersOk,
      p_payments_ok: paymentsOk,
      p_divergence_notes: notes,
    });
    if (error) throw error;
    return data as string;
  },
};

/** Extrai o código estável (ex.: INSUFFICIENT_STOCK) do prefixo da mensagem de erro do Postgres. */
export function extractErrorCode(message: string): { code: string; text: string } {
  const match = message.match(/^([A-Z_]+):\s*(.*)$/s);
  if (match) return { code: match[1], text: match[2] };
  return { code: "ERROR", text: message };
}
