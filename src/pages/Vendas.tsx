import { DollarSign, Receipt, TrendingUp, AlertCircle, MapPin } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { vendasRecentes } from "@/data/mock";

export default function Vendas() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Vendas</h2>
        <p className="text-xs text-slate-500 mt-0.5">Registro de todas as saídas de estoque feitas pelos entregadores (via app).</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MiniKpi icon={DollarSign} label="Vendido hoje" value="R$ 4.280" />
        <MiniKpi icon={Receipt} label="Ticket médio" value="R$ 49,80" />
        <MiniKpi icon={TrendingUp} label="Valor esperado (tabela)" value="R$ 4.310" />
        <MiniKpi icon={AlertCircle} label="Divergência a investigar" value="R$ 30,00" alert />
      </div>

      <Card>
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[760px] sm:min-w-0">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Entregador</th>
                <th>Carro</th>
                <th>Cliente</th>
                <th>Produto / Qtd.</th>
                <th>Valor tabela</th>
                <th>Valor recebido</th>
                <th>Local</th>
              </tr>
            </thead>
            <tbody>
              {vendasRecentes.map((v, i) => (
                <tr key={i} className={v.divergente ? "bg-rose-50/50" : ""}>
                  <td className="text-slate-500">{v.hora}</td>
                  <td className="font-medium">{v.entregador}</td>
                  <td>{v.carro}</td>
                  <td>{v.cliente}</td>
                  <td>{v.item}</td>
                  <td>{v.tabela}</td>
                  <td className={v.divergente ? "font-semibold text-rose-600" : ""}>
                    {v.recebido}
                    {v.divergente && <AlertCircle size={13} className="inline ml-1 -mt-0.5" />}
                  </td>
                  <td className="text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin size={12} /> {v.local}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-[11.5px] text-slate-400 mt-4">
          Vendas com valor recebido abaixo da tabela padrão ficam sinalizadas automaticamente para conferência do
          gestor — ponto central de controle contra desvio de valores.
        </p>
      </Card>
    </div>
  );
}

function MiniKpi({ icon: Icon, label, value, alert }: { icon: typeof DollarSign; label: string; value: string; alert?: boolean }) {
  return (
    <div className={`card p-5 ${alert ? "border-rose-200 bg-rose-50/40" : ""}`}>
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg mb-3 ${alert ? "bg-rose-100 text-rose-600" : "bg-navy-light text-navy"}`}>
        <Icon size={16} strokeWidth={2.2} />
      </span>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`font-display text-xl font-bold mt-1 ${alert ? "text-rose-600" : "text-navy-dark"}`}>{value}</div>
    </div>
  );
}
