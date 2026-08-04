import { useState } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import { useAuth } from "../contexts/AuthContext";
import { roleLabels, roleTone } from "../lib/roles";

const titles: Record<string, string> = {
  "/": "Dashboard",
  "/produtos": "Produtos",
  "/estoque": "Estoque",
  "/compras": "Compras",
  "/parceiros": "Parceiros de negócio",
  "/vendas": "Vendas",
  "/frota": "Filiais & Frota",
  "/usuarios": "Usuários",
  "/jornada": "Jornada",
};

export default function Layout() {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const { profile } = useAuth();

  const userName = profile?.employee_name || "Usuário";
  const roleLabel = profile ? roleLabels[profile.role] : "—";
  const tone = profile ? roleTone[profile.role] : "neutral";

  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} role={profile?.role} />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          title={titles[pathname] ?? "Farias Água"}
          userName={userName}
          roleLabel={roleLabel}
          roleTone={tone}
          onMenuClick={() => setMenuOpen(true)}
        />
        <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-4 sm:py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
