import { useState } from "react";
import { Plus, ImagePlus, X } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { produtos } from "@/data/mock";

export default function Produtos() {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-display font-semibold text-navy-dark">Cadastro de produtos</h2>
          <p className="text-xs text-slate-500 mt-0.5">Configure as características de cada tipo de água vendida e controlada.</p>
        </div>
        <button className="btn-primary self-start" onClick={() => setOpen(true)}>
          <Plus size={16} /> Novo produto
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {produtos.map((p) => (
          <Card key={p.nome} className="p-0 overflow-hidden">
            <div className="h-32 bg-navy-light overflow-hidden">
              <img src={p.imagem} alt={p.nome} className="h-full w-full object-cover" loading="lazy" />
            </div>
            <div className="p-4">
              <div className="font-semibold text-[13.5px] text-ink">{p.nome}</div>
              <div className="text-[11.5px] text-slate-500 mt-1">{p.meta}</div>
              <div className="font-display font-bold text-brand-greenDark text-[15px] mt-2.5">{p.preco}</div>
            </div>
          </Card>
        ))}
        <button
          onClick={() => setOpen(true)}
          className="rounded-xl2 border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-400 hover:border-navy/30 hover:text-navy transition-colors min-h-[168px]"
        >
          <Plus size={20} />
          <span className="text-[12.5px] font-medium">Adicionar produto</span>
        </button>
      </div>

      {open && (
        <div className="fixed inset-0 z-50 bg-navy-dark/50 flex items-center justify-center p-5" onClick={() => setOpen(false)}>
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-5 sm:p-7" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between mb-1">
              <h3 className="font-display font-semibold text-navy-dark text-[15px]">Novo produto</h3>
              <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-5">Cadastre as características do produto de água a ser vendido e controlado.</p>

            <div className="mb-4">
              <label className="label">Foto do produto</label>
              <div className="border-2 border-dashed border-slate-200 rounded-xl h-32 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                <ImagePlus size={22} />
                Arraste uma foto ou clique para enviar
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
              <Field label="Nome do produto" placeholder="Ex.: Garrafão 20L Retornável" />
              <SelectField label="Categoria" options={["Água retornável (casco)", "Água descartável", "Gelo", "Acessório"]} />
              <SelectField label="Volume" options={["20 L", "10 L", "5 L", "1.500 ml", "510 ml"]} />
              <SelectField label="Tipo de embalagem" options={["Garrafão retornável", "Galão descartável", "Fardo / pack", "Saco"]} />
              <SelectField label="Material do casco" options={["Policarbonato", "PET", "Não se aplica"]} />
              <SelectField label="Exige caução de casco?" options={["Sim", "Não"]} />
              <Field label="Valor da caução" placeholder="R$ 20,00" />
              <Field label="Preço de venda" placeholder="R$ 12,00" />
              <Field label="Preço de custo médio" placeholder="R$ 7,80" />
              <Field label="Estoque mínimo (alerta)" placeholder="100" />
              <SelectField label="Fornecedor padrão" options={["Lind'água da Serra"]} />
              <Field label="Código / SKU" placeholder="GAR20-RET" />
            </div>

            <button className="btn-primary w-full mt-6" onClick={() => setOpen(false)}>
              Salvar produto
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Field({ label, placeholder }: { label: string; placeholder: string }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" placeholder={placeholder} />
    </div>
  );
}

function SelectField({ label, options }: { label: string; options: string[] }) {
  return (
    <div>
      <label className="label">{label}</label>
      <select className="input">
        {options.map((o) => (
          <option key={o}>{o}</option>
        ))}
      </select>
    </div>
  );
}
