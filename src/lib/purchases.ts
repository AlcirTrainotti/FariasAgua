import { supabase } from "./supabase";

export interface PurchaseProductItemInput {
  product_id: string;
  quantity: number;
  unit_price: number;
}

export interface PurchaseContainerItemInput {
  container_type_id: string;
  quantity: number;
}

/** Fina camada sobre as RPCs de supabase/migrations/0016_purchase_containers_rpc.sql.
 * register_purchase já debita da base os cascos (úteis/não úteis) levados ao fornecedor;
 * receive_purchase credita os produtos cheios quando a mercadoria volta. */
export const purchasesApi = {
  async registerPurchase(
    supplierId: string,
    baseId: string,
    invoiceNumber: string | null,
    productItems: PurchaseProductItemInput[],
    containerItems: PurchaseContainerItemInput[],
    idempotencyKey?: string
  ) {
    const { data, error } = await supabase.rpc("register_purchase", {
      p_supplier_id: supplierId,
      p_base_id: baseId,
      p_invoice_number: invoiceNumber,
      p_product_items: productItems,
      p_container_items: containerItems,
      p_idempotency_key: idempotencyKey ?? null,
    });
    if (error) throw error;
    return data as string;
  },

  async receivePurchase(purchaseId: string) {
    const { error } = await supabase.rpc("receive_purchase", { p_purchase_id: purchaseId });
    if (error) throw error;
  },
};
