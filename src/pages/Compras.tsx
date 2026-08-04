import { useEffect, useState, useCallback } from "react";
import { Plus, Trash2, PackageCheck, Info } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { supabase } from "@/lib/supabase";
import { purchasesApi } from "@/lib/purchases";
import { extractErrorCode } from "@/lib/journey";
import type { Purchase, PurchaseContainerItem, Supplier, Base, Product, ContainerType } from "@/types/database";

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
  const [containerTypes, setContainerTypes] = useState<ContainerType[]>([]);
  const [supplierNames, setSupplierNames] = useState<Record<string, string>>({});
  const [containerSummary, setContainerSummary] = useState<Record<string, string>>({});

  const [supplierId, setSupplierId] = useState("");
  const [baseId, setBaseId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [rows, setRows] = useState([{ productId: "", quantity: "", unitPrice: "" }]);
  const [containerRows, setContainerRows] = useState([{ containerTypeId: "", quantity: "" }]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receivingId, setReceivingId] = useState<string | null>(null);
  // Gerada uma vez e trocada a cada compra registrada com sucesso — se ficar igual
  // (retry após falha de rede), o servidor devolve a mesma compra em vez de duplicar.
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  const load = useCallback(async () => {
    const [{ data: p }, { data: s }, { data: b }, { data: pr }, { data: ct }, { data: pci }] = await Promise.all([
      supabase.from("purchases").select("*").order("created_at", { ascending: false }),
      supabase.from("suppliers").select("*").eq("active", true).order("name"),
      supabase.from("bases").select("*").eq("active", true).order("name"),
      supabase.from("products").select("*").eq("active", true).order("name"),
      supabase.from("container_types").select("*").eq("active", true).order("name"),
      supabase.from("purchase_container_items").select("*"),
    ]);
    setPurchases((p as Purchase[]) ?? []);
    setSuppliers((s as Supplier[]) ?? []);
    setBases((b as Base[]) ?? []);
    setProducts((pr as Product[]) ?? []);
    setContainerTypes((ct as ContainerType[]) ?? []);
    setSupplierNames(Object.fromEntries(((s as Supplier[]) ?? []).map((x) => [x.id, x.name])));

    const containerNameMap = new Map(((ct as ContainerType[]) ?? []).map((c) => [c.id, c.name]));
    const byPurchase = new Map<string, string[]>();
    for (const item of (pci as PurchaseContainerItem[]) ?? []) {
      const label = `${containerNameMap.get(item.container_type_id) ?? "casco"}: ${item.quantity}`;
      byPurchase.set(item.purchase_id, [...(byPurchase.get(item.purchase_id) ?? []), label]);
    }
    setContainerSummary(Object.fromEntries([...byPurchase.entries()].map(([k, v]) => [k, v.join(", ")])));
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

  function addContainerRow() {
    setContainerRows([...containerRows, { containerTypeId: "", quantity: "" }]);
  }
  function removeContainerRow(i: number) {
    setContainerRows(containerRows.filter((_, idx) => idx !== i));
  }
  function updateContainerRow(i: number, patch: Partial<(typeof containerRows)[number]>) {
    setContainerRows(containerRows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  const total = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);

  async function handleCreatePurchase() {
    const validRows = rows.filter((r) => r.productId && r.quantity && r.unitPrice);
    const validContainerRows = containerRows.filter((r) => r.containerTypeId && r.quantity);
    if (!supplierId || !baseId || validRows.length === 0) return;
    setSaving(true);
    setError(null);
    try {
      await purchasesApi.registerPurchase(
        supplierId,
        baseId,
        invoiceNumber || null,
        validRows.map((r) => ({ product_id: r.productId, quantity: Number(r.quantity), unit_price: Number(r.unitPrice) })),
        validContainerRows.map((r) => ({ container_type_id: r.containerTypeId, quantity: Number(r.quantity) })),
        idempotencyKey
      );
      setSupplierId("");
      setBaseId("");
      setInvoiceNumber("");
      setRows([{ productId: "", quantity: "", unitPrice: "" }]);
      setContainerRows([{ containerTypeId: "", quantity: "" }]);
      setIdempotencyKey(crypto.randomUUID());
      load();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    } finally {
      setSaving(false);
    }
  }

  async function handleReceive(purchase: Purchase) {
    setError(null);
    setReceivingId(purchase.id);
    try {
      await purchasesApi.receivePurchase(purchase.id);
      load();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    } finally {
      setReceivingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Compras</h2>
        <p className="text-xs text-slate-500 mt-0.5">Registro das compras feitas junto aos fornecedores.</p>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-navy-light/60 border border-navy/10 px-3 py-2.5 text-xs text-navy">
        <Info size={15} className="shrink-0 mt-0.5" />
        <span>
          A compra é uma troca física: a filial leva cascos (úteis e/ou não úteis) até o fornecedor e volta com
          produtos cheios. Ao salvar, os cascos já saem do estoque da filial; ao "Receber", os produtos entram.
        </span>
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
            <label className="label">Filial (leva cascos e recebe os produtos)</label>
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
          <label className="label mb-0">Produtos cheios comprados</label>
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

        <div className="space-y-2 mt-6 pt-5 border-t border-slate-100">
          <label className="label mb-0">Cascos entregues ao fornecedor (úteis e/ou não úteis)</label>
          {containerRows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <select
                className="input flex-1 min-w-[180px]"
                value={r.containerTypeId}
                onChange={(e) => updateContainerRow(i, { containerTypeId: e.target.value })}
              >
                <option value="">Tipo de casco…</option>
                {containerTypes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                    {c.classification === "nao_util" ? " (não útil)" : ""}
                  </option>
                ))}
              </select>
              <input
                className="input w-24"
                type="number"
                placeholder="Qtd."
                value={r.quantity}
                onChange={(e) => updateContainerRow(i, { quantity: e.target.value })}
              />
              <button type="button" className="btn-ghost px-2.5" onClick={() => removeContainerRow(i)}>
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          <button type="button" className="btn-ghost" onClick={addContainerRow}>
            <Plus size={14} /> Adicionar casco
          </button>
          <p className="text-[11.5px] text-slate-400">Opcional — deixe em branco se a compra não envolveu troca de cascos.</p>
        </div>

        {error && <p className="text-xs text-red-600 mt-4">{error}</p>}

        <button className="btn-primary mt-4" disabled={saving || !supplierId || !baseId} onClick={handleCreatePurchase}>
          {saving ? "Salvando…" : "Salvar compra"}
        </button>
      </Card>

      <Card>
        <CardHeader title="Histórico de compras" />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[720px] sm:min-w-0">
            <thead>
              <tr>
                <th>Data</th>
                <th>Fornecedor</th>
                <th>NF</th>
                <th>Total</th>
                <th>Cascos entregues</th>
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
                  <td className="text-slate-500 text-[12px]">{containerSummary[c.id] ?? "—"}</td>
                  <td>
                    <Badge tone={statusTone[c.status]}>{c.status}</Badge>
                  </td>
                  <td>
                    {c.status === "confirmada" && (
                      <button className="btn-secondary" disabled={receivingId === c.id} onClick={() => handleReceive(c)}>
                        <PackageCheck size={14} /> {receivingId === c.id ? "Recebendo…" : "Receber"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {purchases.length === 0 && (
                <tr>
                  <td colSpan={7} className="text-center text-slate-400 py-6">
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
