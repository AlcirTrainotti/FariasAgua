import { useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";

export default function Login() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-navy-dark via-navy to-brand-greenDark px-4">
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-soft p-9">
        <div className="flex flex-col items-center text-center mb-7">
          <img src="/logo.png" alt="Farias Água" className="h-14 w-14 rounded-xl object-contain mb-3" />
          <h1 className="text-[17px] font-display font-semibold text-navy-dark">Sistema de Gestão — Farias Água</h1>
          <p className="text-xs text-slate-500 mt-1.5">Acesso restrito. Entre com seu usuário individual.</p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            navigate("/");
          }}
        >
          <div>
            <label className="label">Usuário / E-mail</label>
            <input className="input" type="text" placeholder="seu.nome@fariasgas.com.br" />
          </div>
          <div>
            <label className="label">Senha</label>
            <input className="input" type="password" placeholder="••••••••" />
          </div>
          <button type="submit" className="btn-primary w-full mt-1">
            Entrar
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
