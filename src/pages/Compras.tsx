import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, PackageCheck } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { supabase } from "@/lib/supabase";
import type { Purchase, Supplier, Base, Product } from "@/types/database";

const statusTone: Record<Purchase["status"], "success" | "warning" | "neutral" | "danger"> = {
  rascunho: "neutral",
  confirmada: "warning",
  recebida: "success",
  cancelada: "danger",
};

export default function Compras() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [bases, setBases] = useState<Base[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [supplierNames, setSupplierNames] = useState<Record<string, string>>({});

  const [supplierId, setSupplierId] = useState("");
  const [baseId, setBaseId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [rows, setRows] = useState([{ productId: "", quantity: "", unitPrice: "" }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [{ data: p }, { data: s }, { data: b }, { data: pr }] = await Promise.all([
      supabase.from("purchases").select("*").order("created_at", { ascending: false }),
      supabase.from("suppliers").select("*").eq("active", true).order("name"),
      supabase.from("bases").select("*").eq("active", true).order("name"),
      supabase.from("products").select("*").eq("active", true).order("name"),
    ]);
    setPurchases((p as Purchase[]) ?? []);
    setSuppliers((s as Supplier[]) ?? []);
    setBases((b as Base[]) ?? []);
    setProducts((pr as Product[]) ?? []);
    setSupplierNames(Object.fromEntries(((s as Supplier[]) ?? []).map((x) => [x.id, x.name])));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function addRow() {
    setRows([...rows, { productId: "", quantity: "", unitPrice: "" }]);
  }
  function removeRow(i: number) {
    setRows(rows.filter((_, idx) => idx !== i));
  }
  function updateRow(i: number, patch: Partial<(typeof rows)[number]>) {
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  const total = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);

  async function handleCreatePurchase() {
    const validRows = rows.filter((r) => r.productId && r.quantity && r.unitPrice);
    if (!supplierId || !baseId || validRows.length === 0) return;
    setSaving(true);
    setError(null);

    const { data: purchase, error: purchaseError } = await supabase
      .from("purchases")
      .insert({ supplier_id: supplierId, base_id: baseId, invoice_number: invoiceNumber || null, status: "confirmada", total })
      .select()
      .single();

    if (purchaseError || !purchase) {
      setError(purchaseError?.message ?? "Não foi possível salvar a compra.");
      setSaving(false);
      return;
    }

    const { error: itemsError } = await supabase.from("purchase_items").insert(
      validRows.map((r) => ({
        purchase_id: purchase.id,
        product_id: r.productId,
        quantity: Number(r.quantity),
        unit_price: Number(r.unitPrice),
      }))
    );
    if (itemsError) {
      setError(itemsError.message);
      setSaving(false);
      return;
    }

    setSupplierId("");
    setBaseId("");
    setInvoiceNumber("");
    setRows([{ productId: "", quantity: "", unitPrice: "" }]);
    setSaving(false);
    load();
  }

  async function handleReceive(purchase: Purchase) {
    setError(null);
    const { data: items } = await supabase.from("purchase_items").select("*").eq("purchase_id", purchase.id);
    const { data: location } = await supabase
      .from("stock_locations")
      .select("id")
      .eq("base_id", purchase.base_id)
      .eq("kind", "base")
      .maybeSingle();

    if (!location) {
      setError("Localização de estoque da base não encontrada.");
      return;
    }

    for (const item of items ?? []) {
      const { error: movementError } = await supabase.from("stock_movements").insert({
        movement_type: "entrada",
        product_id: item.product_id,
        quantity: item.quantity,
        destination_location_id: location.id,
        reference_type: "purchase",
        reference_id: purchase.id,
      });
      if (movementError) {
        setError(`Falha ao lançar entrada de estoque: ${movementError.message}`);
        return;
      }
    }

    const { error: updateError } = await supabase
      .from("purchases")
      .update({ status: "recebida", received_at: new Date().toISOString() })
      .eq("id", purchase.id);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Compras</h2>
        <p className="text-xs text-slate-500 mt-0.5">Registro das compras feitas junto aos fornecedores.</p>
      </div>

      <Card>
        <CardHeader title="Nova compra" />
        {(suppliers.length === 0 || bases.length === 0) && (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5 mb-4">
            {suppliers.length === 0 && bases.length === 0
              ? 'Cadastre um fornecedor (em "Parceiros") e uma filial (em "Filiais & Frota") antes de registrar uma compra.'
              : suppliers.length === 0
                ? 'Cadastre um fornecedor em "Parceiros" antes de registrar uma compra.'
                : 'Cadastre uma filial em "Filiais & Frota" antes de registrar uma compra.'}
          </p>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-5">
          <div>
            <label className="label">Fornecedor</label>
            <select className="input" value={supplierId} onChange={(e) => setSupplierId(e.target.value)}>
              <option value="">Selecione…</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Base de recebimento</label>
            <select className="input" value={baseId} onChange={(e) => setBaseId(e.target.value)}>
              <option value="">Selecione…</option>
              {bases.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Nº Nota Fiscal</label>
            <input className="input" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <select
                className="input flex-1 min-w-[180px]"
                value={r.productId}
                onChange={(e) => updateRow(i, { productId: e.target.value })}
              >
                <option value="">Produto…</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <input className="input w-24" type="number" placeholder="Qtd." value={r.quantity} onChange={(e) => updateRow(i, { quantity: e.target.value })} />
              <input
                className="input w-28"
                type="number"
                placeholder="Valor unit."
                value={r.unitPrice}
                onChange={(e) => updateRow(i, { unitPrice: e.target.value })}
              />
              <button type="button" className="btn-ghost px-2.5" onClick={() => removeRow(i)}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          <button type="button" className="btn-ghost" onClick={addRow}>
            <Plus size={14} /> Adicionar item
          </button>
        </div>

        <div className="text-right mt-4 text-sm">
          <span className="text-slate-500">Total: </span>
          <span className="font-display font-bold text-brand-greenDark">R$ {total.toFixed(2)}</span>
        </div>

        {error && <p className="text-xs text-red-600 mt-2">{error}</p>}

        <button className="btn-primary mt-3" disabled={saving || !supplierId || !baseId} onClick={handleCreatePurchase}>
          {saving ? "Salvando…" : "Salvar compra"}
        </button>
      </Card>

      <Card>
        <CardHeader title="Histórico de compras" />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[560px] sm:min-w-0">
            <thead>
              <tr>
                <th>Data</th>
                <th>Fornecedor</th>
                <th>NF</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {purchases.map((c) => (
                <tr key={c.id}>
                  <td className="text-slate-500">{new Date(c.created_at).toLocaleDateString("pt-BR")}</td>
                  <td className="font-medium">{supplierNames[c.supplier_id] ?? "—"}</td>
                  <td>{c.invoice_number ?? "—"}</td>
                  <td>R$ {Number(c.total).toFixed(2)}</td>
                  <td>
                    <Badge tone={statusTone[c.status]}>{c.status}</Badge>
                  </td>
                  <td>
                    {c.status === "confirmada" && (
                      <button className="btn-secondary" onClick={() => handleReceive(c)}>
                        <PackageCheck size={14} /> Receber
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400 py-6">
                    Nenhuma compra registrada ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
