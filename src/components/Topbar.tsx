import { useState } from "react";
import { Menu } from "lucide-react";
import Badge from "./ui/Badge";
import ProfileMenu from "./ProfileMenu";
import { useAuth } from "@/contexts/AuthContext";

export default function Topbar({
  title,
  userName,
  roleLabel,
  roleTone = "info",
  onMenuClick,
}: {
  title: string;
  userName: string;
  roleLabel: string;
  roleTone?: "neutral" | "success" | "danger" | "warning" | "info";
  onMenuClick: () => void;
}) {
  const { profile } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);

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
          <Badge tone={roleTone}>{roleLabel}</Badge>
        </div>
        <button
          onClick={() => setProfileOpen(true)}
          className="h-9 w-9 shrink-0 rounded-full bg-brand-green text-white flex items-center justify-center text-[12.5px] font-display font-semibold overflow-hidden hover:brightness-95 transition"
          aria-label="Meu perfil"
        >
          {profile?.employee_photo_url ? (
            <img src={profile.employee_photo_url} alt="" className="h-full w-full object-cover" />
          ) : (
            initials
          )}
        </button>
      </div>
      {profileOpen && <ProfileMenu onClose={() => setProfileOpen(false)} />}
    </header>
  );
}
