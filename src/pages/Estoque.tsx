import { useState } from "react";
import { Layers, PackageCheck, PackageX, ArrowRightLeft, AlertTriangle, Plus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { estoqueMovimentos } from "@/data/mock";

const tabs = ["Entradas", "Saídas", "Transferências (Base ↔ Carro)"];

const statusTone: Record<string, "success" | "danger" | "warning"> = {
  Confirmado: "success",
  Carregado: "success",
  Descarregado: "success",
  "Não devolvido": "danger",
};

const tipoTone: Record<string, "success" | "danger" | "info" | "warning"> = {
  Entrada: "success",
  Transferência: "info",
  Pendência: "warning",
};

export default function Estoque() {
  const [tab, setTab] = useState(0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Gestão de estoque</h2>
        <p className="text-xs text-slate-500 mt-0.5">Controle de entradas, saídas e transferências entre base e carros.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard icon={PackageCheck} label="Base Joinville — cheios" value="1.240" />
        <SummaryCard icon={PackageX} label="Base Joinville — vazios (cascos)" value="318" />
        <SummaryCard icon={ArrowRightLeft} label="Em trânsito (5 carros)" value="212" />
        <SummaryCard icon={AlertTriangle} label="Cascos não devolvidos" value="14" alert />
      </div>

      <Card>
        <div className="flex items-center gap-1 border-b border-slate-100 mb-4 overflow-x-auto whitespace-nowrap">
          {tabs.map((t, i) => (
            <button
              key={t}
              onClick={() => setTab(i)}
              className={`px-4 py-2.5 text-[13px] font-semibold border-b-2 -mb-px transition-colors shrink-0 ${
                tab === i ? "border-brand-yellow text-navy-dark" : "border-transparent text-slate-400 hover:text-slate-600"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
          <span className="text-xs text-slate-500 flex items-center gap-1.5">
            <Layers size={13} /> Filial: Base Joinville
          </span>
          <button className="btn-secondary self-start sm:self-auto">
            <Plus size={15} /> Novo lançamento
          </button>
        </div>

        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[680px] sm:min-w-0">
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Produto</th>
                <th>Qtd.</th>
                <th>Origem</th>
                <th>Destino</th>
                <th>Responsável</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {estoqueMovimentos.map((m, i) => (
                <tr key={i}>
                  <td className="text-slate-500">{m.data}</td>
                  <td>
                    <Badge tone={tipoTone[m.tipo] ?? "neutral"}>{m.tipo}</Badge>
                  </td>
                  <td className="font-medium">{m.produto}</td>
                  <td>{m.qtd}</td>
                  <td className="text-slate-500">{m.origem}</td>
                  <td className="text-slate-500">{m.destino}</td>
                  <td>{m.resp}</td>
                  <td>
                    <Badge tone={statusTone[m.status] ?? "neutral"}>{m.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function SummaryCard({
  icon: Icon,
  label,
  value,
  alert,
}: {
  icon: typeof PackageCheck;
  label: string;
  value: string;
  alert?: boolean;
}) {
  return (
    <div className={`card p-5 ${alert ? "border-amber-200 bg-amber-50/40" : ""}`}>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg mb-3 ${alert ? "bg-amber-100 text-amber-700" : "bg-navy-light text-navy"}`}>
        <Icon size={16} strokeWidth={2.2} />
      </span>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`font-display text-xl font-bold mt-1 ${alert ? "text-amber-700" : "text-navy-dark"}`}>{value}</div>
    </div>
  );
}
