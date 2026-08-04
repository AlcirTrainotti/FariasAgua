import { useState } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { Card, CardHeader, Label, TextField, Button, ErrorBanner } from "../../components/ui";
import { journeyApi, extractErrorCode } from "../../lib/journey";
import type { Journey } from "../../types/database";
import { colors, spacing } from "../../theme";

function Checkbox({ label, checked, onToggle }: { label: string; checked: boolean; onToggle: () => void }) {
  return (
    <Pressable style={styles.checkboxRow} onPress={onToggle}>
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>{checked && <Text style={styles.checkboxMark}>✓</Text>}</View>
      <Text style={styles.checkboxLabel}>{label}</Text>
    </Pressable>
  );
}

export default function ClosingForm({ journey, onDone, onCancel }: { journey: Journey; onDone: () => void; onCancel: () => void }) {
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

  const hasDivergence = !stockOk || !containersOk || !paymentsOk;

  return (
    <Card>
      <CardHeader title="Fechar jornada" subtitle="Confira carga, cascos e recebimentos antes de enviar para aprovação." />
      <View style={{ gap: spacing(4) }}>
        <View>
          <Label>Quilometragem final</Label>
          <TextField value={odometerEnd} onChangeText={setOdometerEnd} keyboardType="numeric" />
        </View>
        <View style={{ gap: spacing(2.5) }}>
          <Checkbox label="Estoque conferido sem divergência" checked={stockOk} onToggle={() => setStockOk(!stockOk)} />
          <Checkbox label="Cascos conferidos sem divergência" checked={containersOk} onToggle={() => setContainersOk(!containersOk)} />
          <Checkbox label="Recebimentos conferidos sem divergência" checked={paymentsOk} onToggle={() => setPaymentsOk(!paymentsOk)} />
        </View>
        {hasDivergence && (
          <View>
            <Label>Justificativa da divergência (obrigatório)</Label>
            <TextField value={notes} onChangeText={setNotes} multiline />
          </View>
        )}
        {error && <ErrorBanner message={error} />}
        <View style={{ flexDirection: "row", gap: spacing(3) }}>
          <View style={{ flex: 1 }}>
            <Button title={submitting ? "Enviando…" : "Enviar para aprovação"} onPress={handleSubmit} disabled={submitting || !odometerEnd} loading={submitting} fullWidth />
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
  checkboxRow: { flexDirection: "row", alignItems: "center", gap: spacing(2.5) },
  checkbox: { width: 20, height: 20, borderRadius: 5, borderWidth: 1.5, borderColor: colors.border, alignItems: "center", justifyContent: "center" },
  checkboxChecked: { backgroundColor: colors.navy, borderColor: colors.navy },
  checkboxMark: { color: colors.white, fontSize: 12, fontWeight: "800" },
  checkboxLabel: { fontSize: 13.5, color: colors.text },
});
