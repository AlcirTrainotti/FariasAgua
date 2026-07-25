import { LucideIcon, ArrowUpRight, ArrowDownRight } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  delta?: string;
  trend?: "up" | "down" | "neutral";
  tone?: "default" | "alert";
}

export default function KpiCard({ label, value, icon: Icon, delta, trend = "neutral", tone = "default" }: KpiCardProps) {
  const isAlert = tone === "alert";
  return (
    <div className={`card p-5 ${isAlert ? "border-amber-200 bg-amber-50/40" : ""}`}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</span>
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${isAlert ? "bg-amber-100 text-amber-700" : "bg-navy-light text-navy"}`}>
          <Icon size={16} strokeWidth={2.2} />
        </span>
      </div>
      <div className={`mt-2 font-display text-2xl font-bold ${isAlert ? "text-amber-700" : "text-navy-dark"}`}>{value}</div>
      {delta && (
        <div
          className={`mt-2 inline-flex items-center gap-1 text-xs font-semibold ${
            trend === "up" ? "text-brand-greenDark" : trend === "down" ? "text-rose-600" : "text-slate-500"
          }`}
        >
          {trend === "up" && <ArrowUpRight size={13} />}
          {trend === "down" && <ArrowDownRight size={13} />}
          {delta}
        </div>
      )}
    </div>
  );
}
