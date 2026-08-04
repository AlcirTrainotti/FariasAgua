import { useState } from "react";
import { View } from "react-native";
import { Card, CardHeader, Label, Select, TextField, Button, ErrorBanner, InfoBanner } from "../../components/ui";
import { journeyApi, extractErrorCode } from "../../lib/journey";
import type { Vehicle, Journey } from "../../types/database";
import { spacing } from "../../theme";

export default function OpenJourneyForm({
  vehicles,
  queuedJourney,
  onOpened,
}: {
  vehicles: Vehicle[];
  queuedJourney: Journey | null;
  onOpened: () => void;
}) {
  const [vehicleId, setVehicleId] = useState("");
  const [odometer, setOdometer] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
    <Card>
      <CardHeader title="Abrir jornada" subtitle="Selecione o veículo do dia e confira a quilometragem." />
      <View style={{ gap: spacing(4) }}>
        {queuedJourney && (
          <InfoBanner message="Você já tem uma jornada te esperando — só falta escolher o veículo para começar." />
        )}
        {vehicles.length === 0 ? (
          <ErrorBanner message="Nenhum veículo disponível na sua base no momento." />
        ) : (
          <>
            <View>
              <Label>Veículo</Label>
              <Select
                value={vehicleId}
                onChange={setVehicleId}
                options={vehicles.map((v) => ({ value: v.id, label: `${v.plate}${v.model ? " — " + v.model : ""}` }))}
              />
            </View>
            <View>
              <Label>Quilometragem inicial</Label>
              <TextField value={odometer} onChangeText={setOdometer} keyboardType="numeric" placeholder="0" />
            </View>
            {error && <ErrorBanner message={error} />}
            <Button
              title={submitting ? "Abrindo…" : "Abrir jornada"}
              onPress={handleSubmit}
              disabled={submitting || !vehicleId || !odometer}
              loading={submitting}
              fullWidth
            />
          </>
        )}
      </View>
    </Card>
  );
}
