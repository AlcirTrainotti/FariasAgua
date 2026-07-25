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
  X,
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

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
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
          {items.map(({ to, label, icon: Icon, end }) => (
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
        <button className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13px] font-medium text-slate-400 hover:text-white hover:bg-white/5 transition-colors">
          <LogOut size={16} />
          Sair do sistema
        </button>
      </aside>
    </>
  );
}
