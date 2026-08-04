import { useEffect, useState, useCallback } from "react";
import { DollarSign, Receipt, TrendingUp, AlertCircle, MapPin, Plus, X, Trash2, RefreshCw } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { supabase } from "@/lib/supabase";
import { journeyApi, extractErrorCode, type PaymentInput } from "@/lib/journey";
import { queueOrderForDriver } from "@/lib/orders";
import { computeDepositCharge } from "@/lib/deposits";
import type {
  Journey,
  Vehicle,
  Employee,
  Customer,
  Product,
  ContainerType,
  Delivery,
  DeliveryItem,
  SpotSale,
  SpotSaleItem,
  Payment,
} from "@/types/database";

interface SaleRow {
  id: string;
  kind: "entrega" | "venda avulsa";
  createdAt: string;
  driverName: string;
  vehiclePlate: string;
  clienteLabel: string;
  itemLabel: string;
  address: string | null;
  payment: Payment | null;
}

export default function Vendas() {
  const [rows, setRows] = useState<SaleRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [kpis, setKpis] = useState({ vendidoHoje: 0, ticketMedio: 0, esperadoHoje: 0, divergenciaHoje: 0 });

  const load = useCallback(async () => {
    setLoading(true);
    const [
      { data: journeys },
      { data: vehicles },
      { data: employees },
      { data: customers },
      { data: products },
      { data: deliveries },
      { data: deliveryItems },
      { data: spotSales },
      { data: spotSaleItems },
      { data: payments },
    ] = await Promise.all([
      supabase.from("journeys").select("*"),
      supabase.from("vehicles").select("id, plate"),
      supabase.from("employees").select("id, name"),
      supabase.from("customers").select("id, name"),
      supabase.from("products").select("id, name"),
      supabase.from("deliveries").select("*").order("created_at", { ascending: false }).limit(40),
      supabase.from("delivery_items").select("*"),
      supabase.from("spot_sales").select("*").order("created_at", { ascending: false }).limit(40),
      supabase.from("spot_sale_items").select("*"),
      supabase.from("payments").select("*"),
    ]);

    const journeyMap = new Map(((journeys as Journey[]) ?? []).map((j) => [j.id, j]));
    const vehicleMap = new Map(((vehicles as Pick<Vehicle, "id" | "plate">[]) ?? []).map((v) => [v.id, v.plate]));
    const employeeMap = new Map(((employees as Pick<Employee, "id" | "name">[]) ?? []).map((e) => [e.id, e.name]));
    const customerMap = new Map(((customers as Pick<Customer, "id" | "name">[]) ?? []).map((c) => [c.id, c.name]));
    const productMap = new Map(((products as Pick<Product, "id" | "name">[]) ?? []).map((p) => [p.id, p.name]));
    const paymentByRef = new Map(
      ((payments as Payment[]) ?? []).map((p) => [`${p.reference_type}:${p.reference_id}`, p])
    );

    function driverAndVehicle(journeyId: string) {
      const j = journeyMap.get(journeyId);
      return {
        driverName: j ? employeeMap.get(j.driver_employee_id) ?? "—" : "—",
        vehiclePlate: j?.vehicle_id ? vehicleMap.get(j.vehicle_id) ?? "—" : "—",
      };
    }

    const deliveryRows: SaleRow[] = ((deliveries as Delivery[]) ?? []).map((d) => {
      const items = ((deliveryItems as DeliveryItem[]) ?? []).filter((i) => i.delivery_id === d.id);
      const { driverName, vehiclePlate } = driverAndVehicle(d.journey_id);
      return {
        id: d.id,
        kind: "entrega",
        createdAt: d.created_at,
        driverName,
        vehiclePlate,
        clienteLabel: d.customer_id ? customerMap.get(d.customer_id) ?? "Cliente" : "Consumidor eventual",
        itemLabel: items.map((i) => `${productMap.get(i.product_id) ?? "Produto"} x${i.quantity}`).join(", ") || "—",
        address: d.address,
        payment: paymentByRef.get(`delivery:${d.id}`) ?? null,
      };
    });

    const spotSaleRows: SaleRow[] = ((spotSales as SpotSale[]) ?? []).map((s) => {
      const items = ((spotSaleItems as SpotSaleItem[]) ?? []).filter((i) => i.spot_sale_id === s.id);
      const { driverName, vehiclePlate } = driverAndVehicle(s.journey_id);
      return {
        id: s.id,
        kind: "venda avulsa",
        createdAt: s.created_at,
        driverName,
        vehiclePlate,
        clienteLabel: s.customer_id ? customerMap.get(s.customer_id) ?? "Cliente" : s.walk_in_name || "Consumidor eventual",
        itemLabel: items.map((i) => `${productMap.get(i.product_id) ?? "Produto"} x${i.quantity}`).join(", ") || "—",
        address: s.address,
        payment: paymentByRef.get(`spot_sale:${s.id}`) ?? null,
      };
    });

    const all = [...deliveryRows, ...spotSaleRows].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    setRows(all);

    const today = new Date().toDateString();
    const todaysPayments = ((payments as Payment[]) ?? []).filter((p) => new Date(p.created_at).toDateString() === today);
    const vendidoHoje = todaysPayments.reduce((s, p) => s + Number(p.amount), 0);
    const esperadoHoje = todaysPayments.reduce((s, p) => s + Number(p.amount_expected), 0);
    const divergenciaHoje = todaysPayments
      .filter((p) => p.divergent)
      .reduce((s, p) => s + Math.abs(Number(p.amount) - Number(p.amount_expected)), 0);
    setKpis({
      vendidoHoje,
      ticketMedio: todaysPayments.length ? vendidoHoje / todaysPayments.length : 0,
      esperadoHoje,
      divergenciaHoje,
    });

    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const fmt = (n: number) => `R$ ${n.toFixed(2)}`;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-display font-semibold text-navy-dark">Vendas</h2>
          <p className="text-xs text-slate-500 mt-0.5">Registro de todas as saídas de estoque feitas pelos entregadores (via app).</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={load} disabled={loading}>
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Atualizar
          </button>
          <button className="btn-primary" onClick={() => setAddOpen(true)}>
            <Plus size={15} /> Adicionar venda
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <MiniKpi icon={DollarSign} label="Vendido hoje" value={fmt(kpis.vendidoHoje)} />
        <MiniKpi icon={Receipt} label="Ticket médio" value={fmt(kpis.ticketMedio)} />
        <MiniKpi icon={TrendingUp} label="Valor esperado (tabela)" value={fmt(kpis.esperadoHoje)} />
        <MiniKpi icon={AlertCircle} label="Divergência a investigar" value={fmt(kpis.divergenciaHoje)} alert={kpis.divergenciaHoje > 0} />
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
              {rows.map((v) => (
                <tr key={`${v.kind}-${v.id}`} className={v.payment?.divergent ? "bg-rose-50/50" : ""}>
                  <td className="text-slate-500">{new Date(v.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</td>
                  <td className="font-medium">{v.driverName}</td>
                  <td>{v.vehiclePlate}</td>
                  <td>{v.clienteLabel}</td>
                  <td>{v.itemLabel}</td>
                  <td>{v.payment ? fmt(Number(v.payment.amount_expected)) : "—"}</td>
                  <td className={v.payment?.divergent ? "font-semibold text-rose-600" : ""}>
                    {v.payment ? fmt(Number(v.payment.amount)) : "—"}
                    {v.payment?.divergent && <AlertCircle size={13} className="inline ml-1 -mt-0.5" />}
                  </td>
                  <td className="text-slate-500">
                    <span className="flex items-center gap-1">
                      <MapPin size={12} /> {v.address ?? "—"}
                    </span>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="text-center text-slate-400 py-6">
                    Nenhuma venda ou entrega registrada ainda.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="text-[11.5px] text-slate-400 mt-4">
          Vendas com valor recebido abaixo da tabela padrão ficam sinalizadas automaticamente para conferência do
          gestor — ponto central de controle contra desvio de valores.
        </p>
      </Card>

      {addOpen && (
        <AddSaleModal
          onClose={() => setAddOpen(false)}
          onSaved={() => {
            setAddOpen(false);
            load();
          }}
        />
      )}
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

interface ActiveJourneyOption {
  id: string;
  label: string;
}

interface DriverOption {
  id: string;
  name: string;
}

function AddSaleModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [journeys, setJourneys] = useState<ActiveJourneyOption[]>([]);
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [target, setTarget] = useState(""); // "journey:<id>" ou "driver:<id>"
  const [products, setProducts] = useState<Product[]>([]);
  const [containerTypes, setContainerTypes] = useState<ContainerType[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [walkInName, setWalkInName] = useState("");
  const [address, setAddress] = useState("");
  const [rows, setRows] = useState<{ productId: string; quantity: string; unitPrice: string }[]>([
    { productId: "", quantity: "", unitPrice: "" },
  ]);
  const [containerRows, setContainerRows] = useState<{ containerTypeId: string; quantity: string }[]>([]);
  const [method, setMethod] = useState<PaymentInput["method"]>("dinheiro");
  const [amount, setAmount] = useState("");
  const [divergenceReason, setDivergenceReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isQueued = target.startsWith("driver:");
  const selectedCustomer = customers.find((c) => c.id === customerId) ?? null;
  const itemsTotal = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);
  const { charge: depositCharge, missingUnits } = computeDepositCharge(rows, containerRows, products);
  const total = itemsTotal + depositCharge;

  // Valor recebido vem pré-carregado com o total do pedido, mas o vendedor pode
  // ajustar (é assim que uma divergência de pagamento é detectada e sinalizada).
  useEffect(() => {
    if (!isQueued) setAmount(total > 0 ? total.toFixed(2) : "");
  }, [total, isQueued]);

  useEffect(() => {
    (async () => {
      const [{ data: j }, { data: v }, { data: e }, { data: allDrivers }, { data: pr }, { data: ct }, { data: cu }, { data: prices }] =
        await Promise.all([
          supabase.from("journeys").select("*").in("status", ["aberta", "em_retorno"]),
          supabase.from("vehicles").select("id, plate"),
          supabase.from("employees").select("id, name"),
          supabase.from("employees").select("id, name").eq("role", "entregador").eq("active", true).order("name"),
          supabase.from("products").select("*").eq("active", true).order("name"),
          supabase.from("container_types").select("*").eq("active", true).order("name"),
          supabase.from("customers").select("*").eq("active", true).order("name"),
          supabase.from("product_prices").select("product_id, price, valid_to").is("valid_to", null),
        ]);
      const vehicleMap = new Map(((v as Pick<Vehicle, "id" | "plate">[]) ?? []).map((x) => [x.id, x.plate]));
      const employeeMap = new Map(((e as Pick<Employee, "id" | "name">[]) ?? []).map((x) => [x.id, x.name]));
      const activeJourneys = (j as Journey[]) ?? [];
      setJourneys(
        activeJourneys.map((x) => ({
          id: x.id,
          label: `${employeeMap.get(x.driver_employee_id) ?? "Entregador"} — ${x.vehicle_id ? vehicleMap.get(x.vehicle_id) ?? "Veículo" : "—"}`,
        }))
      );
      const driversWithJourney = new Set(activeJourneys.map((x) => x.driver_employee_id));
      setDrivers((allDrivers ?? []).filter((d) => !driversWithJourney.has(d.id)));
      const priceMap = new Map((prices ?? []).map((p) => [p.product_id, Number(p.price)]));
      setProducts(((pr as Product[]) ?? []).map((p) => ({ ...p, current_price: priceMap.get(p.id) })));
      setContainerTypes((ct as ContainerType[]) ?? []);
      setCustomers((cu as Customer[]) ?? []);
    })();
  }, []);

  function addRow() {
    setRows([...rows, { productId: "", quantity: "", unitPrice: "" }]);
  }
  function removeRow(i: number) {
    setRows(rows.filter((_, idx) => idx !== i));
  }
  function updateRow(i: number, patch: Partial<(typeof rows)[number]>) {
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function handleProductChange(i: number, productId: string) {
    const product = products.find((p) => p.id === productId);
    updateRow(i, {
      productId,
      // Preço unitário vem sempre da tabela vigente — o campo fica fechado para edição
      // (o vendedor não manipula o preço, só a forma/valor de recebimento).
      unitPrice: product?.current_price != null ? String(product.current_price) : "",
    });
  }
  function handleCustomerChange(id: string) {
    setCustomerId(id);
    const customer = customers.find((c) => c.id === id);
    if (customer) setAddress(customer.address ?? "");
  }

  function addContainerRow() {
    setContainerRows([...containerRows, { containerTypeId: "", quantity: "" }]);
  }
  function removeContainerRow(i: number) {
    setContainerRows(containerRows.filter((_, idx) => idx !== i));
  }
  function updateContainerRow(i: number, patch: Partial<(typeof containerRows)[number]>) {
    setContainerRows(containerRows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }

  async function handleSubmit() {
    setError(null);
    if (!target) {
      setError("Selecione a jornada ativa que vai atender esta venda, ou um entregador para colocar na fila.");
      return;
    }
    const validRows = rows.filter((r) => r.productId && r.quantity);
    if (validRows.length === 0) {
      setError("Adicione ao menos um item.");
      return;
    }
    const validContainerRows = containerRows.filter((r) => r.containerTypeId && r.quantity);

    if (isQueued) {
      if (!customerId) {
        setError("Para colocar na fila é preciso um cliente cadastrado (é para ele que a entrega vai, quando o entregador abrir a jornada).");
        return;
      }
      setSubmitting(true);
      try {
        const driverId = target.slice("driver:".length);
        await queueOrderForDriver(
          driverId,
          customerId,
          validRows.map((r) => ({ product_id: r.productId, quantity: Number(r.quantity), unit_price: Number(r.unitPrice || 0) }))
        );
        onSaved();
      } catch (e) {
        setError(extractErrorCode((e as Error).message).text);
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const journeyId = target.slice("journey:".length);
    const items = validRows.map((r) => ({ product_id: r.productId, quantity: Number(r.quantity), unit_price: Number(r.unitPrice || 0) }));
    const containerItems = validContainerRows.map((r) => ({ container_type_id: r.containerTypeId, quantity: Number(r.quantity) }));
    const payment: PaymentInput = {
      method,
      amount: Number(amount || 0),
      amount_expected: total,
      divergence_reason: divergenceReason || undefined,
    };

    setSubmitting(true);
    try {
      await journeyApi.registerSpotSale(journeyId, customerId || null, walkInName || null, address, items, containerItems, payment);
      onSaved();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={onClose}>
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between mb-5">
          <h3 className="font-display font-semibold text-navy-dark text-[15px]">Adicionar venda</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">Quem atende</label>
            <select className="input" value={target} onChange={(e) => setTarget(e.target.value)}>
              <option value="">Selecione…</option>
              {journeys.length > 0 && (
                <optgroup label="Jornada ativa (entrega agora)">
                  {journeys.map((j) => (
                    <option key={j.id} value={`journey:${j.id}`}>
                      {j.label}
                    </option>
                  ))}
                </optgroup>
              )}
              {drivers.length > 0 && (
                <optgroup label="Sem jornada ativa (colocar na fila)">
                  {drivers.map((d) => (
                    <option key={d.id} value={`driver:${d.id}`}>
                      {d.name}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
            {isQueued && (
              <p className="text-[11.5px] text-navy mt-1.5 bg-navy-light/60 rounded-lg px-2.5 py-1.5">
                Esse entregador não está em rota agora — o pedido fica pendente e é atribuído automaticamente assim
                que ele abrir a jornada.
              </p>
            )}
            {journeys.length === 0 && drivers.length === 0 && (
              <p className="text-[11.5px] text-amber-700 mt-1.5">Nenhum entregador ativo cadastrado.</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Cliente cadastrado{isQueued ? "" : " (opcional)"}</label>
              <select className="input" value={customerId} onChange={(e) => handleCustomerChange(e.target.value)}>
                <option value="">{isQueued ? "Selecione…" : "— Consumidor eventual —"}</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {!customerId && !isQueued && (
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
            {!isQueued && (
              <div className={selectedCustomer ? "" : "sm:col-span-2"}>
                <label className="label">Endereço</label>
                <input className="input" value={address} onChange={(e) => setAddress(e.target.value)} />
              </div>
            )}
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

          {!isQueued && (
            <div className="space-y-2 pt-4 border-t border-slate-100">
              <label className="label mb-0">Cascos recolhidos do cliente (úteis e/ou não úteis)</label>
              {containerRows.map((r, i) => (
                <div key={i} className="flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[160px]">
                    <label className="label text-[11px]">Tipo do casco</label>
                    <select className="input" value={r.containerTypeId} onChange={(e) => updateContainerRow(i, { containerTypeId: e.target.value })}>
                      <option value="">Selecione…</option>
                      {containerTypes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                          {c.classification === "nao_util" ? " (não útil)" : ""}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-24">
                    <label className="label text-[11px]">Quantidade</label>
                    <input className="input" type="number" value={r.quantity} onChange={(e) => updateContainerRow(i, { quantity: e.target.value })} />
                  </div>
                  <button type="button" className="btn-ghost px-2.5" onClick={() => removeContainerRow(i)} aria-label="Remover casco">
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}
              <button type="button" className="btn-ghost" onClick={addContainerRow}>
                <Plus size={14} /> Adicionar casco
              </button>
              {missingUnits > 0 && (
                <p className="text-[11.5px] text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5">
                  Faltam {missingUnits} casco(s) para bater com a quantidade vendida — cobrança de R${" "}
                  {depositCharge.toFixed(2)} adicionada ao total do pedido.
                </p>
              )}
            </div>
          )}

          {!isQueued && (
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
                <label className="label">
                  Valor total do pedido (R$){depositCharge > 0 ? ` — inclui R$${depositCharge.toFixed(2)} de casco` : ""}
                </label>
                <input className="input bg-slate-50 text-slate-500" value={total.toFixed(2)} disabled readOnly />
              </div>
              <div>
                <label className="label">Valor recebido (R$)</label>
                <input className="input" type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
            </div>
          )}
          {!isQueued && amount !== "" && Number(amount) !== total && (
            <div>
              <label className="label">Motivo da divergência (obrigatório)</label>
              <input className="input" value={divergenceReason} onChange={(e) => setDivergenceReason(e.target.value)} />
            </div>
          )}
        </div>

        {error && <p className="text-xs text-red-600 mt-4">{error}</p>}

        <div className="flex gap-2.5 mt-6">
          <button className="btn-primary" disabled={submitting} onClick={handleSubmit}>
            {submitting ? "Salvando…" : isQueued ? "Colocar na fila" : "Confirmar venda"}
          </button>
          <button className="btn-ghost" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
