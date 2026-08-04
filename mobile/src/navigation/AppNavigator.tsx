import { View, Text, StyleSheet, ActivityIndicator, Pressable } from "react-native";
import { NavigationContainer } from "@react-navigation/native";
import { useAuth } from "../contexts/AuthContext";
import { logout } from "../lib/auth";
import LoginScreen from "../screens/LoginScreen";
import JourneyScreen from "../screens/JourneyScreen";
import { colors, spacing } from "../theme";

export default function AppNavigator() {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.navy} />
      </View>
    );
  }

  if (!session || !profile) {
    return (
      <NavigationContainer>
        <LoginScreen />
      </NavigationContainer>
    );
  }

  if (profile.role !== "entregador") {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Perfil não suportado neste app</Text>
        <Text style={styles.subtitle}>
          Esta versão do app é exclusiva para entregadores. Fale com o gestor operacional se acha que isso é um engano.
        </Text>
        <Pressable style={styles.logoutBtn} onPress={() => logout()}>
          <Text style={styles.logoutText}>Sair</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <NavigationContainer>
      <JourneyScreen />
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.bg, padding: spacing(6) },
  title: { fontSize: 16, fontWeight: "700", color: colors.navyDark, textAlign: "center", marginBottom: spacing(2) },
  subtitle: { fontSize: 13, color: colors.textMuted, textAlign: "center", marginBottom: spacing(5) },
  logoutBtn: { paddingVertical: spacing(2.5), paddingHorizontal: spacing(5), backgroundColor: colors.navy, borderRadius: 8 },
  logoutText: { color: colors.white, fontWeight: "700" },
});
