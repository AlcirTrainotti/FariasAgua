import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import type { UserRole } from "../types/database";

/**
 * Bloqueia acesso a rotas administrativas sem sessão válida e perfil ativo.
 * `allow` restringe por papel quando informado (ex.: telas exclusivas de gestor).
 */
export default function ProtectedRoute({ allow }: { allow?: UserRole[] }) {
  const { session, profile, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-slate-500">
        Carregando…
      </div>
    );
  }

  if (!session) {
    return <Navigate to="/login" replace />;
  }

  if (profile && !profile.active) {
    return <Navigate to="/login" replace state={{ reason: "inactive" }} />;
  }

  if (allow && profile && !allow.includes(profile.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
