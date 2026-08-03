import { useEffect, useState, useCallback } from "react";
import { PackageCheck, PackageX, ArrowRightLeft, RefreshCw } from "lucide-react";
import { Card } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import {
  fetchBaseStockSummaries,
  fetchRecentMovements,
  type BaseStockSummary,
  type MovementRow,
} from "@/lib/stock";

const tipoTone: Record<MovementRow["movement_type"], "success" | "danger" | "info" | "warning" | "neutral"> = {
  entrada: "success",
  saida: "warning",
  transferencia: "info",
  ajuste: "neutral",
  estorno: "danger",
};

const tipoLabel: Record<MovementRow["movement_type"], string> = {
  entrada: "Entrada",
  saida: "Saída",
  transferencia: "Transferência",
  ajuste: "Ajuste",
  estorno: "Estorno",
};

export default function Estoque() {
  const [bases, setBases] = useState<BaseStockSummary[]>([]);
  const [movements, setMovements] = useState<MovementRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [b, m] = await Promise.all([fetchBaseStockSummaries(), fetchRecentMovements(40)]);
    setBases(b);
    setMovements(m);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalCheios = bases.reduce((s, b) => s + b.cheios, 0);
  const totalVazios = bases.reduce((s, b) => s + b.vazios, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-display font-semibold text-navy-dark">Gestão de estoque</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Saldos derivados das movimentações confirmadas — nunca editados diretamente (RN-007).
          </p>
        </div>
        <button className="btn-secondary" onClick={load} disabled={loading}>
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Atualizar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <SummaryCard icon={PackageCheck} label="Produtos cheios (todas as bases)" value={totalCheios} />
        <SummaryCard icon={PackageX} label="Cascos vazios (todas as bases)" value={totalVazios} />
        <SummaryCard icon={ArrowRightLeft} label="Bases ativas" value={bases.length} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {bases.map((b) => (
          <Card key={b.base.id}>
            <h3 className="text-[14px] font-semibold text-navy-dark mb-3">{b.base.name}</h3>
            <dl className="text-[12.5px] divide-y divide-slate-50">
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Cheios</span>
                <span className="font-semibold">{b.cheios}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Vazios (cascos)</span>
                <span className="font-semibold">{b.vazios}</span>
              </div>
              <div className="flex justify-between py-1.5">
                <span className="text-slate-500">Veículos vinculados</span>
                <span className="font-semibold">{b.vehicleCount}</span>
              </div>
            </dl>
          </Card>
        ))}
      </div>

      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-[14px] font-semibold text-navy-dark">Movimentações recentes</h3>
        </div>
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[680px] sm:min-w-0">
            <thead>
              <tr>
                <th>Data</th>
                <th>Tipo</th>
                <th>Item</th>
                <th>Qtd.</th>
                <th>Origem</th>
                <th>Destino</th>
              </tr>
            </thead>
            <tbody>
              {movements.length === 0 && !loading && (
                <tr>
                  <td colSpan={6} className="text-center text-slate-400 py-6">
                    Nenhuma movimentação registrada ainda.
                  </td>
                </tr>
              )}
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="text-slate-500">{new Date(m.created_at).toLocaleString("pt-BR")}</td>
                  <td>
                    <Badge tone={tipoTone[m.movement_type]}>{tipoLabel[m.movement_type]}</Badge>
                  </td>
                  <td className="font-medium">{m.productName ?? m.containerName ?? "—"}</td>
                  <td>{m.quantity}</td>
                  <td className="text-slate-500">{m.originName ?? "—"}</td>
                  <td className="text-slate-500">{m.destinationName ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value }: { icon: typeof PackageCheck; label: string; value: number }) {
  return (
    <div className="card p-5">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg mb-3 bg-navy-light text-navy">
        <Icon size={16} strokeWidth={2.2} />
      </span>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className="font-display text-xl font-bold mt-1 text-navy-dark">{value}</div>
    </div>
  );
}
