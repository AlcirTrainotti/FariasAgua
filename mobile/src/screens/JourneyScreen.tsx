import { useCallback, useEffect, useState } from "react";
import { View, Text, ScrollView, Pressable, ActivityIndicator, RefreshControl, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "../lib/supabase";
import { logout } from "../lib/auth";
import { useAuth } from "../contexts/AuthContext";
import OpenJourneyForm from "./journey/OpenJourneyForm";
import ActiveJourneyPanel from "./journey/ActiveJourneyPanel";
import type { Journey, Vehicle } from "../types/database";
import { colors, spacing } from "../theme";

export default function JourneyScreen() {
  const { profile } = useAuth();
  const employeeId = profile?.employee_id ?? null;
  const baseId = profile?.base_id ?? null;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [journey, setJourney] = useState<Journey | null>(null);
  const [queuedJourney, setQueuedJourney] = useState<Journey | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);

  const load = useCallback(async () => {
    if (!employeeId) return;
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
      const [{ data: v }, { data: queued }] = await Promise.all([
        supabase.from("vehicles").select("*").eq("status", "disponivel").eq("active", true).eq("base_id", baseId ?? ""),
        supabase.from("journeys").select("*").eq("driver_employee_id", employeeId).eq("status", "fila").maybeSingle(),
      ]);
      setVehicles((v as Vehicle[]) ?? []);
      setQueuedJourney((queued as Journey) ?? null);
    }
  }, [employeeId, baseId]);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
  }, [load]);

  async function handleRefresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <SafeAreaView style={styles.flex} edges={["top"]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>{profile?.employee?.name ?? "Entregador"}</Text>
          <Text style={styles.headerSubtitle}>Farias Água</Text>
        </View>
        <Pressable onPress={() => logout()} style={styles.logoutBtn}>
          <Text style={styles.logoutText}>Sair</Text>
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.navy} />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={colors.navy} />}
        >
          {journey ? (
            <ActiveJourneyPanel journey={journey} onChange={load} />
          ) : (
            <OpenJourneyForm vehicles={vehicles} queuedJourney={queuedJourney} onOpened={load} />
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing(5),
    paddingVertical: spacing(4),
    backgroundColor: colors.navyDark,
  },
  headerTitle: { fontSize: 15, fontWeight: "800", color: colors.white },
  headerSubtitle: { fontSize: 11, color: "rgba(255,255,255,0.65)", marginTop: 1 },
  logoutBtn: { paddingHorizontal: spacing(3), paddingVertical: spacing(2) },
  logoutText: { fontSize: 12.5, fontWeight: "700", color: "rgba(255,255,255,0.85)" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scrollContent: { padding: spacing(4), gap: spacing(4) },
});
