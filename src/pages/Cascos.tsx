import { useEffect, useState, useCallback } from "react";
import { Plus, X, Pencil, Info } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import StatusFilter from "@/components/ui/StatusFilter";
import { supabase } from "@/lib/supabase";
import type { StatusFilter as StatusFilterValue } from "@/lib/stock";
import type { ContainerType, ContainerClass } from "@/types/database";

const classLabel: Record<ContainerClass, string> = { util: "Útil", nao_util: "Não útil" };

export default function Cascos() {
  const [items, setItems] = useState<ContainerType[]>([]);
  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("ativos");
  const [name, setName] = useState("");
  const [classification, setClassification] = useState<ContainerClass>("util");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<ContainerType | null>(null);

  const load = useCallback(async (status: StatusFilterValue) => {
    let query = supabase.from("container_types").select("*").order("name");
    if (status !== "todos") query = query.eq("active", status === "ativos");
    const { data } = await query;
    setItems((data as ContainerType[]) ?? []);
  }, []);

  useEffect(() => {
    load(statusFilter);
  }, [load, statusFilter]);

  async function handleAdd() {
    if (!name) return;
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from("container_types").insert({ name, classification });
    if (insertError) {
      setError(insertError.message);
    } else {
      setName("");
      setClassification("util");
      load(statusFilter);
    }
    setSaving(false);
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Tipos de casco</h2>
        <p className="text-xs text-slate-500 mt-0.5">Catálogo de cascos usados no controle de estoque e nas entregas.</p>
      </div>

      <div className="flex items-start gap-2 rounded-lg bg-navy-light/60 border border-navy/10 px-3 py-2.5 text-xs text-navy">
        <Info size={15} className="shrink-0 mt-0.5" />
        <span>
          RN-018: cascos Imperatriz e Life são classificados como <strong>não úteis</strong> — acompanhe o volume acumulado
          deles na tela de Estoque.
        </span>
      </div>

      <Card>
        <CardHeader title="Novo tipo de casco" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <label className="label">Nome</label>
            <input className="input" placeholder="Ex.: Retornável 20L" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Classificação</label>
            <select className="input" value={classification} onChange={(e) => setClassification(e.target.value as ContainerClass)}>
              <option value="util">Útil</option>
              <option value="nao_util">Não útil</option>
            </select>
          </div>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary mt-4" disabled={saving || !name} onClick={handleAdd}>
          <Plus size={15} /> {saving ? "Salvando…" : "Adicionar"}
        </button>
      </Card>

      <Card>
        <div className="flex items-center justify-between gap-3 mb-1">
          <CardHeader title="Tipos cadastrados" />
          <StatusFilter value={statusFilter} onChange={setStatusFilter} />
        </div>
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[480px] sm:min-w-0">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Classificação</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((c) => (
                <tr key={c.id}>
                  <td className="font-medium">{c.name}</td>
                  <td>
                    <Badge tone={c.classification === "nao_util" ? "warning" : "info"}>{classLabel[c.classification]}</Badge>
                  </td>
                  <td>
                    <Badge tone={c.active ? "success" : "neutral"}>{c.active ? "Ativo" : "Inativo"}</Badge>
                  </td>
                  <td>
                    <button className="btn-ghost px-2.5" onClick={() => setEditing(c)} aria-label="Editar">
                      <Pencil size={14} />
                    </button>
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr>
                  <td colSpan={4} className="text-center text-slate-400 py-6">
                    Nenhum tipo de casco encontrado para este filtro.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {editing && (
        <EditContainerTypeModal
          containerType={editing}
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

function EditContainerTypeModal({
  containerType,
  onClose,
  onSaved,
}: {
  containerType: ContainerType;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [name, setName] = useState(containerType.name);
  const [classification, setClassification] = useState<ContainerClass>(containerType.classification);
  const [active, setActive] = useState(containerType.active);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!name) return;
    setSaving(true);
    setError(null);
    const { error: updateError } = await supabase
      .from("container_types")
      .update({ name, classification, active })
      .eq("id", containerType.id);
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
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Editar tipo de casco</h3>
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
            <label className="label">Classificação</label>
            <select className="input" value={classification} onChange={(e) => setClassification(e.target.value as ContainerClass)}>
              <option value="util">Útil</option>
              <option value="nao_util">Não útil</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Tipo de casco ativo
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
