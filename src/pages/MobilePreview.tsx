import { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  AlertTriangle,
  Truck,
  Bike,
  Minus,
  Plus,
  Mic,
  CheckCircle2,
  PartyPopper,
  ClipboardCheck,
  MapPin,
  Pencil,
  RotateCcw,
} from "lucide-react";
import { produtos } from "@/data/mock";

const steps = [
  "Login",
  "Pendência",
  "Carro",
  "Carga",
  "Início",
  "Ouvindo",
  "Confirmar",
  "Sucesso",
  "Fechar dia",
  "Finalizado",
];

const garrafao20 = produtos[0];

export default function MobilePreview() {
  const [step, setStep] = useState(1);
  const [carga, setCarga] = useState({ g20: 40, g10: 15, g5: 10 });
  const [carroSel, setCarroSel] = useState(0);

  const go = (n: number) => setStep(Math.min(Math.max(n, 1), steps.length));

  return (
    <div className="min-h-screen bg-gradient-to-br from-navy-dark via-navy to-brand-greenDark py-6 sm:py-10 px-3 sm:px-4 flex flex-col items-center">
      <div className="w-full max-w-md text-center mb-6">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/70 hover:text-white mb-4">
          <ArrowLeft size={14} /> Voltar ao sistema web
        </Link>
        <h1 className="text-white font-display font-semibold text-lg">App do Entregador — Farias Água</h1>
        <p className="text-white/60 text-xs mt-1.5 max-w-sm mx-auto">
          Pré-visualização do fluxo mobile. Use os atalhos abaixo ou os botões no rodapé do aparelho para navegar.
        </p>
      </div>

      {/* Phone frame */}
      <div className="bg-slate-950 rounded-[2.75rem] p-3 shadow-2xl w-[min(390px,92vw)]">
        <div className="w-[24px] h-[5px] bg-slate-800 rounded-full mx-auto mb-2" />
        <div className="w-full h-[min(720px,72vh)] min-h-[560px] bg-surface rounded-[2rem] overflow-hidden flex flex-col relative">
          <div className="flex justify-between items-center px-6 pt-3 pb-1 text-[11px] font-semibold text-ink shrink-0">
            <span>9:41</span>
            <span>●●● 100%</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {step === 1 && <ScreenLogin onEntrar={() => go(3)} onPendencia={() => go(2)} />}
            {step === 2 && <ScreenPendencia onResolver={() => go(9)} onVoltar={() => go(1)} />}
            {step === 3 && (
              <ScreenCarro selecionado={carroSel} onSelecionar={setCarroSel} onConfirmar={() => go(4)} />
            )}
            {step === 4 && <ScreenCarga carga={carga} setCarga={setCarga} onConfirmar={() => go(5)} />}
            {step === 5 && <ScreenHome carga={carga} onFalar={() => go(6)} onFecharDia={() => go(9)} />}
            {step === 6 && <ScreenOuvindo onContinuar={() => go(7)} />}
            {step === 7 && <ScreenConfirmar onConfirmar={() => go(8)} onCorrigir={() => go(6)} onAjustar={() => go(7)} />}
            {step === 8 && <ScreenSucesso onVoltar={() => go(5)} />}
            {step === 9 && <ScreenFechamento onFinalizar={() => go(10)} />}
            {step === 10 && <ScreenFinalizado onSair={() => go(1)} />}
          </div>

          <div className="flex justify-center gap-1.5 py-2 shrink-0">
            {steps.map((_, i) => (
              <span key={i} className={`h-1.5 rounded-full transition-all ${i + 1 === step ? "w-4 bg-navy" : "w-1.5 bg-slate-200"}`} />
            ))}
          </div>

          <div className="flex gap-2 px-4 pb-4 shrink-0">
            <button onClick={() => go(step - 1)} className="flex-1 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold py-2.5 flex items-center justify-center gap-1">
              <ArrowLeft size={13} /> Voltar
            </button>
            <button onClick={() => go(step + 1)} className="flex-1 rounded-xl bg-navy text-white text-xs font-semibold py-2.5 flex items-center justify-center gap-1">
              Avançar <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2 max-w-lg mt-6">
        {steps.map((label, i) => (
          <button
            key={label}
            onClick={() => go(i + 1)}
            className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors ${
              step === i + 1 ? "bg-white text-navy-dark" : "bg-white/10 text-white/70 hover:bg-white/20"
            }`}
          >
            {i + 1}. {label}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------

function ScreenShell({ children }: { children: React.ReactNode }) {
  return <div className="px-6 pt-4 pb-6 flex flex-col min-h-full">{children}</div>;
}

function ScreenLogin({ onEntrar, onPendencia }: { onEntrar: () => void; onPendencia: () => void }) {
  return (
    <ScreenShell>
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <img src="/logo.png" alt="Farias Água" className="h-14 w-14 rounded-xl object-contain mb-3" />
        <h2 className="font-display font-semibold text-navy-dark text-[17px]">Farias Água</h2>
        <p className="text-xs text-slate-500 mt-1">Entrega em campo</p>

        <div className="w-full mt-7 text-left">
          <label className="label">Motorista</label>
          <select className="input"><option>João P.</option></select>
        </div>
        <div className="w-full mt-3 text-left">
          <label className="label">Senha / PIN</label>
          <input className="input text-center text-lg tracking-[0.5em]" defaultValue="••••" readOnly />
        </div>

        <button onClick={onEntrar} className="btn-primary w-full mt-5">Entrar</button>
        <button onClick={onPendencia} className="btn-ghost w-full mt-2 text-amber-700">
          <AlertTriangle size={14} /> Tenho pendência do dia anterior
        </button>
      </div>
    </ScreenShell>
  );
}

function ScreenPendencia({ onResolver, onVoltar }: { onResolver: () => void; onVoltar: () => void }) {
  return (
    <ScreenShell>
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <span className="h-14 w-14 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mb-4">
          <AlertTriangle size={26} />
        </span>
        <h2 className="font-display font-semibold text-navy-dark text-[16px]">Fechamento pendente</h2>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed">
          Você não finalizou o dia de ontem (23/07). É preciso descarregar o carro e devolver os cascos antes de
          iniciar um novo dia.
        </p>
        <button onClick={onResolver} className="btn-accent w-full mt-6">Finalizar dia anterior agora</button>
        <button onClick={onVoltar} className="btn-ghost w-full mt-2">Voltar</button>
      </div>
    </ScreenShell>
  );
}

const carros = [
  { nome: "Carro 01", sub: "Placa ABC-1D23 · Van baú", icon: Truck },
  { nome: "Carro 02", sub: "Placa QWE-4F56 · Van baú", icon: Truck },
  { nome: "Moto 01", sub: "Placa MOT-9Z12 · Carga leve", icon: Bike },
];

function ScreenCarro({ selecionado, onSelecionar, onConfirmar }: { selecionado: number; onSelecionar: (i: number) => void; onConfirmar: () => void }) {
  return (
    <ScreenShell>
      <div className="flex items-center gap-3 mb-5">
        <span className="h-9 w-9 rounded-full bg-navy text-white flex items-center justify-center text-xs font-display font-semibold">JP</span>
        <div>
          <div className="text-[13px] font-semibold text-navy-dark">Olá, João!</div>
          <div className="text-[11px] text-slate-500">Entregador · Base Joinville</div>
        </div>
      </div>
      <h2 className="text-[15px] font-display font-semibold text-navy-dark">Qual carro você vai usar hoje?</h2>
      <p className="text-xs text-slate-500 mt-1 mb-4">Toque para selecionar</p>

      <div className="space-y-2.5">
        {carros.map((c, i) => (
          <button
            key={c.nome}
            onClick={() => onSelecionar(i)}
            className={`w-full flex items-center gap-3 rounded-xl border-2 p-3.5 text-left transition-colors ${
              selecionado === i ? "border-navy bg-navy-light" : "border-slate-200 bg-white"
            }`}
          >
            <c.icon size={20} className="text-navy/70 shrink-0" />
            <div>
              <div className="text-[13px] font-semibold text-ink">{c.nome}</div>
              <div className="text-[11px] text-slate-500">{c.sub}</div>
            </div>
          </button>
        ))}
      </div>

      <button onClick={onConfirmar} className="btn-primary w-full mt-6">Confirmar carro</button>
    </ScreenShell>
  );
}

type Carga = { g20: number; g10: number; g5: number };

function ScreenCarga({ carga, setCarga, onConfirmar }: { carga: Carga; setCarga: (c: Carga) => void; onConfirmar: () => void }) {
  const rows: { key: keyof Carga; label: string; base: string }[] = [
    { key: "g20", label: "Garrafão 20L", base: "Base: 1.240 disponíveis" },
    { key: "g10", label: "Garrafão 10L", base: "Base: 380 disponíveis" },
    { key: "g5", label: "Galão 5L", base: "Base: 210 disponíveis" },
  ];

  return (
    <ScreenShell>
      <h2 className="text-[15px] font-display font-semibold text-navy-dark">Quanto você vai carregar?</h2>
      <p className="text-xs text-slate-500 mt-1 mb-4">Confirme os produtos retirados da base. Isso vira seu estoque em trânsito.</p>

      <div className="space-y-2.5">
        {rows.map((r) => (
          <div key={r.key} className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3.5 py-3">
            <div>
              <div className="text-[13px] font-semibold text-ink">{r.label}</div>
              <div className="text-[10.5px] text-slate-500">{r.base}</div>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => setCarga({ ...carga, [r.key]: Math.max(0, carga[r.key] - 1) })}
                className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center text-navy"
              >
                <Minus size={13} />
              </button>
              <span className="font-display font-semibold text-sm w-5 text-center">{carga[r.key]}</span>
              <button
                onClick={() => setCarga({ ...carga, [r.key]: carga[r.key] + 1 })}
                className="h-7 w-7 rounded-lg border border-slate-200 flex items-center justify-center text-navy"
              >
                <Plus size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <button onClick={onConfirmar} className="btn-primary w-full mt-6">
        <CheckCircle2 size={16} /> Confirmar carga do carro
      </button>
    </ScreenShell>
  );
}

function ScreenHome({ carga, onFalar, onFecharDia }: { carga: Carga; onFalar: () => void; onFecharDia: () => void }) {
  return (
    <ScreenShell>
      <div className="flex items-center gap-3 mb-5">
        <span className="h-9 w-9 rounded-full bg-navy text-white flex items-center justify-center text-xs font-display font-semibold">JP</span>
        <div>
          <div className="text-[13px] font-semibold text-navy-dark">João P. · Carro 01</div>
          <div className="text-[11px] text-slate-500">Estoque em trânsito</div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <MiniStat label="Garrafão 20L" value={carga.g20} />
        <MiniStat label="Garrafão 10L" value={carga.g10} />
        <MiniStat label="Galão 5L" value={carga.g5} />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center text-center py-6">
        <p className="text-xs text-slate-500 mb-3">Toque no microfone e fale o pedido</p>
        <button onClick={onFalar} className="h-24 w-24 rounded-full bg-brand-green text-white flex items-center justify-center shadow-lg shadow-brand-green/30">
          <Mic size={34} />
        </button>
        <p className="text-[11px] text-slate-400 mt-4 max-w-[220px]">
          Ex.: "Vendi 2 garrafões de 20 litros pro Seu Antônio, recebi 40 reais"
        </p>
      </div>

      <button onClick={onFecharDia} className="btn-secondary w-full">
        <ClipboardCheck size={15} /> Encerrar o dia / Descarregar carro
      </button>
    </ScreenShell>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card p-2.5 text-center">
      <div className="text-[9.5px] font-semibold uppercase text-slate-400">{label}</div>
      <div className="font-display font-bold text-navy-dark text-base mt-0.5">{value}</div>
    </div>
  );
}

function ScreenOuvindo({ onContinuar }: { onContinuar: () => void }) {
  return (
    <ScreenShell>
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <div className="relative mb-5">
          <span className="absolute inset-0 rounded-full bg-brand-green/30 animate-ping" />
          <button className="relative h-24 w-24 rounded-full bg-brand-green text-white flex items-center justify-center">
            <Mic size={34} />
          </button>
        </div>
        <p className="text-xs text-slate-500 mb-4">Ouvindo... pode falar naturalmente</p>
        <div className="bg-navy text-white rounded-2xl px-4 py-3 text-[12.5px] leading-relaxed">
          "Vendi 2 garrafões de 20 litros pro Seu Antônio, recebi 40 reais, aqui perto da praça"
        </div>
        <button onClick={onContinuar} className="btn-primary w-full mt-6">Entendido, continuar</button>
      </div>
    </ScreenShell>
  );
}

function ScreenConfirmar({ onConfirmar, onCorrigir, onAjustar }: { onConfirmar: () => void; onCorrigir: () => void; onAjustar: () => void }) {
  return (
    <ScreenShell>
      <h2 className="text-[15px] font-display font-semibold text-navy-dark">Confere se está certo?</h2>
      <p className="text-xs text-slate-500 mt-2 mb-4 leading-relaxed">
        Entendi: venda de <b className="text-ink">2x Garrafão 20L</b> para <b className="text-ink">Seu Antônio</b>, valor
        recebido <b className="text-ink">R$ 40,00</b>.
      </p>

      <div className="card p-4 flex gap-3 items-center mb-3">
        <img src={garrafao20.imagem} alt={garrafao20.nome} className="h-14 w-14 rounded-lg object-cover shrink-0" />
        <div>
          <div className="text-[13px] font-semibold text-ink">{garrafao20.nome}</div>
          <div className="text-[11px] text-slate-500">Quantidade: 2 unidades</div>
        </div>
      </div>

      <div className="card p-4 space-y-2">
        <Row label="Cliente" value="Seu Antônio" />
        <Row label="Valor de tabela" value="R$ 40,00" />
        <Row label="Valor recebido" value="R$ 40,00" />
        <Row label="Localização" value="Capturada por GPS" icon={<MapPin size={12} className="text-navy/60" />} />
      </div>

      <div className="mt-auto pt-5 space-y-2">
        <button onClick={onConfirmar} className="btn-primary w-full">
          <CheckCircle2 size={16} /> Tá certo, confirmar venda
        </button>
        <button onClick={onCorrigir} className="btn-accent w-full">
          <Mic size={15} /> Corrigir por voz
        </button>
        <button onClick={onAjustar} className="btn-secondary w-full">
          <Pencil size={14} /> Ajustar na tela
        </button>
      </div>
    </ScreenShell>
  );
}

function Row({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
  return (
    <div className="flex justify-between items-center text-[12.5px] py-1 border-b border-slate-50 last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-ink flex items-center gap-1">
        {icon}
        {value}
      </span>
    </div>
  );
}

function ScreenSucesso({ onVoltar }: { onVoltar: () => void }) {
  return (
    <ScreenShell>
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <span className="h-16 w-16 rounded-full bg-brand-green/10 text-brand-greenDark flex items-center justify-center mb-3">
          <PartyPopper size={30} />
        </span>
        <h2 className="font-display font-semibold text-navy-dark text-[17px]">Show de bola, João!</h2>
        <p className="text-xs text-slate-500 mt-1.5">Venda registrada com sucesso. Continue assim!</p>

        <div className="card p-4 w-full mt-5 space-y-2">
          <Row label="Vendas hoje" value="7" />
          <Row label="Total recebido hoje" value="R$ 312,00" />
          <Row label="Estoque restante no carro" value="36 un." />
        </div>

        <button onClick={onVoltar} className="btn-primary w-full mt-6">Voltar para o início</button>
      </div>
    </ScreenShell>
  );
}

function ScreenFechamento({ onFinalizar }: { onFinalizar: () => void }) {
  return (
    <ScreenShell>
      <div className="flex items-center gap-3 mb-5">
        <span className="h-9 w-9 rounded-full bg-navy text-white flex items-center justify-center">
          <ClipboardCheck size={16} />
        </span>
        <div>
          <div className="text-[13px] font-semibold text-navy-dark">Fechando o dia</div>
          <div className="text-[11px] text-slate-500">Descarga do carro na base</div>
        </div>
      </div>

      <p className="text-xs text-slate-500 mb-3">Confira o que sobrou no carro para devolver à base.</p>

      <div className="card p-4 space-y-2">
        <Row label="Garrafões 20L vendidos / restantes" value="22 / 18 cheios" />
        <Row label="Cascos vazios a devolver" value="22" />
        <Row label="Total vendido no dia" value="R$ 1.240,00" />
        <Row label="Total recebido no dia" value="R$ 1.240,00" />
      </div>

      <div className="flex items-start gap-2 bg-emerald-50 text-emerald-700 rounded-xl px-3.5 py-3 text-[11.5px] mt-3">
        <CheckCircle2 size={15} className="shrink-0 mt-0.5" />
        Nenhuma divergência encontrada entre vendido e recebido.
      </div>

      <div className="mt-auto pt-5 space-y-2">
        <button className="btn-accent w-full">
          <Mic size={15} /> Falar ou conferir valores
        </button>
        <button onClick={onFinalizar} className="btn-primary w-full bg-brand-green hover:bg-brand-greenDark">
          Finalizar dia e devolver estoque
        </button>
      </div>
    </ScreenShell>
  );
}

function ScreenFinalizado({ onSair }: { onSair: () => void }) {
  return (
    <ScreenShell>
      <div className="flex-1 flex flex-col items-center justify-center text-center">
        <span className="h-16 w-16 rounded-full bg-navy-light text-navy flex items-center justify-center mb-3">
          <CheckCircle2 size={30} />
        </span>
        <h2 className="font-display font-semibold text-navy-dark text-[17px]">Dia finalizado!</h2>
        <p className="text-xs text-slate-500 mt-2 leading-relaxed max-w-[240px]">
          Obrigado, João. O estoque da base foi atualizado com os cascos e produtos devolvidos. Até amanhã!
        </p>
        <button onClick={onSair} className="btn-primary w-full mt-6">
          <RotateCcw size={14} /> Sair
        </button>
      </div>
    </ScreenShell>
  );
}
