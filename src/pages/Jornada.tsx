import { useEffect, useState, useCallback } from "react";
import {
  Truck,
  PlayCircle,
  PackageCheck,
  ArrowLeftRight,
  CheckCircle2,
  AlertTriangle,
  Plus,
  Trash2,
  ShieldCheck,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/contexts/AuthContext";
import { journeyApi, extractErrorCode, type JourneyItemInput, type PaymentInput } from "@/lib/journey";
import type {
  Journey,
  Vehicle,
  Product,
  ContainerType,
  Customer,
  Delivery,
  SpotSale,
  JourneyClosing,
} from "@/types/database";

export default function Jornada() {
  const { profile } = useAuth();

  if (!profile) return null;

  if (profile.role === "entregador") {
    return <DriverJourney employeeId={profile.employee_id} baseId={profile.base_id} />;
  }
  return <BackOfficeJourneys />;
}

// ─────────────────────────────────────────────────────────────────────────
// Visão do entregador: abrir jornada, operar, retornar e fechar.
// ─────────────────────────────────────────────────────────────────────────

function DriverJourney({ employeeId, baseId }: { employeeId: string | null; baseId: string | null }) {
  const [loading, setLoading] = useState(true);
  const [journey, setJourney] = useState<Journey | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!employeeId) return;
    setLoading(true);
    const { data: j } = await supabase
      .from("journeys")
      .select("*")
      .eq("driver_employee_id", employeeId)
      .in("status", ["aberta", "em_retorno"])
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setJourney((j as Journey) ?? null);

    if (!j) {
      const { data: v } = await supabase
        .from("vehicles")
        .select("*")
        .eq("status", "disponivel")
        .eq("active", true)
        .eq("base_id", baseId ?? "");
      setVehicles((v as Vehicle[]) ?? []);
    }
    setLoading(false);
  }, [employeeId, baseId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <p className="text-sm text-slate-500">Carregando…</p>;

  if (!journey) {
    return <OpenJourneyForm vehicles={vehicles} onOpened={load} error={errorMsg} setError={setErrorMsg} />;
  }

  return <ActiveJourneyPanel journey={journey} onChange={load} />;
}

