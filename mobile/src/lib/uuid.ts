import * as Crypto from "expo-crypto";

// Hermes (motor JS do React Native) não expõe crypto.randomUUID() nativamente
// como os navegadores — usamos expo-crypto no lugar do crypto.randomUUID()
// usado no app web (ver src/lib/*.ts do app web para o equivalente).
export function randomUUID(): string {
  return Crypto.randomUUID();
}
