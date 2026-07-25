import { Outlet, useLocation } from "react-router-dom";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const titles: Record<string, string> = {
  "/": "Dashboard",
  "/produtos": "Produtos",
  "/estoque": "Estoque",
  "/compras": "Compras",
  "/parceiros": "Parceiros de negócio",
  "/vendas": "Vendas",
  "/frota": "Filiais & Frota",
  "/usuarios": "Usuários",
};

export default function Layout() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen bg-surface">
      <Sidebar />
      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar title={titles[pathname] ?? "Farias Água"} userName="Alcir Trainotti" role="Administrador" />
        <main className="flex-1 px-8 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
