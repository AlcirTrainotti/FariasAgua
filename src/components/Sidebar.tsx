import { NavLink } from "react-router-dom";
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
} from "lucide-react";

const items = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/produtos", label: "Produtos", icon: Package },
  { to: "/estoque", label: "Estoque", icon: Boxes },
  { to: "/compras", label: "Compras", icon: ShoppingCart },
  { to: "/parceiros", label: "Parceiros (BP)", icon: Handshake },
  { to: "/vendas", label: "Vendas", icon: Droplets },
  { to: "/frota", label: "Filiais & Frota", icon: Truck },
  { to: "/usuarios", label: "Usuários", icon: Users },
];

export default function Sidebar() {
  return (
    <aside className="w-60 shrink-0 bg-navy-dark min-h-screen flex flex-col py-5 px-3">
      <div className="flex items-center gap-2.5 px-2.5 pb-6">
        <img src="/logo.png" alt="Farias Água" className="h-8 w-8 rounded-md bg-white p-1 object-contain" />
        <span className="font-display font-semibold text-white text-[15px] tracking-tight">Farias Água</span>
      </div>

      <nav className="flex-1 flex flex-col gap-0.5">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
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
        className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-300/80 hover:text-white hover:bg-white/5 transition-colors border border-white/10 mb-1"
      >
        <Smartphone size={16} />
        Ver app do entregador
      </NavLink>
      <button className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
        <LogOut size={16} />
        Sair do sistema
      </button>
    </aside>
  );
}
