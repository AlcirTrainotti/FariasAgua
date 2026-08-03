import { useEffect, useState, useCallback } from "react";
import { Truck, RefreshCw } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { fetchBaseStockSummaries, fetchVehicleStockSummaries, type BaseStockSummary, type VehicleStockSummary } from "@/lib/stock";

export default function Frota() {
  const [bases, setBases] = useState<BaseStockSummary[]>([]);
  const [vehicles, setVehicles] = useState<VehicleStockSummary[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [b, v] = await Promise.all([fetchBaseStockSummaries(), fetchVehicleStockSummaries()]);
    setBases(b);
    setVehicles(v);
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
        <button className="btn-secondary" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Atualizar
        </button>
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
            Nenhuma base cadastrada ainda.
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
    </div>
  );
}
