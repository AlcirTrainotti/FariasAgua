import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  Boxes,
  ShoppingCart,
  Handshake,
  Droplets,
  Truck,
  Users,
  LogOut,
  Smartphone,
  X,
  Route as RouteIcon,
  CircleDot,
} from "lucide-react";
import { logout } from "../lib/auth";
import type { UserRole } from "../types/database";

const backOffice: UserRole[] = [
  "administrador",
  "gestor_operacional",
  "atendente_vendedor",
  "estoquista",
  "financeiro",
  "auditor",
];

const items: {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  end?: boolean;
  allow: UserRole[];
}[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true, allow: [...backOffice, "entregador"] },
  { to: "/jornada", label: "Jornada", icon: RouteIcon, allow: ["entregador", "administrador", "gestor_operacional"] },
  { to: "/produtos", label: "Produtos", icon: Package, allow: backOffice },
  { to: "/cascos", label: "Tipos de casco", icon: CircleDot, allow: backOffice },
  { to: "/estoque", label: "Estoque", icon: Boxes, allow: backOffice },
  { to: "/compras", label: "Compras", icon: ShoppingCart, allow: backOffice },
  { to: "/parceiros", label: "Parceiros de negócio", icon: Handshake, allow: backOffice },
  { to: "/vendas", label: "Vendas", icon: Droplets, allow: backOffice },
  { to: "/frota", label: "Filiais & Frota", icon: Truck, allow: backOffice },
  { to: "/usuarios", label: "Usuários", icon: Users, allow: ["administrador", "gestor_operacional"] },
];

export default function Sidebar({
  open,
  onClose,
  role,
}: {
  open: boolean;
  onClose: () => void;
  role?: UserRole;
}) {
  const navigate = useNavigate();
  const visibleItems = role ? items.filter((i) => i.allow.includes(role)) : items;

  async function handleLogout() {
    await logout();
    navigate("/login", { replace: true });
  }

  return (
    <>
      {/* Backdrop — só no mobile, quando o menu está aberto */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-navy-dark/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 shrink-0 bg-navy-dark flex flex-col py-5 px-3 transition-transform duration-200 ease-out
          lg:static lg:z-auto lg:w-60 lg:translate-x-0
          ${open ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between px-2.5 pb-6">
          <div className="flex items-center gap-2.5">
            <img src="/logo.png" alt="Farias Água" className="h-8 w-8 rounded-md bg-white p-1 object-contain" />
            <span className="font-display font-semibold text-white text-[15px] tracking-tight">Farias Água</span>
          </div>
          <button onClick={onClose} className="text-slate-300 hover:text-white lg:hidden" aria-label="Fechar menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 flex flex-col gap-0.5 overflow-y-auto">
          {visibleItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] font-medium transition-colors ${
                  isActive
                    ? "bg-white/10 text-white"
                    : "text-slate-300/80 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              <Icon size={17} strokeWidth={2} />
              {label}
            </NavLink>
          ))}
        </nav>

        <NavLink
          to="/mobile"
          onClick={onClose}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-300/80 hover:text-white hover:bg-white/5 transition-colors border border-white/10 mb-1"
        >
          <Smartphone size={16} />
          Ver app do entregador
        </NavLink>
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
        >
          <LogOut size={16} />
          Sair do sistema
        </button>
      </aside>
    </>
  );
}
