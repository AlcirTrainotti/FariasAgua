import { useEffect, useState, useCallback } from "react";
import { Plus, Info } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { supabase } from "@/lib/supabase";
import { roleLabels, roleTone } from "@/lib/roles";
import type { Employee, UserRole, Base } from "@/types/database";

const roles: UserRole[] = [
  "administrador",
  "gestor_operacional",
  "atendente_vendedor",
  "estoquista",
  "entregador",
  "financeiro",
  "auditor",
];

export default function Usuarios() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [bases, setBases] = useState<Base[]>([]);
  const [form, setForm] = useState({ name: "", cpf: "", phone: "", role: "entregador" as UserRole, baseId: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [{ data: e }, { data: b }] = await Promise.all([
      supabase.from("employees").select("*").eq("active", true).order("name"),
      supabase.from("bases").select("*").eq("active", true).order("name"),
    ]);
    setEmployees((e as Employee[]) ?? []);
    setBases((b as Base[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAdd() {
    if (!form.name || !form.cpf) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from("employees").insert({
      name: form.name,
      cpf: form.cpf.replace(/\D/g, ""),
      phone: form.phone || null,
      role: form.role,
      base_id: form.baseId || null,
    });
    if (insertError) {
      setError(insertError.message);
    } else {
      setForm({ name: "", cpf: "", phone: "", role: "entregador", baseId: "" });
      load();
    }
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Usuários</h2>
        <p className="text-xs text-slate-500 mt-0.5">Cada colaborador acessa com login individual (CPF) e perfil de permissão.</p>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-navy-light/60 border border-navy/10 px-3 py-2.5 text-xs text-navy">
        <Info size={15} className="shrink-0 mt-0.5" />
        <span>
          Cadastrar aqui cria o funcionário e define seu perfil de acesso. A liberação do login (criação da conta de
          autenticação vinculada ao CPF) ainda é feita manualmente no painel do Supabase — ver README do projeto.
        </span>
      </div>

      <Card>
        <CardHeader title="Novo usuário" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div>
            <label className="label">Nome</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label">CPF</label>
            <input className="input" value={form.cpf} onChange={(e) => setForm({ ...form, cpf: e.target.value })} />
          </div>
          <div>
            <label className="label">Telefone</label>
            <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          </div>
          <div>
            <label className="label">Perfil</label>
            <select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}>
              {roles.map((r) => (
                <option key={r} value={r}>
                  {roleLabels[r]}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Base</label>
            <select className="input" value={form.baseId} onChange={(e) => setForm({ ...form, baseId: e.target.value })}>
              <option value="">—</option>
              {bases.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary mt-4" disabled={saving || !form.name || !form.cpf} onClick={handleAdd}>
          <Plus size={15} /> {saving ? "Salvando…" : "Adicionar"}
        </button>
      </Card>

      <Card>
        <CardHeader title="Todos os usuários" />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[560px] sm:min-w-0">
            <thead>
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>Perfil</th>
                <th>Base</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((u) => (
                <tr key={u.id}>
                  <td className="font-medium">{u.name}</td>
                  <td className="text-slate-500">{u.cpf}</td>
                  <td>
                    <Badge tone={roleTone[u.role]}>{roleLabels[u.role]}</Badge>
                  </td>
                  <td className="text-slate-500">{bases.find((b) => b.id === u.base_id)?.name ?? "—"}</td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center text-slate-400 py-6">
                    Nenhum usuário cadastrado ainda.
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
