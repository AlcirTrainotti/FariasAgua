import * as Device from "expo-device";
import { supabase } from "./supabase";
import type { Employee, UserProfile } from "../types/database";

/** Mantém em sincronia com login_email_for_cpf() na migração 0011_auth_functions.sql
 * e com src/lib/auth.ts do app web. */
export function cpfToEmail(cpf: string): string {
  return `${onlyDigits(cpf)}@cpf.farias-agua.internal`;
}

export function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export interface LoginResult {
  ok: boolean;
  error?: string;
  lockedUntil?: string;
}

export async function loginWithCpf(cpf: string, password: string): Promise<LoginResult> {
  const digits = onlyDigits(cpf);
  if (digits.length !== 11) {
    return { ok: false, error: "Informe um CPF válido (11 dígitos)." };
  }

  const { data: gate, error: gateError } = await supabase
    .rpc("check_login_allowed", { p_cpf: digits })
    .single<{ allowed: boolean; locked_until: string | null }>();

  if (gateError) {
    return { ok: false, error: "Não foi possível validar o acesso. Tente novamente." };
  }
  if (gate && !gate.allowed) {
    return {
      ok: false,
      error: "Usuário temporariamente bloqueado por tentativas inválidas.",
      lockedUntil: gate.locked_until ?? undefined,
    };
  }

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: cpfToEmail(digits),
    password,
  });

  if (signInError) {
    await supabase.rpc("register_login_failure", { p_cpf: digits });
    return { ok: false, error: "CPF ou senha inválidos." };
  }

  // navigator.userAgent não existe em React Native — usamos modelo/OS do device
  // como identificador (mesma finalidade: rastrear de onde veio o login).
  const device = `${Device.modelName ?? "device"} · ${Device.osName ?? ""} ${Device.osVersion ?? ""}`.slice(0, 120);
  await supabase.rpc("register_login_success", { p_device: device });
  return { ok: true };
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut();
}

export interface ProfileWithEmployee extends UserProfile {
  employee: Pick<Employee, "name" | "phone" | "photo_url"> | null;
}

export async function fetchOwnProfile(userId: string): Promise<ProfileWithEmployee | null> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("*, employee:employees(name, phone, photo_url)")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  return data as unknown as ProfileWithEmployee;
}
