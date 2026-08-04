import { useEffect, useState, useCallback } from "react";
import { Truck, RefreshCw, Plus, X, Pencil } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import StatusFilter from "@/components/ui/StatusFilter";
import { supabase } from "@/lib/supabase";
import {
  fetchBaseStockSummaries,
  fetchVehicleStockSummaries,
  type BaseStockSummary,
  type VehicleStockSummary,
  type StatusFilter as StatusFilterValue,
} from "@/lib/stock";
import type { Base, Vehicle } from "@/types/database";

/** Garante que exista uma unidade de negócio pra pendurar a base — cria empresa +
 * unidade padrão na primeira vez, se ainda não existir nenhuma. */
async function ensureBusinessUnitId(): Promise<string> {
  const { data: existing } = await supabase.from("business_units").select("id").limit(1).maybeSingle();
  if (existing) return existing.id;

  const { data: company, error: companyError } = await supabase
    .from("companies")
    .insert({ name: "Farias Gás" })
    .select()
    .single();
  if (companyError || !company) throw companyError ?? new Error("Não foi possível criar a empresa.");

  const { data: bu, error: buError } = await supabase
    .from("business_units")
    .insert({ company_id: company.id, name: "Distribuição de Água" })
    .select()
    .single();
  if (buError || !bu) throw buError ?? new Error("Não foi possível criar a unidade de negócio.");

  return bu.id;
}

