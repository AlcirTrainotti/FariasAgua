import { useState } from "react";
import { View, Text, Image, StyleSheet, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { loginWithCpf } from "../lib/auth";
import { Label, TextField, Button, ErrorBanner } from "../components/ui";
import { colors, spacing } from "../theme";

export default function LoginScreen() {
  const [cpf, setCpf] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    setLoading(true);
    const result = await loginWithCpf(cpf, password);
    setLoading(false);
    if (!result.ok) {
      setError(result.error ?? "Não foi possível entrar.");
    }
    // Sucesso: AuthContext detecta a sessão via onAuthStateChange e o
    // navigator troca de tela sozinho.
  }

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Image source={require("../../assets/icon.png")} style={styles.logo} resizeMode="contain" />
          <Text style={styles.title}>Farias Água</Text>
          <Text style={styles.subtitle}>Área do entregador</Text>
        </View>

        <View style={styles.form}>
          <View>
            <Label>CPF</Label>
            <TextField value={cpf} onChangeText={setCpf} placeholder="000.000.000-00" keyboardType="numeric" />
          </View>
          <View>
            <Label>Senha</Label>
            <TextField value={password} onChangeText={setPassword} placeholder="••••••••" secureTextEntry />
          </View>
          {error && <ErrorBanner message={error} />}
          <Button title={loading ? "Entrando…" : "Entrar"} onPress={handleSubmit} loading={loading} disabled={!cpf || !password} fullWidth />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.bg },
  container: { flexGrow: 1, justifyContent: "center", padding: spacing(6) },
  header: { alignItems: "center", marginBottom: spacing(8) },
  logo: { width: 72, height: 72, borderRadius: 16, marginBottom: spacing(3) },
  title: { fontSize: 22, fontWeight: "800", color: colors.navyDark },
  subtitle: { fontSize: 13, color: colors.textMuted, marginTop: 2 },
  form: { gap: spacing(4) },
});
