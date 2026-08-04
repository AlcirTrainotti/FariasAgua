import { supabase } from "./supabase";
import type { UserProfile } from "../types/database";

/** Mantém em sincronia com login_email_for_cpf() na migração 0011_auth_functions.sql. */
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

/**
 * Fluxo de login por CPF (RF-AUT-001/002/003):
 * 1. Verifica bloqueio via RPC (sem sessão prévia).
 * 2. Autentica no Supabase Auth usando o e-mail sintético do CPF.
 * 3. Registra sucesso/falha via RPC para manter o contador de tentativas.
 */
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

  await supabase.rpc("register_login_success", { p_device: navigator.userAgent.slice(0, 120) });
  return { ok: true };
}

export async function logout(): Promise<void> {
  await supabase.auth.signOut();
}

export type ProfileWithEmployee = UserProfile & {
  employee_name: string | null;
  employee_phone: string | null;
  employee_photo_url: string | null;
};

export async function fetchOwnProfile(userId: string): Promise<ProfileWithEmployee | null> {
  const { data, error } = await supabase
    .from("user_profiles")
    .select("*, employees(name, phone, photo_url)")
    .eq("id", userId)
    .maybeSingle();
  if (error || !data) return null;
  const { employees, ...profile } = data as UserProfile & {
    employees: { name: string; phone: string | null; photo_url: string | null } | null;
  };
  return {
    ...profile,
    employee_name: employees?.name ?? null,
    employee_phone: employees?.phone ?? null,
    employee_photo_url: employees?.photo_url ?? null,
  };
}
