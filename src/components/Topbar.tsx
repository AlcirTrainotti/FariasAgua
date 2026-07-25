import { Menu } from "lucide-react";
import Badge from "./ui/Badge";

const roleTone = {
  Administrador: "info",
  Gestor: "success",
  Entregador: "warning",
} as const;

export default function Topbar({
  title,
  userName,
  role,
  onMenuClick,
}: {
  title: string;
  userName: string;
  role: "Administrador" | "Gestor" | "Entregador";
  onMenuClick: () => void;
}) {
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="h-16 flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 border-b border-slate-200 bg-white shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onMenuClick}
          className="lg:hidden -ml-1 h-9 w-9 shrink-0 flex items-center justify-center rounded-lg text-navy-dark hover:bg-slate-100"
          aria-label="Abrir menu"
        >
          <Menu size={20} />
        </button>
        <h1 className="text-base sm:text-lg font-display font-semibold text-navy-dark truncate">{title}</h1>
      </div>
      <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
        <div className="text-right hidden sm:block">
          <div className="text-[13px] font-semibold text-ink leading-tight">{userName}</div>
          <Badge tone={roleTone[role]}>{role}</Badge>
        </div>
        <div className="h-9 w-9 shrink-0 rounded-full bg-brand-green text-white flex items-center justify-center text-[12.5px] font-display font-semibold">
          {initials}
        </div>
      </div>
    </header>
  );
}
