import type { StatusFilter as StatusFilterValue } from "@/lib/stock";

const options: { value: StatusFilterValue; label: string }[] = [
  { value: "ativos", label: "Ativos" },
  { value: "inativos", label: "Inativos" },
  { value: "todos", label: "Todos" },
];

/** Segmented control Ativos/Inativos/Todos — reutilizado em Usuários, Frota e Parceiros.
 * Registros nunca são apagados (RN-025); este filtro só controla o que aparece na lista. */
export default function StatusFilter({
  value,
  onChange,
}: {
  value: StatusFilterValue;
  onChange: (v: StatusFilterValue) => void;
}) {
  return (
    <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[12.5px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={`px-3 py-1.5 rounded-md font-medium transition-colors ${
            value === o.value ? "bg-white text-navy-dark shadow-sm" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
