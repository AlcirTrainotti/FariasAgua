import { DollarSign, Truck, Package, AlertTriangle, MapPin } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import KpiCard from "@/components/ui/KpiCard";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { kpis, vendas7dias, vendasPorRegiao, movimentoEstoque } from "@/data/mock";

const tipoTone: Record<string, "success" | "danger" | "info"> = {
  Entrada: "success",
  "Saída (venda)": "danger",
  Transferência: "info",
};

export default function Dashboard() {
  const maxRegiao = Math.max(...vendasPorRegiao.map((r) => r.valor));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard label="Faturamento hoje" value={kpis.faturamentoHoje} icon={DollarSign} delta={kpis.faturamentoDelta} trend="up" />
        <KpiCard label="Entregas hoje" value={String(kpis.entregasHoje)} icon={Truck} delta={kpis.entregasSub} trend="up" />
        <KpiCard label="Estoque em galões (base)" value={kpis.estoqueBase} icon={Package} delta={kpis.estoqueDelta} trend="down" />
        <KpiCard
          label="Cascos pendentes > 24h"
          value={String(kpis.cascosPendentes)}
          icon={AlertTriangle}
          delta="Verificar entregador"
          tone="alert"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Vendas e faturamento" subtitle="Últimos 7 dias" />
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={vendas7dias} barSize={26}>
              <CartesianGrid vertical={false} stroke="#F1F4F8" />
              <XAxis dataKey="dia" tick={{ fontSize: 12, fill: "#8A93A3" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: "#8A93A3" }} axisLine={false} tickLine={false} width={36} />
              <Tooltip
                cursor={{ fill: "#F6F8FA" }}
                contentStyle={{ borderRadius: 10, border: "1px solid #E7EBF0", fontSize: 12.5 }}
                formatter={(v: number) => [`R$ ${v.toLocaleString("pt-BR")}`, "Faturamento"]}
              />
              <Bar dataKey="valor" fill="#0D3B66" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <CardHeader title="Vendas por região" subtitle="Unidades vendidas no mês" />
          <div className="space-y-3.5 mt-1">
            {vendasPorRegiao.map((r) => (
              <div key={r.regiao}>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="font-medium text-slate-600 flex items-center gap-1.5">
                    <MapPin size={12} className="text-navy/60" />
                    {r.regiao}
                  </span>
                  <span className="font-semibold text-navy-dark">{r.valor}</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-navy"
                    style={{ width: `${(r.valor / maxRegiao) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Fluxo de movimento do estoque" subtitle="Base ⇄ Carros — hoje" />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[560px] sm:min-w-0">
            <thead>
              <tr>
                <th>Hora</th>
                <th>Tipo</th>
                <th>Produto</th>
                <th>Qtd.</th>
                <th>Trajeto</th>
                <th>Responsável</th>
              </tr>
            </thead>
            <tbody>
              {movimentoEstoque.map((m, i) => (
                <tr key={i}>
                  <td className="text-slate-500">{m.hora}</td>
                  <td>
                    <Badge tone={tipoTone[m.tipo] ?? "neutral"}>{m.tipo}</Badge>
                  </td>
                  <td className="font-medium">{m.produto}</td>
                  <td>{m.qtd}</td>
                  <td className="text-slate-500">{m.trajeto}</td>
                  <td>{m.resp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
