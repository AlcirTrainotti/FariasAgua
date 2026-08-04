import { useEffect, useState, useCallback } from "react";
import { Plus, X, Pencil, UserX } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { supabase } from "@/lib/supabase";
import type { Customer, Supplier } from "@/types/database";

type Partner = Customer | Supplier;

export default function Parceiros() {
  const [tab, setTab] = useState<"fornecedores" | "clientes">("fornecedores");
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState({ name: "", document: "", phone: "", address: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Partner | null>(null);
  const [deactivating, setDeactivating] = useState<Partner | null>(null);

  const load = useCallback(async () => {
    const [{ data: s }, { data: c }] = await Promise.all([
      supabase.from("suppliers").select("*").eq("active", true).order("name"),
      supabase.from("customers").select("*").eq("active", true).order("name"),
    ]);
    setSuppliers((s as Supplier[]) ?? []);
    setCustomers((c as Customer[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const table = tab === "fornecedores" ? "suppliers" : "customers";
  const list = tab === "fornecedores" ? suppliers : customers;

  async function handleAdd() {
    if (!form.name) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from(table).insert({
      name: form.name,
      document: form.document || null,
      phone: form.phone || null,
      address: form.address || null,
    });
    if (insertError) {
      setError(insertError.message);
    } else {
      setForm({ name: "", document: "", phone: "", address: "" });
      load();
    }
    setSaving(false);
  }

  async function handleDeactivate(partner: Partner) {
    setError(null);
    const { error: updateError } = await supabase.from(table).update({ active: false }).eq("id", partner.id);
    if (updateError) {
      setError(updateError.message);
    } else {
      setDeactivating(null);
      load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Parceiros de negócio</h2>
        <p className="text-xs text-slate-500 mt-0.5">Fornecedores com controle completo. Clientes com cadastro simples.</p>
      </div>

      <div className="flex items-center gap-1 border-b border-slate-100">
        {(["fornecedores", "clientes"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-[13px] font-semibold border-b-2 -mb-px capitalize transition-colors ${
              tab === t ? "border-brand-yellow text-navy-dark" : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <Card>
        <CardHeader title={tab === "fornecedores" ? "Novo fornecedor" : "Novo cliente"} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="label">Nome</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">Documento (CNPJ/CPF)</label>
            <input className="input" value={form.document} onChange={(e) => setForm({ ...form, document: e.target.value })} />
          </div>
          <div>
            <label className="label">Telefone</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div className="sm:col-span-3">
            <label className="label">Endereço</label>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary mt-4" disabled={saving || !form.name} onClick={handleAdd}>
          <Plus size={15} /> {saving ? "Salvando…" : "Adicionar"}
        </button>
      </Card>

      <Card>
        <CardHeader title={tab === "fornecedores" ? "Fornecedores cadastrados" : "Clientes cadastrados"} />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[560px] sm:min-w-0">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Documento</th>
                <th>Telefone</th>
                <th>Endereço</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td className="text-slate-500">{p.document ?? "—"}</td>
                  <td className="text-slate-500">{p.phone ?? "—"}</td>
                  <td className="text-slate-500">{p.address ?? "—"}</td>
                  <td>
                    <div className="flex gap-1.5 justify-end">
                      <button className="btn-ghost px-2.5" onClick={() => setEditing(p)} aria-label="Editar">
                        <Pencil size={14} />
                      </button>
                      <button className="btn-ghost px-2.5 text-red-600" onClick={() => setDeactivating(p)} aria-label="Desativar">
                        <UserX size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={5} className="text-center text-slate-400 py-6">
                    Nenhum registro ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <EditPartnerModal
          partner={editing}
          table={table}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load();
          }}
        />
      )}

      {deactivating && (
        <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={() => setDeactivating(null)}>
          <div className="bg-white rounded-2xl max-w-sm w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h3 className="font-display font-semibold text-navy-dark text-[15px] mb-2">Desativar {deactivating.name}?</h3>
            <p className="text-xs text-slate-500 mb-5">
              O cadastro não é apagado (histórico é preservado) — só deixa de aparecer nas listas e seleções.
            </p>
            <div className="flex gap-2.5">
              <button className="btn-primary bg-red-600 hover:bg-red-700" onClick={() => handleDeactivate(deactivating)}>
                Desativar
              </button>
              <button className="btn-ghost" onClick={() => setDeactivating(null)}>
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EditPartnerModal({
  partner,
  table,
  onClose,
  onSaved,
}: {
  partner: Partner;
  table: "suppliers" | "customers";
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(partner.name);
  const [document, setDocument] = useState(partner.document ?? "");
  const [phone, setPhone] = useState(partner.phone ?? "");
  const [address, setAddress] = useState(partner.address ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase
      .from(table)
      .update({ name, document: document || null, phone: phone || null, address: address || null })
      .eq("id", partner.id);
    if (updateError) {
      setError(updateError.message);
      setSaving(false);
      return;
    }
    setSaving(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Editar {table === "suppliers" ? "fornecedor" : "cliente"}</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Nome</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Documento (CNPJ/CPF)</label>
            <input className="input" value={document} onChange={(e) => setDocument(e.target.value)} />
          </div>
          <div>
            <label className="label">Telefone</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div>
            <label className="label">Endereço</label>
            <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary w-full mt-6" disabled={saving || !name} onClick={handleSubmit}>
          {saving ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}
