import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable } from "react-native";
import { Card, CardHeader, Label, Select, TextField, Button, ErrorBanner, InfoBanner } from "../../components/ui";
import { supabase } from "../../lib/supabase";
import { journeyApi, extractErrorCode, type PaymentInput } from "../../lib/journey";
import { computeDepositCharge } from "../../lib/deposits";
import { formatDocument } from "../../lib/format";
import { randomUUID } from "../../lib/uuid";
import { colors, spacing } from "../../theme";
import type { Product, ContainerType, Customer, Order, OrderItem } from "../../types/database";

const paymentMethods: { value: PaymentInput["method"]; label: string }[] = [
  { value: "dinheiro", label: "Dinheiro" },
  { value: "pix", label: "Pix" },
  { value: "cartao", label: "Cartão" },
  { value: "fiado", label: "Fiado" },
];

export default function SaleForm({
  kind,
  journeyId,
  assignedOrder,
  onDone,
  onCancel,
}: {
  kind: "entrega" | "venda";
  journeyId: string;
  assignedOrder?: { order: Order; items: OrderItem[] } | null;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [products, setProducts] = useState<Product[]>([]);
  const [containerTypes, setContainerTypes] = useState<ContainerType[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState(assignedOrder?.order.customer_id ?? "");
  const [walkInName, setWalkInName] = useState("");
  const [address, setAddress] = useState("");
  const [rows, setRows] = useState<{ productId: string; quantity: string; unitPrice: string }[]>(
    assignedOrder && assignedOrder.items.length > 0
      ? assignedOrder.items.map((i) => ({ productId: i.product_id, quantity: String(i.quantity), unitPrice: String(i.unit_price) }))
      : [{ productId: "", quantity: "", unitPrice: "" }]
  );
  const [containerRows, setContainerRows] = useState<{ containerTypeId: string; quantity: string }[]>([]);
  const [method, setMethod] = useState<PaymentInput["method"]>("dinheiro");
  const [amount, setAmount] = useState("");
  const [divergenceReason, setDivergenceReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Gerada uma vez por abertura do formulário e reenviada em caso de retry —
  // evita duplicar a entrega/venda se a resposta se perder por rede instável
  // em campo (RN-023).
  const [idempotencyKey] = useState(() => randomUUID());

  const selectedCustomer = customers.find((c) => c.id === customerId) ?? null;
  const itemsTotal = rows.reduce((s, r) => s + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0), 0);
  const { charge: depositCharge, missingUnits } = computeDepositCharge(rows, containerRows, products);
  const total = itemsTotal + depositCharge;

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
    supabase
      .from("customers")
      .select("*")
      .eq("active", true)
      .then(({ data }) => {
        const list = (data as Customer[]) ?? [];
        setCustomers(list);
        if (assignedOrder) {
          if (assignedOrder.order.delivery_address) {
            setAddress(assignedOrder.order.delivery_address);
          } else {
            const customer = list.find((c) => c.id === assignedOrder.order.customer_id);
            if (customer) setAddress(customer.address ?? "");
          }
        }
      });
    supabase
      .from("container_types")
      .select("*")
      .eq("active", true)
      .order("name")
      .then(({ data }) => setContainerTypes((data as ContainerType[]) ?? []));
  }, [assignedOrder]);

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
    const validRows = rows.filter((r) => r.productId && r.quantity);
    if (validRows.length === 0) {
      setError("Adicione ao menos um item.");
      return;
    }
    const validContainerRows = containerRows.filter((r) => r.containerTypeId && r.quantity);
    const items = validRows.map((r) => ({ product_id: r.productId, quantity: Number(r.quantity) }));
    const containerItems = validContainerRows.map((r) => ({ container_type_id: r.containerTypeId, quantity: Number(r.quantity) }));
    const payment: PaymentInput = {
      method,
      amount: Number(amount || 0),
      amount_expected: total,
      divergence_reason: divergenceReason || undefined,
    };

    setSubmitting(true);
    try {
      if (kind === "entrega") {
        await journeyApi.completeDelivery(
          journeyId,
          customerId || null,
          assignedOrder?.order.id ?? null,
          address,
          items,
          containerItems,
          payment,
          idempotencyKey
        );
      } else {
        await journeyApi.registerSpotSale(journeyId, customerId || null, walkInName || null, address, items, containerItems, payment, idempotencyKey);
      }
      onDone();
    } catch (e) {
      setError(extractErrorCode((e as Error).message).text);
    } finally {
      setSubmitting(false);
    }
  }

  const customerOptions = [{ value: "", label: "— Consumidor eventual —" }, ...customers.map((c) => ({ value: c.id, label: c.name }))];
  const productOptions = products.map((p) => ({ value: p.id, label: p.name }));
  const containerOptions = containerTypes.map((c) => ({ value: c.id, label: `${c.name}${c.classification === "nao_util" ? " (não útil)" : ""}` }));

  return (
    <Card>
      <CardHeader title={kind === "entrega" ? "Registrar entrega" : "Registrar venda avulsa"} />
      <View style={{ gap: spacing(4) }}>
        {assignedOrder && <InfoBanner message="Entregando o pedido já atribuído a esta jornada — cliente e itens vieram pré-carregados." />}

        <View>
          <Label>Cliente cadastrado{kind === "entrega" ? "" : " (opcional)"}</Label>
          <Select value={customerId} onChange={handleCustomerChange} options={customerOptions} disabled={!!assignedOrder} />
        </View>

        {kind === "venda" && !customerId && (
          <View>
            <Label>Nome (consumidor eventual)</Label>
            <TextField value={walkInName} onChangeText={setWalkInName} />
          </View>
        )}

        {selectedCustomer && (
          <View>
            <Label>Documento</Label>
            <TextField value={formatDocument(selectedCustomer.document)} onChangeText={() => {}} editable={false} />
          </View>
        )}

        <View>
          <Label>Endereço</Label>
          <TextField value={address} onChangeText={setAddress} />
        </View>

        <View style={{ gap: spacing(3) }}>
          <Label>Itens</Label>
          {rows.map((r, i) => (
            <View key={i} style={styles.itemRow}>
              <View style={{ flex: 1, gap: spacing(2) }}>
                <Select
                  value={r.productId}
                  onChange={(v) => handleProductChange(i, v)}
                  options={productOptions}
                  placeholder="Produto…"
                  disabled={!!assignedOrder}
                />
                <View style={styles.itemRowCols}>
                  <View style={{ flex: 1 }}>
                    <TextField value={r.quantity} onChangeText={(v) => updateRow(i, { quantity: v })} keyboardType="numeric" placeholder="Qtd." editable={!assignedOrder} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <TextField value={r.unitPrice ? `R$ ${r.unitPrice}` : ""} onChangeText={() => {}} editable={false} placeholder="Preço unit." />
                  </View>
                  {!assignedOrder && (
                    <Pressable style={styles.removeBtn} onPress={() => removeRow(i)}>
                      <Text style={styles.removeBtnText}>Remover</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            </View>
          ))}
          {!assignedOrder && <Button title="+ Adicionar item" variant="ghost" onPress={addRow} />}
        </View>

        <View style={[styles.divider, { gap: spacing(3) }]}>
          <Label>Cascos recolhidos do cliente (úteis e/ou não úteis)</Label>
          {containerRows.map((r, i) => (
            <View key={i} style={{ gap: spacing(2) }}>
              <Select
                value={r.containerTypeId}
                onChange={(v) => updateContainerRow(i, { containerTypeId: v })}
                options={containerOptions}
                placeholder="Tipo do casco…"
              />
              <View style={styles.itemRowCols}>
                <View style={{ flex: 1 }}>
                  <TextField value={r.quantity} onChangeText={(v) => updateContainerRow(i, { quantity: v })} keyboardType="numeric" placeholder="Qtd." />
                </View>
                <Pressable style={styles.removeBtn} onPress={() => removeContainerRow(i)}>
                  <Text style={styles.removeBtnText}>Remover</Text>
                </Pressable>
              </View>
            </View>
          ))}
          <Button title="+ Adicionar casco" variant="ghost" onPress={addContainerRow} />
          {missingUnits > 0 && (
            <View style={styles.warnBanner}>
              <Text style={styles.warnText}>
                Faltam {missingUnits} casco(s) para bater com a quantidade vendida — cobrança de R$ {depositCharge.toFixed(2)} adicionada ao total do pedido.
              </Text>
            </View>
          )}
        </View>

        <View style={[styles.divider, { gap: spacing(3) }]}>
          <View>
            <Label>Forma de pagamento</Label>
            <Select value={method} onChange={(v) => setMethod(v as PaymentInput["method"])} options={paymentMethods} />
          </View>
          <View>
            <Label>Valor total do pedido (R$){depositCharge > 0 ? ` — inclui R$${depositCharge.toFixed(2)} de casco` : ""}</Label>
            <TextField value={total.toFixed(2)} onChangeText={() => {}} editable={false} />
          </View>
          <View>
            <Label>Valor recebido (R$)</Label>
            <TextField value={amount} onChangeText={setAmount} keyboardType="decimal-pad" />
          </View>
          {amount !== "" && Number(amount) !== total && (
            <View>
              <Label>Motivo da divergência (obrigatório)</Label>
              <TextField value={divergenceReason} onChangeText={setDivergenceReason} />
            </View>
          )}
        </View>

        {error && <ErrorBanner message={error} />}

        <View style={{ flexDirection: "row", gap: spacing(3) }}>
          <View style={{ flex: 1 }}>
            <Button title={submitting ? "Salvando…" : "Confirmar"} onPress={handleSubmit} disabled={submitting} loading={submitting} fullWidth />
          </View>
          <View style={{ flex: 1 }}>
            <Button title="Cancelar" variant="ghost" onPress={onCancel} fullWidth />
          </View>
        </View>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  itemRow: { flexDirection: "row" },
  itemRowCols: { flexDirection: "row", gap: spacing(2), alignItems: "center" },
  removeBtn: { paddingHorizontal: spacing(2.5), paddingVertical: spacing(2) },
  removeBtnText: { color: colors.danger, fontSize: 12, fontWeight: "700" },
  divider: { paddingTop: spacing(4), borderTopWidth: 1, borderTopColor: colors.border },
  warnBanner: { backgroundColor: "#FFF7E0", borderWidth: 1, borderColor: "#FDE68A", borderRadius: 8, padding: spacing(2.5) },
  warnText: { fontSize: 11.5, color: "#92700B" },
});
