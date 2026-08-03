import { useEffect, useState, useCallback } from "react";
import { Truck, RefreshCw, Plus, X } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { supabase } from "@/lib/supabase";
import { fetchBaseStockSummaries, fetchVehicleStockSummaries, type BaseStockSummary, type VehicleStockSummary } from "@/lib/stock";
import type { Base } from "@/types/database";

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

  const load = useCallback(async () => {
    setLoading(true);
    const [b, v, { data: rawBases }] = await Promise.all([
      fetchBaseStockSummaries(),
      fetchVehicleStockSummaries(),
      supabase.from("bases").select("*").eq("active", true).order("name"),
    ]);
    setBases(b);
    setVehicles(v);
    setAllBases((rawBases as Base[]) ?? []);
    setLoading(false);
  }, []);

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

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {bases.map((f) => (
          <Card key={f.base.id}>
            <h3 className="text-[14px] font-semibold text-navy-dark mb-3">{f.base.name}</h3>
            <dl className="text-[12.5px] divide-y divide-slate-50">
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Cheios</span>
                <span className="font-semibold">{f.cheios}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Vazios (cascos)</span>
                <span className="font-semibold">{f.vazios}</span>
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
            Nenhuma base cadastrada ainda — clique em "Nova filial" para começar.
          </Card>
        )}
      </div>

      <Card>
        <CardHeader title="Veículos" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {vehicles.map((v) => (
            <div key={v.vehicle.id} className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    v.journeyStatus ? "bg-brand-yellow" : v.vehicle.status === "disponivel" ? "bg-brand-green" : "bg-slate-300"
                  }`}
                />
                <Truck size={15} className="text-navy/60" />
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
            <p className="text-sm text-slate-400 sm:col-span-2 xl:col-span-3">Nenhum veículo cadastrado ainda.</p>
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
          bases={allBases}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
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
