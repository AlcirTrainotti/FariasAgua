import { useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { ShieldCheck, AlertCircle } from "lucide-react";
import { loginWithCpf } from "../lib/auth";
import { useAuth } from "../contexts/AuthContext";

function formatCpf(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11);
  return digits
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d{1,2})$/, "$1-$2");
}

export default function Login() {
  const navigate = useNavigate();
  const { session, loading: sessionLoading } = useAuth();
  const [cpf, setCpf] = useState("");
  const [senha, setSenha] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Já autenticado: não mostrar a tela de login de novo.
  if (!sessionLoading && session) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const result = await loginWithCpf(cpf, senha);
      if (!result.ok) {
        setError(result.error ?? "Não foi possível entrar.");
        return;
      }
      navigate("/");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-navy-dark via-navy to-brand-greenDark px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-soft p-9">
        <div className="flex flex-col items-center text-center mb-7">
          <img src="/logo.png" alt="Farias Água" className="h-14 w-14 rounded-xl object-contain mb-3" />
          <h1 className="text-[17px] font-display font-semibold text-navy-dark">Sistema de Gestão — Farias Água</h1>
          <p className="text-xs text-slate-500 mt-1.5">Acesso restrito. Entre com seu usuário individual.</p>
        </div>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="label" htmlFor="cpf">CPF</label>
            <input
              id="cpf"
              className="input"
              type="text"
              inputMode="numeric"
              placeholder="000.000.000-00"
              value={cpf}
              onChange={(e) => setCpf(formatCpf(e.target.value))}
              autoComplete="username"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="senha">Senha</label>
            <input
              id="senha"
              className="input"
              type="password"
              placeholder="••••••••"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              autoComplete="current-password"
              required
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-100 px-3 py-2.5 text-xs text-red-700">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="btn-primary w-full mt-1" disabled={submitting}>
            {submitting ? "Entrando…" : "Entrar"}
          </button>
        </form>

        <div className="flex items-center gap-1.5 justify-center mt-6 text-[11px] text-slate-400">
          <ShieldCheck size={13} />
          Autenticação individual por perfil de acesso
        </div>
      </div>
    </div>
  );
}
