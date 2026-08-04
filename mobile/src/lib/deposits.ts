import type { Product } from "../types/database";

// Espelho de src/lib/deposits.ts (app web).
export function computeDepositCharge(
  rows: { productId: string; quantity: string }[],
  containerRows: { quantity: string }[],
  products: Product[]
): { charge: number; missingUnits: number } {
  let available = containerRows.reduce((s, c) => s + (Number(c.quantity) || 0), 0);
  let charge = 0;
  let missingUnits = 0;
  for (const r of rows) {
    const product = products.find((p) => p.id === r.productId);
    if (!product?.requires_container) continue;
    const qty = Number(r.quantity) || 0;
    const covered = Math.min(qty, available);
    available -= covered;
    const missing = qty - covered;
    if (missing > 0) {
      charge += missing * Number(product.container_deposit_price ?? 0);
      missingUnits += missing;
    }
  }
  return { charge, missingUnits };
}