function OpenJourneyForm({
  vehicles,
  onOpened,
  error,
  setError,
}: {
  vehicles: Vehicle[];
  onOpened: () => void;
  error: string | null;
  setError: (e: string | null) => void;
}) {
  const [vehicleId, setVehicleId] = useState("");
  const [odometer, setOdometer] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!vehicleId || !odometer) return;
    setSubmitting(true);
    setError(null);
    try {
      await journeyApi.openJourney(vehicleId, Number(odometer));
      onOpened();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="max-w-md mx-auto mt-6">
      <Card>
        <CardHeader title="Abrir jornada" subtitle="Selecione o veículo do dia e confira a quilometragem." />
        {vehicles.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum veículo disponível na sua base no momento.</p>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="label">Veículo</label>
              <select className="input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
                <option value="">Selecione…</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.plate} {v.model ? `— ${v.model}` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Quilometragem inicial</label>
              <input
                className="input"
                type="number"
                inputMode="decimal"
                value={odometer}
                onChange={(e) => setOdometer(e.target.value)}
                placeholder="0"
              />
            </div>
            {error && <p className="text-xs text-red-600">{error}</p>}
            <button className="btn-primary w-full" disabled={submitting || !vehicleId || !odometer} onClick={handleSubmit}>
              <PlayCircle size={16} /> {submitting ? "Abrindo…" : "Abrir jornada"}
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}

function ActiveJourneyPanel({ journey, onChange }: { journey: Journey; onChange: () => void }) {
  const [vehicleLocationId, setVehicleLocationId] = useState<string | null>(null);
  const [stockItems, setStockItems] = useState<{ product: Product; balance: number }[]>([]);
  const [containerItems, setContainerItems] = useState<{ container: ContainerType; balance: number }[]>([]);
  const [history, setHistory] = useState<(Delivery | SpotSale)[]>([]);
  const [mode, setMode] = useState<"none" | "entrega" | "venda" | "retorno" | "fechar">("none");
  const [error, setError] = useState<string | null>(null);

  const loadStock = useCallback(async () => {
    const { data: loc } = await supabase
      .from("stock_locations")
      .select("id")
      .eq("vehicle_id", journey.vehicle_id)
      .eq("kind", "veiculo")
      .maybeSingle();
    if (!loc) return;
    setVehicleLocationId(loc.id);

    const { data: balances } = await supabase
      .from("stock_balances")
      .select("*")
      .eq("location_id", loc.id);

    const productIds = [...new Set((balances ?? []).filter((b) => b.product_id).map((b) => b.product_id))];
    const containerIds = [...new Set((balances ?? []).filter((b) => b.container_type_id).map((b) => b.container_type_id))];

    const [{ data: products }, { data: containers }] = await Promise.all([
      productIds.length ? supabase.from("products").select("*").in("id", productIds) : Promise.resolve({ data: [] as Product[] }),
      containerIds.length
        ? supabase.from("container_types").select("*").in("id", containerIds)
        : Promise.resolve({ data: [] as ContainerType[] }),
    ]);

    setStockItems(
      (balances ?? [])
        .filter((b) => b.product_id && !b.container_type_id)
        .map((b) => ({
          product: (products ?? []).find((p) => p.id === b.product_id)!,
          balance: Number(b.balance),
        }))
        .filter((i) => i.product)
    );
    setContainerItems(
      (balances ?? [])
        .filter((b) => b.container_type_id && !b.product_id)
        .map((b) => ({
          container: (containers ?? []).find((c) => c.id === b.container_type_id)!,
          balance: Number(b.balance),
        }))
        .filter((i) => i.container)
    );

    const [{ data: deliveries }, { data: sales }] = await Promise.all([
      supabase.from("deliveries").select("*").eq("journey_id", journey.id).order("created_at", { ascending: false }),
      supabase.from("spot_sales").select("*").eq("journey_id", journey.id).order("created_at", { ascending: false }),
    ]);
    setHistory(
      [...(deliveries ?? []), ...(sales ?? [])].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      )
    );
  }, [journey.id, journey.vehicle_id]);

  useEffect(() => {
    loadStock();
  }, [loadStock]);

  async function handleStartReturn() {
    setError(null);
    try {
      await journeyApi.startReturn(journey.id);
      onChange();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-display font-semibold text-navy-dark flex items-center gap-2">
            <Truck size={18} /> Jornada em andamento
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Iniciada em {new Date(journey.started_at).toLocaleString("pt-BR")}
          </p>
        </div>
        <Badge tone={journey.status === "aberta" ? "success" : "warning"}>
          {journey.status === "aberta" ? "Aberta" : "Em retorno"}
        </Badge>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2.5 text-xs text-red-700">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader title="Estoque no veículo" subtitle="Saldo atual derivado das movimentações confirmadas." />
          {stockItems.length === 0 && containerItems.length === 0 ? (
            <p className="text-sm text-slate-500">Nenhum item carregado ainda.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {stockItems.map((i) => (
                <li key={i.product.id} className="flex justify-between border-b border-slate-50 pb-1.5">
                  <span>{i.product.name}</span>
                  <span className="font-semibold">{i.balance}</span>
                </li>
              ))}
              {containerItems.map((i) => (
                <li key={i.container.id} className="flex justify-between border-b border-slate-50 pb-1.5 text-slate-500">
                  <span>Cascos — {i.container.name}</span>
                  <span className="font-semibold">{i.balance}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader title="Ações da jornada" />
          <div className="grid grid-cols-2 gap-2.5">
            <button className="btn-secondary" onClick={() => setMode("entrega")}>
              <PackageCheck size={15} /> Entrega
            </button>
            <button className="btn-secondary" onClick={() => setMode("venda")}>
              <PackageCheck size={15} /> Venda avulsa
            </button>
            {journey.status === "aberta" && (
              <button className="btn-secondary col-span-2" onClick={handleStartReturn}>
                <ArrowLeftRight size={15} /> Iniciar retorno à base
              </button>
            )}
            {journey.status === "em_retorno" && (
              <button className="btn-primary col-span-2" onClick={() => setMode("fechar")}>
                <CheckCircle2 size={15} /> Fechar jornada
              </button>
            )}
          </div>
        </Card>
      </div>

      {mode === "entrega" && (
        <SaleForm
          kind="entrega"
          journeyId={journey.id}
          vehicleLocationId={vehicleLocationId}
          onDone={() => {
            setMode("none");
            loadStock();
          }}
          onCancel={() => setMode("none")}
        />
      )}
      {mode === "venda" && (
        <SaleForm
          kind="venda"
          journeyId={journey.id}
          vehicleLocationId={vehicleLocationId}
          onDone={() => {
            setMode("none");
            loadStock();
          }}
          onCancel={() => setMode("none")}
        />
      )}
      {mode === "fechar" && (
        <ClosingForm
          journey={journey}
          onDone={() => {
            setMode("none");
            onChange();
          }}
          onCancel={() => setMode("none")}
        />
      )}

      <Card>
        <CardHeader title="Entregas e vendas da jornada" />
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum registro ainda.</p>
        ) : (
          <ul className="divide-y divide-slate-50 text-sm">
            {history.map((h) => (
              <li key={h.id} className="py-2 flex justify-between">
                <span>{"walk_in_name" in h ? h.walk_in_name || "Venda avulsa" : "Entrega"}</span>
                <span className="text-slate-400 text-xs">{new Date(h.created_at).toLocaleTimeString("pt-BR")}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function SaleForm({
  kind,
  journeyId,
  vehicleLocationId,
  onDone,
  onCancel,
}: {
  kind: "entrega" | "venda";
  journeyId: string;
  vehicleLocationId: string | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [containerTypes, setContainerTypes] = useState<ContainerType[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const [address, setAddress] = useState("");
  const [rows, setRows] = useState<
    { productId: string; quantity: string; unitPrice: string; containerTypeId: string; containersCollected: string }[]
  >([{ productId: "", quantity: "", unitPrice: "", containerTypeId: "", containersCollected: "0" }]);
  const [method, setMethod] = useState<PaymentInput["method"]>("dinheiro");
  const [amount, setAmount] = useState("");
  const [divergenceReason, setDivergenceReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedCustomer = customers.find((c) => c.id === customerId) ?? null;
  const total = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);

  // Valor recebido vem pré-carregado com o total do pedido (preço de tabela x
  // quantidade), mas o entregador pode ajustar — é assim que a divergência aparece.
  useEffect(() => {
    setAmount(total > 0 ? total.toFixed(2) : "");
  }, [total]);

  useEffect(() => {
    supabase
      .from("products")
      .select("*")
      .eq("active", true)
      .then(async ({ data }) => {
        const list = (data as Product[]) ?? [];
        const { data: prices } = await supabase.from("product_prices").select("product_id, price, valid_to").is("valid_to", null);
        const priceMap = new Map((prices ?? []).map((p) => [p.product_id, Number(p.price)]));
        setProducts(list.map((p) => ({ ...p, current_price: priceMap.get(p.id) })));
      });
    supabase.from("customers").select("*").eq("active", true).then(({ data }) => setCustomers((data as Customer[]) ?? []));
    supabase
      .from("container_types")
      .select("*")
      .eq("active", true)
      .order("name")
      .then(({ data }) => setContainerTypes((data as ContainerType[]) ?? []));
  }, []);

  function addRow() {
    setRows([...rows, { productId: "", quantity: "", unitPrice: "", containerTypeId: "", containersCollected: "0" }]);
  }
  function removeRow(i: number) {
    setRows(rows.filter((_, idx) => idx !== i));
  }
  function updateRow(i: number, patch: Partial<(typeof rows)[number]>) {
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  /** Ao escolher o produto, sugere automaticamente o casco que ele exige — o
   * entregador pode trocar depois se recolher um casco diferente do cliente.
   * O preço unitário vem sempre da tabela vigente e fica fechado para edição. */
  function handleProductChange(i: number, productId: string) {
    const product = products.find((p) => p.id === productId);
    updateRow(i, {
      productId,
      unitPrice: product?.current_price != null ? String(product.current_price) : "",
      containerTypeId: product?.requires_container && product.container_type_id ? product.container_type_id : rows[i].containerTypeId,
    });
  }
  function handleCustomerChange(id: string) {
    setCustomerId(id);
    const customer = customers.find((c) => c.id === id);
    if (customer) setAddress(customer.address ?? "");
  }

  async function handleSubmit() {
    setError(null);
    const validRows = rows.filter((r) => r.productId && r.quantity);
    if (validRows.length === 0) {
      setError("Adicione ao menos um item.");
      return;
    }
    if (validRows.some((r) => Number(r.containersCollected || 0) > 0 && !r.containerTypeId)) {
      setError("Selecione o tipo do casco recolhido (útil ou não útil) para lançar corretamente no estoque.");
      return;
    }
    const items: JourneyItemInput[] = validRows.map((r) => ({
      product_id: r.productId,
      quantity: Number(r.quantity),
      container_type_id: r.containersCollected && Number(r.containersCollected) > 0 ? r.containerTypeId || null : null,
      containers_collected: Number(r.containersCollected || 0),
    }));
    const payment: PaymentInput = {
      method,
      amount: Number(amount || 0),
      amount_expected: total,
      divergence_reason: divergenceReason || undefined,
    };

    setSubmitting(true);
    try {
      if (kind === "entrega") {
        await journeyApi.completeDelivery(journeyId, customerId || null, null, address, items, payment);
      } else {
        const saleItems = validRows.map((r) => ({
          product_id: r.productId,
          quantity: Number(r.quantity),
          unit_price: Number(r.unitPrice || 0),
          container_type_id: r.containersCollected && Number(r.containersCollected) > 0 ? r.containerTypeId || null : null,
          containers_collected: Number(r.containersCollected || 0),
        }));
        await journeyApi.registerSpotSale(journeyId, customerId || null, walkInName || null, address, saleItems, payment);
      }
      onDone();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader title={kind === "entrega" ? "Registrar entrega" : "Registrar venda avulsa"} />
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="label">Cliente cadastrado (opcional)</label>
            <select className="input" value={customerId} onChange={(e) => handleCustomerChange(e.target.value)}>
              <option value="">— Consumidor eventual —</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          {kind === "venda" && !customerId && (
            <div>
              <label className="label">Nome (consumidor eventual)</label>
              <input className="input" value={walkInName} onChange={(e) => setWalkInName(e.target.value)} />
            </div>
          )}
          {selectedCustomer && (
            <div>
              <label className="label">Documento</label>
              <input className="input bg-slate-50 text-slate-500" value={selectedCustomer.document ?? "—"} disabled readOnly />
            </div>
          )}
          <div className={selectedCustomer || kind === "entrega" ? "" : "sm:col-span-2"}>
            <label className="label">Endereço</label>
            <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
        </div>

        <div className="space-y-2">
          <label className="label mb-0">Itens</label>
          {rows.map((r, i) => (
            <div key={i} className="flex flex-wrap items-end gap-2">
              <div className="flex-1 min-w-[160px]">
                <label className="label text-[11px]">Produto</label>
                <select className="input" value={r.productId} onChange={(e) => handleProductChange(i, e.target.value)}>
                  <option value="">Selecione…</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="w-20">
                <label className="label text-[11px]">Quantidade</label>
                <input className="input" type="number" value={r.quantity} onChange={(e) => updateRow(i, { quantity: e.target.value })} />
              </div>
              <div className="w-28">
                <label className="label text-[11px]">Preço unitário (R$)</label>
                <input className="input bg-slate-50 text-slate-500" type="number" value={r.unitPrice} disabled readOnly />
              </div>
              <button type="button" className="btn-ghost px-2.5" onClick={() => removeRow(i)} aria-label="Remover item">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
          <button type="button" className="btn-ghost" onClick={addRow}>
            <Plus size={14} /> Adicionar item
          </button>
        </div>

        {rows.some((r) => r.productId) && (
          <div className="space-y-2 pt-4 border-t border-slate-100">
            <label className="label mb-0">Cascos recolhidos do cliente (opcional)</label>
            {rows.map((r, i) => {
              if (!r.productId) return null;
              const productName = products.find((p) => p.id === r.productId)?.name ?? `Item ${i + 1}`;
              return (
                <div key={i} className="flex flex-wrap items-end gap-2">
                  <span className="text-[12.5px] text-slate-500 min-w-[140px]">{productName}</span>
                  <div className="w-32">
                    <label className="label text-[11px]">Cascos recolhidos</label>
                    <input
                      className="input"
                      type="number"
                      value={r.containersCollected}
                      onChange={(e) => updateRow(i, { containersCollected: e.target.value })}
                    />
                  </div>
                  <div className="w-44">
                    <label className="label text-[11px]">Tipo do casco</label>
                    <select
                      className="input"
                      value={r.containerTypeId}
                      onChange={(e) => updateRow(i, { containerTypeId: e.target.value })}
                      disabled={!r.containersCollected || Number(r.containersCollected) <= 0}
                    >
                      <option value="">Selecione…</option>
                      {containerTypes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.classification === "nao_util" ? " (não útil)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
          <div>
            <label className="label">Forma de pagamento</label>
            <select className="input" value={method} onChange={(e) => setMethod(e.target.value as PaymentInput["method"])}>
              <option value="dinheiro">Dinheiro</option>
              <option value="pix">Pix</option>
              <option value="cartao">Cartão</option>
              <option value="fiado">Fiado</option>
            </select>
          </div>
          <div>
            <label className="label">Valor total do pedido (R$)</label>
            <input className="input bg-slate-50 text-slate-500" value={total.toFixed(2)} disabled readOnly />
          </div>
          <div>
            <label className="label">Valor recebido (R$)</label>
            <input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
        </div>
        {amount !== "" && Number(amount) !== total && (
          <div>
            <label className="label">Motivo da divergência (obrigatório)</label>
            <input className="input" value={divergenceReason} onChange={(e) => setDivergenceReason(e.target.value)} />
          </div>
        )}

        {error && <p className="text-xs text-red-600">{error}</p>}

        <div className="flex gap-2.5">
          <button className="btn-primary" disabled={submitting} onClick={handleSubmit}>
            {submitting ? "Salvando…" : "Confirmar"}
          </button>
          <button className="btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>
    </Card>
  );
}

function ClosingForm({ journey, onDone, onCancel }: { journey: Journey; onDone: () => void; onCancel: () => void }) {
  const [odometerEnd, setOdometerEnd] = useState("");
  const [stockOk, setStockOk] = useState(true);
  const [containersOk, setContainersOk] = useState(true);
  const [paymentsOk, setPaymentsOk] = useState(true);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    try {
      await journeyApi.submitClosing(journey.id, Number(odometerEnd), stockOk, containersOk, paymentsOk, notes);
      onDone();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader title="Fechar jornada" subtitle="Confira carga, cascos e recebimentos antes de enviar para aprovação." />
      <div className="space-y-4">
        <div>
          <label className="label">Quilometragem final</label>
          <input className="input max-w-xs" type="number" value={odometerEnd} onChange={(e) => setOdometerEnd(e.target.value)} />
        </div>
        <div className="space-y-2 text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={stockOk} onChange={(e) => setStockOk(e.target.checked)} />
            Estoque conferido sem divergência
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={containersOk} onChange={(e) => setContainersOk(e.target.checked)} />
            Cascos conferidos sem divergência
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={paymentsOk} onChange={(e) => setPaymentsOk(e.target.checked)} />
            Recebimentos conferidos sem divergência
          </label>
        </div>
        {(!stockOk || !containersOk || !paymentsOk) && (
          <div>
            <label className="label">Justificativa da divergência (obrigatório)</label>
            <textarea className="input" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        )}
        {error && <p className="text-xs text-red-600">{error}</p>}
        <div className="flex gap-2.5">
          <button className="btn-primary" disabled={submitting || !odometerEnd} onClick={handleSubmit}>
            {submitting ? "Enviando…" : "Enviar para aprovação"}
          </button>
          <button className="btn-ghost" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>
    </Card>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Visão de gestor/administrador: jornadas ativas e fechamentos pendentes.
// ─────────────────────────────────────────────────────────────────────────

function BackOfficeJourneys() {
  const [journeys, setJourneys] = useState<Journey[]>([]);
  const [closings, setClosings] = useState<JourneyClosing[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data: j } = await supabase
      .from("journeys")
      .select("*")
      .in("status", ["aberta", "em_retorno"])
      .order("started_at", { ascending: false });
    setJourneys((j as Journey[]) ?? []);

    const { data: c } = await supabase
      .from("journey_closings")
      .select("*")
      .eq("status", "pendente")
      .order("closed_at", { ascending: false });
    setClosings((c as JourneyClosing[]) ?? []);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleApprove(closingId: string, approved: boolean) {
    setError(null);
    try {
      await journeyApi.approveClosing(closingId, approved, approved ? "" : "Rejeitado pelo gestor.");
      load();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Jornadas</h2>
        <p className="text-xs text-slate-500 mt-0.5">Acompanhamento operacional e aprovação de fechamento (RN-020/021).</p>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2.5 text-xs text-red-700">
          <AlertTriangle size={15} className="shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <Card>
        <CardHeader title="Fechamentos pendentes de aprovação" />
        {closings.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhum fechamento aguardando aprovação.</p>
        ) : (
          <ul className="divide-y divide-slate-50 text-sm">
            {closings.map((c) => (
              <li key={c.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-medium">Jornada {c.journey_id.slice(0, 8)}</span>
                  <div className="flex gap-1.5 mt-1">
                    <Badge tone={c.stock_ok ? "success" : "danger"}>Estoque</Badge>
                    <Badge tone={c.containers_ok ? "success" : "danger"}>Cascos</Badge>
                    <Badge tone={c.payments_ok ? "success" : "danger"}>Pagamentos</Badge>
                  </div>
                  {c.divergence_notes && <p className="text-xs text-slate-500 mt-1">{c.divergence_notes}</p>}
                </div>
                <div className="flex gap-2">
                  <button className="btn-secondary" onClick={() => handleApprove(c.id, true)}>
                    <ShieldCheck size={14} /> Aprovar
                  </button>
                  <button className="btn-ghost" onClick={() => handleApprove(c.id, false)}>
                    Rejeitar
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <CardHeader title="Jornadas ativas" />
        {journeys.length === 0 ? (
          <p className="text-sm text-slate-500">Nenhuma jornada aberta no momento.</p>
        ) : (
          <table className="table-clean">
            <thead>
              <tr>
                <th>Início</th>
                <th>Status</th>
                <th>Km inicial</th>
              </tr>
            </thead>
            <tbody>
              {journeys.map((j) => (
                <tr key={j.id}>
                  <td>{new Date(j.started_at).toLocaleString("pt-BR")}</td>
                  <td>
                    <Badge tone={j.status === "aberta" ? "success" : "warning"}>
                      {j.status === "aberta" ? "Aberta" : "Em retorno"}
                    </Badge>
                  </td>
                  <td>{j.odometer_start}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
