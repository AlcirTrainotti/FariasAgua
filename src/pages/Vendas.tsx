import { useEffect, useState, useCallback } from "react";
import { DollarSign, Receipt, TrendingUp, AlertCircle, MapPin, Plus, X, Trash2, RefreshCw } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { supabase } from "@/lib/supabase";
import { extractErrorCode } from "@/lib/journey";
import { createOrderForDriver } from "@/lib/orders";
import { formatDocument } from "@/lib/format";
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
  Order,
  OrderItem,
  Payment,
} from "@/types/database";

interface SaleRow {
  id: string;
  kind: "entrega" | "venda avulsa" | "pedido";
  status: "concluida" | "pendente" | "atribuido";
  createdAt: string;
  driverName: string;
  vehiclePlate: string;
  clienteLabel: string;
  itemLabel: string;
  address: string | null;
  valorTabela: number | null;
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
      { data: orders },
      { data: orderItems },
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
      supabase.from("orders").select("*").in("status", ["pendente", "atribuido"]).order("created_at", { ascending: false }).limit(40),
      supabase.from("order_items").select("*"),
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
      const payment = paymentByRef.get(`delivery:${d.id}`) ?? null;
      return {
        id: d.id,
        kind: "entrega",
        status: "concluida",
        createdAt: d.created_at,
        driverName,
        vehiclePlate,
        clienteLabel: d.customer_id ? customerMap.get(d.customer_id) ?? "Cliente" : "Consumidor eventual",
        itemLabel: items.map((i) => `${productMap.get(i.product_id) ?? "Produto"} x${i.quantity}`).join(", ") || "—",
        address: d.address,
        valorTabela: payment ? Number(payment.amount_expected) : null,
        payment,
      };
    });

    const spotSaleRows: SaleRow[] = ((spotSales as SpotSale[]) ?? []).map((s) => {
      const items = ((spotSaleItems as SpotSaleItem[]) ?? []).filter((i) => i.spot_sale_id === s.id);
      const { driverName, vehiclePlate } = driverAndVehicle(s.journey_id);
      const payment = paymentByRef.get(`spot_sale:${s.id}`) ?? null;
      return {
        id: s.id,
        kind: "venda avulsa",
        status: "concluida",
        createdAt: s.created_at,
        driverName,
        vehiclePlate,
        clienteLabel: s.customer_id ? customerMap.get(s.customer_id) ?? "Cliente" : s.walk_in_name || "Consumidor eventual",
        itemLabel: items.map((i) => `${productMap.get(i.product_id) ?? "Produto"} x${i.quantity}`).join(", ") || "—",
        address: s.address,
        valorTabela: payment ? Number(payment.amount_expected) : null,
        payment,
      };
    });

    const orderRows: SaleRow[] = ((orders as Order[]) ?? []).map((o) => {
      const items = ((orderItems as OrderItem[]) ?? []).filter((i) => i.order_id === o.id);
      let driverName = "—";
      let vehiclePlate = "—";
      if (o.status === "atribuido" && o.assigned_journey_id) {
        const dv = driverAndVehicle(o.assigned_journey_id);
        driverName = dv.driverName;
        vehiclePlate = dv.vehiclePlate;
      } else if (o.preferred_driver_employee_id) {
        driverName = employeeMap.get(o.preferred_driver_employee_id) ?? "—";
      }
      return {
        id: o.id,
        kind: "pedido",
        status: o.status === "atribuido" ? "atribuido" : "pendente",
        createdAt: o.created_at,
        driverName,
        vehiclePlate,
        clienteLabel: customerMap.get(o.customer_id) ?? "Cliente",
        itemLabel: items.map((i) => `${productMap.get(i.product_id) ?? "Produto"} x${i.quantity}`).join(", ") || "—",
        address: o.delivery_address,
        valorTabela: items.reduce((s, i) => s + Number(i.quantity) * Number(i.unit_price), 0),
        payment: null,
      };
    });

    const all = [...orderRows, ...deliveryRows, ...spotSaleRows].sort(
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
                  <td>{v.valorTabela != null ? fmt(v.valorTabela) : "—"}</td>
                  <td className={v.payment?.divergent ? "font-semibold text-rose-600" : ""}>
                    {v.kind === "pedido" ? (
                      <Badge tone={v.status === "pendente" ? "warning" : "info"}>
                        {v.status === "pendente" ? "Aguardando jornada" : "Em rota — aguardando entrega"}
                      </Badge>
                    ) : v.payment ? (
                      <>
                        {fmt(Number(v.payment.amount))}
                        {v.payment.divergent && <AlertCircle size={13} className="inline ml-1 -mt-0.5" />}
                      </>
                    ) : (
                      "—"
                    )}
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

interface DriverOption {
  id: string;
  name: string;
  hasActiveJourney: boolean;
}

function AddSaleModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [drivers, setDrivers] = useState<DriverOption[]>([]);
  const [driverId, setDriverId] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [containerTypes, setContainerTypes] = useState<ContainerType[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [address, setAddress] = useState("");
  const [rows, setRows] = useState<{ productId: string; quantity: string }[]>([{ productId: "", quantity: "" }]);
  const [containerRows, setContainerRows] = useState<{ containerTypeId: string; quantity: string }[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Gerada uma vez por abertura do modal e reenviada em caso de retry — evita
  // duplicar o pedido se a resposta se perder por rede instável (RN-023).
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  const selectedDriver = drivers.find((d) => d.id === driverId) ?? null;
  const selectedCustomer = customers.find((c) => c.id === customerId) ?? null;
  // Valor estimado só para referência do vendedor — o preço real é sempre o vigente
  // no servidor, e pagamento/cascos só são confirmados pelo entregador na entrega. Os
  // cascos aqui são só uma previsão para deixar a estimativa mais próxima do real.
  const itemsTotal = rows.reduce((s, r) => {
    const product = products.find((p) => p.id === r.productId);
    return s + (Number(r.quantity) || 0) * (product?.current_price ?? 0);
  }, 0);
  const { charge: depositCharge, missingUnits } = computeDepositCharge(rows, containerRows, products);
  const estimatedTotal = itemsTotal + depositCharge;

  useEffect(() => {
    (async () => {
      const [{ data: allDrivers }, { data: journeys }, { data: pr }, { data: ct }, { data: cu }, { data: prices }] = await Promise.all([
        supabase.from("employees").select("id, name").eq("role", "entregador").eq("active", true).order("name"),
        supabase.from("journeys").select("driver_employee_id").in("status", ["aberta", "em_retorno"]),
        supabase.from("products").select("*").eq("active", true).order("name"),
        supabase.from("container_types").select("*").eq("active", true).order("name"),
        supabase.from("customers").select("*").eq("active", true).order("name"),
        supabase.from("product_prices").select("product_id, price, valid_to").is("valid_to", null),
      ]);
      const driversWithJourney = new Set(((journeys as { driver_employee_id: string }[]) ?? []).map((j) => j.driver_employee_id));
      setDrivers(
        ((allDrivers as Pick<Employee, "id" | "name">[]) ?? []).map((d) => ({
          id: d.id,
          name: d.name,
          hasActiveJourney: driversWithJourney.has(d.id),
        }))
      );
      const priceMap = new Map((prices ?? []).map((p) => [p.product_id, Number(p.price)]));
      setProducts(((pr as Product[]) ?? []).map((p) => ({ ...p, current_price: priceMap.get(p.id) })));
      setContainerTypes((ct as ContainerType[]) ?? []);
      setCustomers((cu as Customer[]) ?? []);
    })();
  }, []);

  function addRow() {
    setRows([...rows, { productId: "", quantity: "" }]);
  }
  function removeRow(i: number) {
    setRows(rows.filter((_, idx) => idx !== i));
  }
  function updateRow(i: number, patch: Partial<(typeof rows)[number]>) {
    setRows(rows.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
  }
  function handleCustomerChange(id: string) {
    setCustomerId(id);
    const customer = customers.find((c) => c.id === id);
    setAddress(customer?.address ?? "");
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
    if (!driverId) {
      setError("Selecione o entregador que vai atender esta venda.");
      return;
    }
    if (!customerId) {
      setError("Selecione o cliente cadastrado — é para ele que a entrega vai.");
      return;
    }
    const validRows = rows.filter((r) => r.productId && r.quantity);
    if (validRows.length === 0) {
      setError("Adicione ao menos um item.");
      return;
    }

    setSubmitting(true);
    try {
      await createOrderForDriver(
        driverId,
        customerId,
        address,
        validRows.map((r) => ({ product_id: r.productId, quantity: Number(r.quantity) })),
        idempotencyKey
      );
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

        <div className="rounded-xl bg-navy-light/70 border border-navy/10 px-4 py-3.5 mb-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wide text-navy/70">Valor estimado do pedido</p>
            <p className="text-[11.5px] text-navy/70 mt-0.5">Pagamento e cascos só são confirmados pelo entregador na entrega.</p>
          </div>
          <p className="font-display text-2xl font-bold text-navy-dark whitespace-nowrap">R$ {estimatedTotal.toFixed(2)}</p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="label">Entregador</label>
            <select className="input" value={driverId} onChange={(e) => setDriverId(e.target.value)}>
              <option value="">Selecione…</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} {d.hasActiveJourney ? "— em rota agora" : "— sem jornada ativa"}
                </option>
              ))}
            </select>
            {drivers.length === 0 && <p className="text-[11.5px] text-amber-700 mt-1.5">Nenhum entregador ativo cadastrado.</p>}
            {selectedDriver && (
              <p className="text-[11.5px] text-navy mt-1.5 bg-navy-light/60 rounded-lg px-2.5 py-1.5">
                {selectedDriver.hasActiveJourney
                  ? "Ele está em rota — o pedido entra direto na jornada, em \"Pedidos atribuídos\"."
                  : "Ele não está em rota agora — o pedido fica pendente e é atribuído automaticamente assim que ele abrir a jornada."}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="label">Cliente cadastrado</label>
              <select className="input" value={customerId} onChange={(e) => handleCustomerChange(e.target.value)}>
                <option value="">Selecione…</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Documento</label>
              <input
                className="input bg-slate-50 text-slate-500"
                value={selectedCustomer ? formatDocument(selectedCustomer.document) : "—"}
                disabled
                readOnly
              />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Endereço de entrega</label>
              <input
                className="input"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder={selectedCustomer ? "" : "Selecione um cliente para carregar o endereço, ou digite direto"}
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="label mb-0">Itens</label>
            {rows.map((r, i) => {
              const product = products.find((p) => p.id === r.productId);
              return (
                <div key={i} className="flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[160px]">
                    <label className="label text-[11px]">Produto</label>
                    <select className="input" value={r.productId} onChange={(e) => updateRow(i, { productId: e.target.value })}>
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
                  <div className="w-28 text-[11.5px] text-slate-400 pb-2.5">
                    {product?.current_price != null ? `R$ ${Number(product.current_price).toFixed(2)}/un.` : ""}
                  </div>
                  <button type="button" className="btn-ghost px-2.5" onClick={() => removeRow(i)} aria-label="Remover item">
                    <Trash2 size={15} />
                  </button>
                </div>
              );
            })}
            <button type="button" className="btn-ghost" onClick={addRow}>
              <Plus size={14} /> Adicionar item
            </button>
          </div>

          <div className="space-y-2 pt-4 border-t border-slate-100">
            <label className="label mb-0">Previsão de cascos devolvidos (opcional)</label>
            <p className="text-[11.5px] text-slate-500 -mt-1">
              Só para deixar o valor estimado mais próximo do real — os cascos de verdade são conferidos pelo
              entregador na entrega.
            </p>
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
                Previsão: faltariam {missingUnits} casco(s) para bater com a quantidade vendida — cobrança estimada de
                R$ {depositCharge.toFixed(2)}.
              </p>
            )}
          </div>
        </div>

        {error && <p className="text-xs text-red-600 mt-4">{error}</p>}

        <div className="flex gap-2.5 mt-6">
          <button className="btn-primary" disabled={submitting} onClick={handleSubmit}>
            {submitting ? "Salvando…" : "Registrar venda"}
          </button>
          <button className="btn-ghost" onClick={onClose}>
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
