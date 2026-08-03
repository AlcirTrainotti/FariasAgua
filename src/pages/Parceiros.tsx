import { useEffect, useState, useCallback } from "react";
import { Plus } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { supabase } from "@/lib/supabase";
import type { Customer, Supplier } from "@/types/database";

export default function Parceiros() {
  const [tab, setTab] = useState<"fornecedores" | "clientes">("fornecedores");
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [form, setForm] = useState({ name: "", document: "", phone: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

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

  async function handleAdd() {
    if (!form.name) return;
    setSaving(true);
    setError(null);
    const table = tab === "fornecedores" ? "suppliers" : "customers";
    const { error: insertError } = await supabase.from(table).insert({
      name: form.name,
      document: form.document || null,
      phone: form.phone || null,
    });
    if (insertError) {
      setError(insertError.message);
    } else {
      setForm({ name: "", document: "", phone: "" });
      load();
    }
    setSaving(false);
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
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary mt-4" disabled={saving || !form.name} onClick={handleAdd}>
          <Plus size={15} /> {saving ? "Salvando…" : "Adicionar"}
        </button>
      </Card>

      <Card>
        <CardHeader title={tab === "fornecedores" ? "Fornecedores cadastrados" : "Clientes cadastrados"} />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[480px] sm:min-w-0">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Documento</th>
                <th>Telefone</th>
              </tr>
            </thead>
            <tbody>
              {(tab === "fornecedores" ? suppliers : customers).map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">{p.name}</td>
                  <td className="text-slate-500">{p.document ?? "—"}</td>
                  <td className="text-slate-500">{p.phone ?? "—"}</td>
                </tr>
              ))}
              {(tab === "fornecedores" ? suppliers : customers).length === 0 && (
                <tr>
                  <td colSpan={3} className="text-center text-slate-400 py-6">
                    Nenhum registro ainda.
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
