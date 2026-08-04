// supabase/functions/create-user/index.ts
//
// Cria login (Supabase Auth) + employees + user_profiles numa chamada só, sem o
// admin precisar entrar no Dashboard. Só quem já é administrador/gestor pode chamar.
// Ver ADR-002 (docs/architecture/decisions/ADR-002-cpf-login-synthetic-email.md).
//
// Deploy (roda no Mac do Alcir, precisa da Supabase CLI):
//   supabase functions deploy create-user --project-ref <ref-do-projeto>
//
// A SERVICE_ROLE_KEY é injetada automaticamente pelo runtime do Supabase — nunca
// fica no código nem no repositório.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function cpfToEmail(cpf: string): string {
  return `${cpf.replace(/\D/g, "")}@cpf.farias-agua.internal`;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json({ error: { code: "UNAUTHORIZED_OPERATION", message: "Sem sessão." } }, 401);

    // Cliente com o JWT de quem chamou — respeita RLS, só serve pra identificar o papel do próprio caller.
    const callerClient = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const {
      data: { user: caller },
    } = await callerClient.auth.getUser();
    if (!caller) return json({ error: { code: "UNAUTHORIZED_OPERATION", message: "Sessão inválida." } }, 401);

    const { data: callerProfile } = await callerClient
      .from("user_profiles")
      .select("role")
      .eq("id", caller.id)
      .maybeSingle();

    if (!callerProfile || !["administrador", "gestor_operacional"].includes(callerProfile.role)) {
      return json({ error: { code: "UNAUTHORIZED_OPERATION", message: "Só administrador/gestor cria login." } }, 403);
    }

    const body = await req.json();
    const { name, cpf, phone, role, base_id, password } = body as {
      name?: string;
      cpf?: string;
      phone?: string | null;
      role?: string;
      base_id?: string | null;
      password?: string;
    };

    if (!name || !cpf || !role || !password) {
      return json({ error: { code: "VALIDATION_ERROR", message: "Nome, CPF, papel e senha são obrigatórios." } }, 400);
    }

    const digits = cpf.replace(/\D/g, "");
    if (digits.length !== 11) {
      return json({ error: { code: "VALIDATION_ERROR", message: "CPF inválido." } }, 400);
    }

    // Cliente com Service Role — só a partir daqui temos privilégio de admin de auth.
    const adminClient = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email: cpfToEmail(digits),
      password,
      email_confirm: true,
    });
    if (createError || !created.user) {
      return json({ error: { code: "VALIDATION_ERROR", message: createError?.message ?? "Falha ao criar login." } }, 400);
    }

    const { data: employee, error: employeeError } = await adminClient
      .from("employees")
      .insert({ name, cpf: digits, phone: phone || null, role, base_id: base_id || null, active: true })
      .select()
      .single();

    if (employeeError || !employee) {
      // Login já foi criado — desfaz pra não deixar usuário órfão sem employee/profile.
      await adminClient.auth.admin.deleteUser(created.user.id);
      return json({ error: { code: "VALIDATION_ERROR", message: employeeError?.message ?? "Falha ao criar funcionário." } }, 400);
    }

    const { error: profileError } = await adminClient.from("user_profiles").insert({
      id: created.user.id,
      employee_id: employee.id,
      cpf: digits,
      role,
      base_id: base_id || null,
      active: true,
    });

    if (profileError) {
      await adminClient.auth.admin.deleteUser(created.user.id);
      await adminClient.from("employees").delete().eq("id", employee.id);
      return json({ error: { code: "VALIDATION_ERROR", message: profileError.message } }, 400);
    }

    return json({ data: { employee_id: employee.id, auth_user_id: created.user.id } }, 201);
  } catch (e) {
    return json({ error: { code: "ERROR", message: (e as Error).message } }, 500);
  }
});
