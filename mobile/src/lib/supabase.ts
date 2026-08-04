import "react-native-url-polyfill/auto";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import Constants from "expo-constants";

// Em dev (Expo Go / expo start), variáveis EXPO_PUBLIC_* ficam em process.env.
// Em build nativo (EAS), também — mas mantemos o fallback via app.json > extra
// para cobrir o caso de o bundler não injetar em tempo de build.
const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, string | undefined>;

const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? extra.supabaseUrl;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? extra.supabaseAnonKey;

if (!url || !anonKey) {
  console.warn(
    "EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY não configuradas. Copie .env.example para .env.local."
  );
}

export const supabase = createClient(url ?? "", anonKey ?? "", {
  auth: {
    storage: AsyncStorage,
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: false,
  },
});
