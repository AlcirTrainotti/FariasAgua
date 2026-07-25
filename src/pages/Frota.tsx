import { Plus, Truck } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { filiais, carrosBase } from "@/data/mock";

export default function Frota() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Filiais & Frota</h2>
        <p className="text-xs text-slate-500 mt-0.5">Estoque por filial e status dos carros para gestão de carga/descarga.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {filiais.map((f) => (
          <Card key={f.nome}>
            <h3 className="text-[14px] font-semibold text-navy-dark mb-3">{f.nome}</h3>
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
                <span className="text-slate-500">Carros vinculados</span>
                <span className="font-semibold">{f.carros}</span>
              </div>
            </dl>
          </Card>
        ))}
        <Card className="flex flex-col items-center justify-center text-center gap-2.5 border-dashed border-2">
          <span className="text-[13px] font-semibold text-navy-dark">Nova filial</span>
          <p className="text-[11.5px] text-slate-500">Cadastre novas unidades conforme a operação expandir.</p>
          <button className="btn-secondary">
            <Plus size={14} /> Adicionar filial
          </button>
        </Card>
      </div>

      <Card>
        <CardHeader title="Carros — Base Joinville" />
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {carrosBase.map((c) => (
            <div key={c.nome} className="card p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className={`h-2 w-2 rounded-full ${c.status === "rota" ? "bg-brand-yellow" : "bg-brand-green"}`} />
                <Truck size={15} className="text-navy/60" />
              </div>
              <div className="text-[13px] font-semibold text-ink">{c.nome}</div>
              <div className="text-[11.5px] text-slate-500 mt-0.5">
                {c.motorista} · {c.status === "rota" ? "Em rota" : "Na base"}
              </div>
              <div className="text-[11.5px] text-slate-500">Em trânsito: {c.transito} un.</div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