export default function Frota() {
  const [bases, setBases] = useState<BaseStockSummary[]>([]);
  const [vehicles, setVehicles] = useState<VehicleStockSummary[]>([]);
  const [allBases, setAllBases] = useState<Base[]>([]);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState<"filial" | "veiculo" | null>(null);
  const [editingBase, setEditingBase] = useState<Base | null>(null);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [baseFilter, setBaseFilter] = useState<StatusFilterValue>("ativos");
  const [vehicleFilter, setVehicleFilter] = useState<StatusFilterValue>("ativos");

  const load = useCallback(async () => {
    setLoading(true);
    const [b, v, { data: rawBases }] = await Promise.all([
      fetchBaseStockSummaries(baseFilter),
      fetchVehicleStockSummaries(vehicleFilter),
      supabase.from("bases").select("*").order("name"),
    ]);
    setBases(b);
    setVehicles(v);
    setAllBases((rawBases as Base[]) ?? []);
    setLoading(false);
  }, [baseFilter, vehicleFilter]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-display font-semibold text-navy-dark">Filiais & Frota</h2>
          <p className="text-xs text-slate-500 mt-0.5">Estoque por filial e status dos veículos para gestão de carga/descarga.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Atualizar
          </button>
          <button className="btn-secondary" onClick={() => setModal("filial")}>
            <Plus size={14} /> Nova filial
          </button>
          <button className="btn-primary" onClick={() => setModal("veiculo")}>
            <Plus size={14} /> Novo veículo
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3">
        <h3 className="text-[13px] font-semibold text-navy-dark">Filiais</h3>
        <StatusFilter value={baseFilter} onChange={setBaseFilter} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {bases.map((f) => (
          <Card key={f.base.id}>
            <div className="flex items-start justify-between gap-2 mb-3">
              <h3 className="text-[14px] font-semibold text-navy-dark">{f.base.name}</h3>
              <div className="flex items-center gap-1.5 shrink-0">
                {!f.base.active && <Badge tone="neutral">Inativa</Badge>}
                <button className="btn-ghost px-2.5" onClick={() => setEditingBase(f.base)} aria-label="Editar filial">
                  <Pencil size={14} />
                </button>
              </div>
            </div>
            <dl className="text-[12.5px] divide-y divide-slate-50">
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Cheios</span>
                <span className="font-semibold">{f.cheios}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Vazios úteis</span>
                <span className="font-semibold">{f.vaziosUteis}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Vazios não úteis</span>
                <span className="font-semibold">{f.vaziosNaoUteis}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Veículos vinculados</span>
                <span className="font-semibold">{f.vehicleCount}</span>
              </div>
            </dl>
          </Card>
        ))}
        {bases.length === 0 && !loading && (
          <Card className="sm:col-span-2 xl:col-span-3 text-center text-sm text-slate-400 py-8">
            Nenhuma filial encontrada para este filtro.
          </Card>
        )}
      </div>

      <Card>
        <div className="flex items-center justify-between gap-3 mb-1">
          <CardHeader title="Veículos" />
          <StatusFilter value={vehicleFilter} onChange={setVehicleFilter} />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {vehicles.map((v) => (
            <div key={v.vehicle.id} className="card p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      v.journeyStatus ? "bg-brand-yellow" : v.vehicle.status === "disponivel" ? "bg-brand-green" : "bg-slate-300"
                    }`}
                  />
                  <Truck size={15} className="text-navy/60" />
                </div>
                <div className="flex items-center gap-1.5">
                  {!v.vehicle.active && <Badge tone="neutral">Inativo</Badge>}
                  <button className="btn-ghost px-2.5" onClick={() => setEditingVehicle(v.vehicle)} aria-label="Editar veículo">
                    <Pencil size={14} />
                  </button>
                </div>
              </div>
              <div className="text-[13px] font-semibold text-ink">
                {v.vehicle.plate} {v.vehicle.model ? `— ${v.vehicle.model}` : ""}
              </div>
              <div className="text-[11.5px] text-slate-500 mt-0.5">
                {v.driverName ?? "Sem motorista hoje"} · {v.journeyStatus === "aberta" ? "Em rota" : v.journeyStatus === "em_retorno" ? "Em retorno" : v.vehicle.status}
              </div>
              <div className="text-[11.5px] text-slate-500">Em trânsito: {v.emTransito} un.</div>
            </div>
          ))}
          {vehicles.length === 0 && !loading && (
            <p className="text-sm text-slate-400 sm:col-span-2 xl:col-span-3">Nenhum veículo encontrado para este filtro.</p>
          )}
        </div>
      </Card>

      {modal === "filial" && (
        <NewBaseModal
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}
      {modal === "veiculo" && (
        <NewVehicleModal
          bases={allBases.filter((b) => b.active)}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            load();
          }}
        />
      )}
      {editingBase && (
        <EditBaseModal
          base={editingBase}
          onClose={() => setEditingBase(null)}
          onSaved={() => {
            setEditingBase(null);
            load();
          }}
        />
      )}
      {editingVehicle && (
        <EditVehicleModal
          vehicle={editingVehicle}
          bases={allBases}
          onClose={() => setEditingVehicle(null)}
          onSaved={() => {
            setEditingVehicle(null);
            load();
          }}
        />
      )}
    </div>
  );
}

function NewBaseModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [isMain, setIsMain] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!name) return;
    setSubmitting(true);
    setError(null);
    try {
      const businessUnitId = await ensureBusinessUnitId();
      const { error: insertError } = await supabase.from("bases").insert({
        business_unit_id: businessUnitId,
        name,
        address: address || null,
        is_main: isMain,
      });
      if (insertError) throw insertError;
      onSaved();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Nova filial</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-5">Cada filial ganha automaticamente seu estoque de base.</p>

        <div className="space-y-4">
          <div>
            <label className="label">Nome da filial</label>
            <input className="input" placeholder="Ex.: Base Joinville" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Endereço</label>
            <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isMain} onChange={(e) => setIsMain(e.target.checked)} />
            Base principal
          </label>
        </div>

        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary w-full mt-6" disabled={submitting || !name} onClick={handleSubmit}>
          {submitting ? "Salvando…" : "Salvar filial"}
        </button>
      </div>
    </div>
  );
}

function EditBaseModal({ base, onClose, onSaved }: { base: Base; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(base.name);
  const [address, setAddress] = useState(base.address ?? "");
  const [isMain, setIsMain] = useState(base.is_main);
  const [active, setActive] = useState(base.active);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!name) return;
    setSubmitting(true);
    setError(null);
    const { error: updateError } = await supabase
      .from("bases")
      .update({ name, address: address || null, is_main: isMain, active })
      .eq("id", base.id);
    if (updateError) {
      setError(updateError.message);
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Editar filial</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Nome da filial</label>
            <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="label">Endereço</label>
            <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isMain} onChange={(e) => setIsMain(e.target.checked)} />
            Base principal
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Filial ativa
          </label>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary w-full mt-6" disabled={submitting || !name} onClick={handleSubmit}>
          {submitting ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}

function NewVehicleModal({ bases, onClose, onSaved }: { bases: Base[]; onClose: () => void; onSaved: () => void }) {
  const [plate, setPlate] = useState("");
  const [model, setModel] = useState("");
  const [capacity, setCapacity] = useState("");
  const [baseId, setBaseId] = useState("");
  const [odometer, setOdometer] = useState("0");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!plate || !baseId) return;
    setSubmitting(true);
    setError(null);
    const { error: insertError } = await supabase.from("vehicles").insert({
      plate: plate.toUpperCase(),
      model: model || null,
      capacity_units: Number(capacity) || 0,
      base_id: baseId,
      odometer_km: Number(odometer) || 0,
    });
    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-1">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Novo veículo</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-5">Vincule o veículo a uma filial para poder carregá-lo depois.</p>

        {bases.length === 0 ? (
          <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2.5">
            Cadastre uma filial primeiro — todo veículo precisa estar vinculado a uma base.
          </p>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="label">Placa</label>
              <input className="input" value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="ABC-1D23" />
            </div>
            <div>
              <label className="label">Modelo</label>
              <input className="input" value={model} onChange={(e) => setModel(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="label">Capacidade (un.)</label>
                <input className="input" type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
              </div>
              <div>
                <label className="label">Km atual</label>
                <input className="input" type="number" value={odometer} onChange={(e) => setOdometer(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="label">Filial</label>
              <select className="input" value={baseId} onChange={(e) => setBaseId(e.target.value)}>
                <option value="">Selecione…</option>
                {bases.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        {bases.length > 0 && (
          <button className="btn-primary w-full mt-6" disabled={submitting || !plate || !baseId} onClick={handleSubmit}>
            {submitting ? "Salvando…" : "Salvar veículo"}
          </button>
        )}
      </div>
    </div>
  );
}

function EditVehicleModal({
  vehicle,
  bases,
  onClose,
  onSaved,
}: {
  vehicle: Vehicle;
  bases: Base[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const [plate, setPlate] = useState(vehicle.plate);
  const [model, setModel] = useState(vehicle.model ?? "");
  const [capacity, setCapacity] = useState(String(vehicle.capacity_units));
  const [baseId, setBaseId] = useState(vehicle.base_id);
  const [odometer, setOdometer] = useState(String(vehicle.odometer_km));
  const [active, setActive] = useState(vehicle.active);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    if (!plate || !baseId) return;
    setSubmitting(true);
    setError(null);
    const { error: updateError } = await supabase
      .from("vehicles")
      .update({
        plate: plate.toUpperCase(),
        model: model || null,
        capacity_units: Number(capacity) || 0,
        base_id: baseId,
        odometer_km: Number(odometer) || 0,
        active,
      })
      .eq("id", vehicle.id);
    if (updateError) {
      setError(updateError.message);
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Editar veículo</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>
        <div className="space-y-4">
          <div>
            <label className="label">Placa</label>
            <input className="input" value={plate} onChange={(e) => setPlate(e.target.value)} />
          </div>
          <div>
            <label className="label">Modelo</label>
            <input className="input" value={model} onChange={(e) => setModel(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Capacidade (un.)</label>
              <input className="input" type="number" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
            </div>
            <div>
              <label className="label">Km atual</label>
              <input className="input" type="number" value={odometer} onChange={(e) => setOdometer(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Filial</label>
            <select className="input" value={baseId} onChange={(e) => setBaseId(e.target.value)}>
              {bases.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                  {!b.active ? " (inativa)" : ""}
                </option>
              ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            Veículo ativo
          </label>
        </div>
        {error && <p className="text-xs text-red-600 mt-3">{error}</p>}
        <button className="btn-primary w-full mt-6" disabled={submitting || !plate || !baseId} onClick={handleSubmit}>
          {submitting ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}
