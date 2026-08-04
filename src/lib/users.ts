import { supabase } from "./supabase";

export interface CreateUserInput {
  name: string;
  cpf: string;
  phone?: string;
  role: string;
  base_id?: string | null;
  password: string;
}

/** Chama a Edge Function create-user (service role) — cria login + employee + user_profile numa vez. */
export async function createUserWithLogin(input: CreateUserInput): Promise<void> {
  const { data, error } = await supabase.functions.invoke("create-user", { body: input });
  if (error) throw error;
  if (data?.error) throw new Error(data.error.message);
}
