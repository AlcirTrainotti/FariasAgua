import Badge from "./ui/Badge";

const roleTone = {
  Administrador: "info",
  Gestor: "success",
  Entregador: "warning",
} as const;

export default function Topbar({ title, userName, role }: { title: string; userName: string; role: "Administrador" | "Gestor" | "Entregador" }) {
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="h-16 flex items-center justify-between px-8 border-b border-slate-200 bg-white">
      <h1 className="text-lg font-display font-semibold text-navy-dark">{title}</h1>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-[13px] font-semibold text-ink leading-tight">{userName}</div>
          <Badge tone={roleTone[role]}>{role}</Badge>
        </div>
        <div className="h-9 w-9 rounded-full bg-brand-green text-white flex items-center justify-center text-[12.5px] font-display font-semibold">
          {initials}
        </div>
      </div>
    </header>
  );
}
