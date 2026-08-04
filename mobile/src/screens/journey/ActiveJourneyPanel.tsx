import { useCallback, useEffect, useState } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Card, CardHeader, Badge, Button, ErrorBanner } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { journeyApi, extractErrorCode } from "../../lib/journey";
import SaleForm from "./SaleForm";
import ClosingForm from "./ClosingForm";
import type { Journey, Product, ContainerType, Customer, Delivery, SpotSale, Order, OrderItem } from "../../types/database";
import { colors, spacing } from "../../theme";

type Mode = "none" | "entrega" | "venda" | "fechar";

export default function ActiveJourneyPanel({ journey, onChange }: { journey: Journey; onChange: () => void }) {
  const [stockItems, setStockItems] = useState<{ product: Product; balance: number }[]>([]);
  const [containerItems, setContainerItems] = useState<{ container: ContainerType; balance: number }[]>([]);
  const [history, setHistory] = useState<(Delivery | SpotSale)[]>([]);
  const [assignedOrders, setAssignedOrders] = useState<{ order: Order; items: OrderItem[]; customerName: string }[]>([]);
  const [mode, setMode] = useState<Mode>("none");
  const [activeOrder, setActiveOrder] = useState<{ order: Order; items: OrderItem[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadAssignedOrders = useCallback(async () => {
    const { data: orders } = await supabase
      .from("orders")
      .select("*")
      .eq("assigned_journey_id", journey.id)
      .eq("status", "atribuido")
      .order("created_at");
    const list = (orders as Order[]) ?? [];
    if (list.length === 0) {
      setAssignedOrders([]);
      return;
    }
    const [{ data: items }, { data: customers }] = await Promise.all([
      supabase.from("order_items").select("*").in("order_id", list.map((o) => o.id)),
      supabase.from("customers").select("id, name").in("id", list.map((o) => o.customer_id)),
    ]);
    const customerMap = new Map(((customers as Pick<Customer, "id" | "name">[]) ?? []).map((c) => [c.id, c.name]));
    setAssignedOrders(
      list.map((o) => ({
        order: o,
        items: ((items as OrderItem[]) ?? []).filter((i) => i.order_id === o.id),
        customerName: customerMap.get(o.customer_id) ?? "Cliente",
      }))
    );
  }, [journey.id]);

  const loadStock = useCallback(async () => {
    const { data: loc } = await supabase
      .from("stock_locations")
      .select("id")
      .eq("vehicle_id", journey.vehicle_id)
      .eq("kind", "veiculo")
      .maybeSingle();
    if (!loc) return;

    const { data: balances } = await supabase.from("stock_balances").select("*").eq("location_id", loc.id);

    const productIds = [...new Set((balances ?? []).filter((b) => b.product_id).map((b) => b.product_id))];
    const containerIds = [...new Set((balances ?? []).filter((b) => b.container_type_id).map((b) => b.container_type_id))];

    const [{ data: products }, { data: containers }] = await Promise.all([
      productIds.length ? supabase.from("products").select("*").in("id", productIds) : Promise.resolve({ data: [] as Product[] }),
      containerIds.length ? supabase.from("container_types").select("*").in("id", containerIds) : Promise.resolve({ data: [] as ContainerType[] }),
    ]);

    setStockItems(
      (balances ?? [])
        .filter((b) => b.product_id && !b.container_type_id)
        .map((b) => ({ product: (products ?? []).find((p) => p.id === b.product_id)!, balance: Number(b.balance) }))
        .filter((i) => i.product)
    );
    setContainerItems(
      (balances ?? [])
        .filter((b) => b.container_type_id && !b.product_id)
        .map((b) => ({ container: (containers ?? []).find((c) => c.id === b.container_type_id)!, balance: Number(b.balance) }))
        .filter((i) => i.container)
    );

    const [{ data: deliveries }, { data: sales }] = await Promise.all([
      supabase.from("deliveries").select("*").eq("journey_id", journey.id).order("created_at", { ascending: false }),
      supabase.from("spot_sales").select("*").eq("journey_id", journey.id).order("created_at", { ascending: false }),
    ]);
    setHistory([...(deliveries ?? []), ...(sales ?? [])].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()));
  }, [journey.id, journey.vehicle_id]);

  useEffect(() => {
    loadStock();
    loadAssignedOrders();
  }, [loadStock, loadAssignedOrders]);

  function handleDeliverOrder(entry: { order: Order; items: OrderItem[] }) {
    setActiveOrder(entry);
    setMode("entrega");
  }

  async function handleStartReturn() {
    setError(null);
    try {
      await journeyApi.startReturn(journey.id);
      onChange();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    }
  }

  function refreshAfterSale() {
    setMode("none");
    setActiveOrder(null);
    loadStock();
    loadAssignedOrders();
  }

  if (mode === "entrega") {
    return <SaleForm kind="entrega" journeyId={journey.id} assignedOrder={activeOrder} onDone={refreshAfterSale} onCancel={() => { setMode("none"); setActiveOrder(null); }} />;
  }
  if (mode === "venda") {
    return <SaleForm kind="venda" journeyId={journey.id} onDone={refreshAfterSale} onCancel={() => setMode("none")} />;
  }
  if (mode === "fechar") {
    return <ClosingForm journey={journey} onDone={() => { setMode("none"); onChange(); }} onCancel={() => setMode("none")} />;
  }

  return (
    <View style={{ gap: spacing(4) }}>
      <View style={styles.headerRow}>
        <View>
          <Text style={styles.headerTitle}>Jornada em andamento</Text>
          <Text style={styles.headerSubtitle}>Iniciada em {new Date(journey.started_at).toLocaleString("pt-BR")}</Text>
        </View>
        <Badge tone={journey.status === "aberta" ? "success" : "warning"}>{journey.status === "aberta" ? "Aberta" : "Em retorno"}</Badge>
      </View>

      {error && <ErrorBanner message={error} />}

      <Card>
        <CardHeader title="Estoque no veículo" subtitle="Saldo atual derivado das movimentações confirmadas." />
        {stockItems.length === 0 && containerItems.length === 0 ? (
          <Text style={styles.emptyText}>Nenhum item carregado ainda.</Text>
        ) : (
          <View style={{ gap: spacing(2) }}>
            {stockItems.map((i) => (
              <View key={i.product.id} style={styles.listRow}>
                <Text style={styles.listRowLabel}>{i.product.name}</Text>
                <Text style={styles.listRowValue}>{i.balance}</Text>
              </View>
            ))}
            {containerItems.map((i) => (
              <View key={i.container.id} style={styles.listRow}>
                <Text style={[styles.listRowLabel, { color: colors.textMuted }]}>Cascos — {i.container.name}</Text>
                <Text style={styles.listRowValue}>{i.balance}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card>
        <CardHeader title="Ações da jornada" />
        <View style={{ gap: spacing(2.5) }}>
          <Button title="Entrega" variant="secondary" onPress={() => { setActiveOrder(null); setMode("entrega"); }} fullWidth />
          <Button title="Venda avulsa" variant="secondary" onPress={() => setMode("venda")} fullWidth />
          {journey.status === "aberta" && <Button title="Iniciar retorno à base" variant="secondary" onPress={handleStartReturn} fullWidth />}
          {journey.status === "em_retorno" && <Button title="Fechar jornada" onPress={() => setMode("fechar")} fullWidth />}
        </View>
      </Card>

      {assignedOrders.length > 0 && (
        <Card>
          <CardHeader title="Pedidos atribuídos" subtitle="Vendas registradas para você antes de abrir a jornada — já entram na fila de entrega." />
          <View style={{ gap: spacing(3) }}>
            {assignedOrders.map((entry) => (
              <View key={entry.order.id} style={styles.orderRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.orderCustomer}>{entry.customerName}</Text>
                  <Text style={styles.orderMeta}>
                    {entry.items.length} item(ns) — {entry.items.reduce((s, i) => s + i.quantity, 0)} unidade(s)
                  </Text>
                  {entry.order.delivery_address && <Text style={styles.orderAddress}>{entry.order.delivery_address}</Text>}
                </View>
                <Button title="Entregar" variant="secondary" onPress={() => handleDeliverOrder(entry)} />
              </View>
            ))}
          </View>
        </Card>
      )}

      <Card>
        <CardHeader title="Entregas e vendas da jornada" />
        {history.length === 0 ? (
          <Text style={styles.emptyText}>Nenhum registro ainda.</Text>
        ) : (
          <View style={{ gap: spacing(2) }}>
            {history.map((h) => (
              <View key={h.id} style={styles.listRow}>
                <Text style={styles.listRowLabel}>{"walk_in_name" in h ? h.walk_in_name || "Venda avulsa" : "Entrega"}</Text>
                <Text style={styles.historyTime}>{new Date(h.created_at).toLocaleTimeString("pt-BR")}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  headerTitle: { fontSize: 16, fontWeight: "800", color: colors.navyDark },
  headerSubtitle: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  emptyText: { fontSize: 13, color: colors.textMuted },
  listRow: { flexDirection: "row", justifyContent: "space-between", paddingBottom: spacing(2), borderBottomWidth: 1, borderBottomColor: "#F1F3F6" },
  listRowLabel: { fontSize: 13.5, color: colors.text },
  listRowValue: { fontSize: 13.5, fontWeight: "700", color: colors.text },
  historyTime: { fontSize: 11, color: colors.textMuted },
  orderRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: spacing(3), paddingBottom: spacing(2.5), borderBottomWidth: 1, borderBottomColor: "#F1F3F6" },
  orderCustomer: { fontSize: 13.5, fontWeight: "700", color: colors.navyDark },
  orderMeta: { fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
  orderAddress: { fontSize: 11.5, color: colors.textMuted, marginTop: 2 },
});
