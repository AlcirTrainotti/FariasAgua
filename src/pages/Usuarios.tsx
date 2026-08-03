import { useEffect, useState, useCallback } from "react";
import { Plus, Info, Pencil, X, KeyRound } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import StatusFilter from "@/components/ui/StatusFilter";
import { supabase } from "@/lib/supabase";
import { createUserWithLogin } from "@/lib/users";
import { roleLabels, roleTone } from "@/lib/roles";
import type { StatusFilter as StatusFilterValue } from "@/lib/stock";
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

function randomPassword() {
  return Math.random().toString(36).slice(-6) + Math.random().toString(36).slice(-4).toUpperCase() + "!1";
}

export default function Usuarios() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [bases, setBases] = useState<Base[]>([]);
  const [form, setForm] = useState({
    name: "",
    cpf: "",
    phone: "",
    role: "entregador" as UserRole,
    baseId: "",
    password: randomPassword(),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [editing, setEditing] = useState<Employee | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("ativos");

  const load = useCallback(async (status: StatusFilterValue) => {
    let empQuery = supabase.from("employees").select("*").order("name");
    if (status !== "todos") empQuery = empQuery.eq("active", status === "ativos");

    const [{ data: e }, { data: b }] = await Promise.all([
      empQuery,
      supabase.from("bases").select("*").eq("active", true).order("name"),
    ]);
    setEmployees((e as Employee[]) ?? []);
    setBases((b as Base[]) ?? []);
  }, []);

  useEffect(() => {
    load(statusFilter);
  }, [load, statusFilter]);

  async function handleAdd() {
    if (!form.name || !form.cpf || !form.password) return;
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      await createUserWithLogin({
        name: form.name,
        cpf: form.cpf,
        phone: form.phone || undefined,
        role: form.role,
        base_id: form.baseId || null,
        password: form.password,
      });
      setSuccess(
        `Usuário criado. Login: CPF ${form.cpf} · Senha temporária: ${form.password} — repasse com segurança e peça pra trocar no primeiro acesso.`
      );
      setForm({ name: "", cpf: "", phone: "", role: "entregador", baseId: "", password: randomPassword() });
      load(statusFilter);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Usuários</h2>
        <p className="text-xs text-slate-500 mt-0.5">Cada colaborador acessa com login individual (CPF) e perfil de permissão.</p>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-navy-light/60 border border-navy/10 px-3 py-2.5 text-xs text-navy">
        <Info size={15} className="shrink-0 mt-0.5" />
        <span>Cadastrar aqui já cria o funcionário e o login de acesso automaticamente — nenhum passo manual no Supabase.</span>
      </div>

      <Card>
        <CardHeader title="Novo usuário" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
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
          <div>
            <label className="label">Senha temporária</label>
            <div className="flex gap-1.5">
              <input className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              <button
                type="button"
                className="btn-ghost px-2.5"
                title="Gerar nova senha"
                onClick={() => setForm({ ...form, password: randomPassword() })}
              >
                <KeyRound size={15} />
              </button>
            </div>
          </div>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        {success && <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2 mt-3">{success}</p>}
        <button className="btn-primary mt-4" disabled={saving || !form.name || !form.cpf} onClick={handleAdd}>
          <Plus size={15} /> {saving ? "Criando…" : "Criar usuário"}
        </button>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3 mb-1">
          <CardHeader title="Todos os usuários" />
          <StatusFilter value={statusFilter} onChange={setStatusFilter} />
        </div>
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[560px] sm:min-w-0">
            <thead>
              <tr>
                <th>Nome</th>
                <th>CPF</th>
                <th>Perfil</th>
                <th>Base</th>
                <th>Status</th>
                <th></th>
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
                  <td>
                    <Badge tone={u.active ? "success" : "neutral"}>{u.active ? "Ativo" : "Inativo"}</Badge>
                  </td>
                  <td>
                    <button className="btn-ghost px-2.5" onClick={() => setEditing(u)} aria-label="Editar">
                      <Pencil size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400 py-6">
                    Nenhum usuário encontrado para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <EditEmployeeModal
          employee={editing}
          bases={bases}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            load(statusFilter);
          }}
        />
      )}
    </div>
  );
}

function EditEmployeeModal({
  employee,
  bases,
  onClose,
  onSaved,
}: {
  employee: Employee;
  bases: Base[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(employee.name);
  const [phone, setPhone] = useState(employee.phone ?? "");
  const [role, setRole] = useState<UserRole>(employee.role);
  const [baseId, setBaseId] = useState(employee.base_id ?? "");
  const [active, setActive] = useState(employee.active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setSaving(true);
    setError(null);

    const { error: empError } = await supabase
      .from("employees")
      .update({ name, phone: phone || null, role, base_id: baseId || null, active })
      .eq("id", employee.id);

    if (empError) {
      setError(empError.message);
      setSaving(false);
      return;
    }

    // Mantém o perfil de login (usado pelas políticas de RLS) em sincronia, se existir.
    await supabase
      .from("user_profiles")
      .update({ role, base_id: baseId || null, active })
      .eq("employee_id", employee.id);

    setSaving(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Editar usuário</h3>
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
            <label className="label">Telefone</label>
            <input className="input" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Perfil</label>
              <select className="input" value={role} onChange={(e) => setRole(e.target.value as UserRole)}>
                {roles.map((r) => (
                  <option key={r} value={r}>
                    {roleLabels[r]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Base</label>
              <select className="input" value={baseId} onChange={(e) => setBaseId(e.target.value)}>
                <option value="">—</option>
                {bases.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Usuário ativo
          </label>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary w-full mt-6" disabled={saving || !name} onClick={handleSubmit}>
          {saving ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}
