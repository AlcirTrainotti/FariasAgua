import { useEffect, useState, useCallback } from "react";
import { PackageCheck, PackageX, ArrowRightLeft, RefreshCw, AlertTriangle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import {
  fetchBaseStockSummaries,
  fetchRecentMovements,
  fetchNonUsefulContainerAlertThreshold,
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
  const [alertThreshold, setAlertThreshold] = useState(60);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const [b, m, threshold] = await Promise.all([
      fetchBaseStockSummaries(),
      fetchRecentMovements(40),
      fetchNonUsefulContainerAlertThreshold(),
    ]);
    setBases(b);
    setMovements(m);
    setAlertThreshold(threshold);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const totalCheios = bases.reduce((s, b) => s + b.cheios, 0);
  const totalVazios = bases.reduce((s, b) => s + b.vazios, 0);
  const totalNaoUteis = bases.reduce((s, b) => s + b.vaziosNaoUteis, 0);
  const basesEmAlerta = bases.filter((b) => b.vaziosNaoUteis >= alertThreshold);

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

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <SummaryCard icon={PackageCheck} label="Produtos cheios (todas as bases)" value={totalCheios} />
        <SummaryCard icon={PackageX} label="Cascos vazios (todas as bases)" value={totalVazios} />
        <SummaryCard icon={PackageX} label="Cascos não úteis (Imperatriz/Life)" value={totalNaoUteis} alert={totalNaoUteis >= alertThreshold} />
        <SummaryCard icon={ArrowRightLeft} label="Bases ativas" value={bases.length} />
      </div>

      {basesEmAlerta.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg bg-amber-50 border border-amber-200 px-3.5 py-3 text-[12.5px] text-amber-800">
          <AlertTriangle size={16} className="shrink-0 mt-0.5" />
          <span>
            <strong>Acúmulo de cascos não úteis:</strong>{" "}
            {basesEmAlerta.map((b) => `${b.base.name} (${b.vaziosNaoUteis})`).join(", ")} — passou do limite configurado
            de {alertThreshold} un. Imperatriz/Life não retornam ao fornecedor sozinhos; vale organizar uma coleta ou
            revisar o cadastro do casco em "Tipos de casco".
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {bases.map((b) => {
          const emAlerta = b.vaziosNaoUteis >= alertThreshold;
          return (
            <Card key={b.base.id} className={emAlerta ? "border-amber-300" : ""}>
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-[14px] font-semibold text-navy-dark">{b.base.name}</h3>
                {emAlerta && <Badge tone="warning">Não úteis acima do limite</Badge>}
              </div>
              <dl className="text-[12.5px] divide-y divide-slate-50">
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">Cheios</span>
                  <span className="font-semibold">{b.cheios}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">Vazios úteis</span>
                  <span className="font-semibold">{b.vaziosUteis}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">Vazios não úteis</span>
                  <span className={`font-semibold ${emAlerta ? "text-amber-700" : ""}`}>{b.vaziosNaoUteis}</span>
                </div>
                <div className="flex justify-between py-1.5">
                  <span className="text-slate-500">Veículos vinculados</span>
                  <span className="font-semibold">{b.vehicleCount}</span>
                </div>
              </dl>
            </Card>
          );
        })}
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

function SummaryCard({
  icon: Icon,
  label,
  value,
  alert,
}: {
  icon: typeof PackageCheck;
  label: string;
  value: number;
  alert?: boolean;
}) {
  return (
    <div className={`card p-5 ${alert ? "border-amber-300 bg-amber-50/40" : ""}`}>
      <span
        className={`flex h-8 w-8 items-center justify-center rounded-lg mb-3 ${
          alert ? "bg-amber-100 text-amber-700" : "bg-navy-light text-navy"
        }`}
      >
        <Icon size={16} strokeWidth={2.2} />
      </span>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</div>
      <div className={`font-display text-xl font-bold mt-1 ${alert ? "text-amber-700" : "text-navy-dark"}`}>{value}</div>
    </div>
  );
}
