import { useState } from "react";
import { Instagram } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Card, CardHeader } from "@/components/ui/Card";
import { fornecedores, evolucaoPreco, comprasHistorico } from "@/data/mock";

export default function Parceiros() {
  const [tab, setTab] = useState<"fornecedores" | "clientes">("fornecedores");
  const [selected, setSelected] = useState(0);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Parceiros de negócio</h2>
        <p className="text-xs text-slate-500 mt-0.5">Fornecedores com controle completo. Clientes ainda sem prioridade de cadastro.</p>
      </div>

      <div className="flex items-center gap-1 border-b border-slate-100">
        {(["fornecedores", "clientes"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2.5 text-[13px] font-semibold border-b-2 -mb-px capitalize transition-colors ${
              tab === t ? "border-brand-yellow text-navy-dark" : "border-transparent text-slate-400 hover:text-slate-600"
            }`}
          >
            {t}
            {t === "clientes" && <span className="text-[10.5px] font-normal text-slate-400 ml-1.5">(baixa prioridade)</span>}
          </button>
        ))}
      </div>

      {tab === "fornecedores" ? (
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
          <Card className="p-3 lg:h-fit overflow-x-auto lg:overflow-visible">
            <div className="flex lg:flex-col gap-1 lg:gap-0">
              {fornecedores.map((f, i) => (
                <button
                  key={f.nome}
                  onClick={() => setSelected(i)}
                  className={`w-56 lg:w-full shrink-0 lg:shrink flex items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors ${
                    selected === i ? "bg-navy-light" : "hover:bg-slate-50"
                  }`}
                >
                  <span className="h-9 w-9 rounded-full bg-navy text-white flex items-center justify-center text-[12px] font-display font-semibold shrink-0">
                    {f.sigla}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-ink truncate">{f.nome}</div>
                    <div className="text-[11px] text-slate-500 truncate">{f.sub}</div>
                  </div>
                </button>
              ))}
            </div>
          </Card>

          <div className="space-y-5">
            <Card>
              <CardHeader
                title={fornecedores[selected].nome}
                action={
                  <a
                    href="https://www.instagram.com/lindaguadaserra/"
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary"
                  >
                    <Instagram size={15} /> @lindaguadaserra
                  </a>
                }
              />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <dl className="text-[12.5px] divide-y divide-slate-50">
                  <Row label="Razão social" value="Lind'água da Serra Distribuidora" />
                  <Row label="CNPJ" value="00.000.000/0001-00" />
                  <Row label="Endereço" value="Joinville - SC" />
                  <Row label="Contato principal" value="Sra. Linda Souza" />
                  <Row label="Cargo" value="Gerente Comercial" />
                  <Row label="Telefone / WhatsApp" value="(47) 9 9999-0000" />
                  <Row label="E-mail" value="comercial@lindagua.com.br" />
                  <Row label="Exclusividade" value="Sim — região de Joinville" />
                </dl>
                <div className="bg-surface rounded-xl p-4">
                  <h4 className="text-[13px] font-semibold text-navy-dark mb-3">Tabela de preços atual</h4>
                  <table className="table-clean">
                    <thead>
                      <tr>
                        <th>Produto</th>
                        <th>R$ unit.</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Garrafão 20L</td>
                        <td>R$ 7,80</td>
                      </tr>
                      <tr>
                        <td>Garrafão 10L</td>
                        <td>R$ 5,90</td>
                      </tr>
                      <tr>
                        <td>Galão 5L</td>
                        <td>R$ 3,40</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </Card>

            <Card>
              <CardHeader title="Evolução do preço" subtitle="Garrafão 20L — últimos 6 meses" />
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={evolucaoPreco}>
                  <CartesianGrid vertical={false} stroke="#F1F4F8" />
                  <XAxis dataKey="mes" tick={{ fontSize: 12, fill: "#8A93A3" }} axisLine={false} tickLine={false} />
                  <YAxis domain={[6, 8.5]} tick={{ fontSize: 11, fill: "#8A93A3" }} axisLine={false} tickLine={false} width={30} />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, border: "1px solid #E7EBF0", fontSize: 12.5 }}
                    formatter={(v: number) => [`R$ ${v.toFixed(2)}`, "Preço"]}
                  />
                  <Line type="monotone" dataKey="preco" stroke="#28A745" strokeWidth={2.5} dot={{ r: 3, fill: "#0D3B66" }} />
                </LineChart>
              </ResponsiveContainer>
            </Card>

            <Card>
              <CardHeader title="Histórico de compras" />
              <div className="overflow-x-auto -mx-1">
                <table className="table-clean min-w-[420px] sm:min-w-0">
                  <thead>
                    <tr>
                      <th>Data</th>
                      <th>NF</th>
                      <th>Itens</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {comprasHistorico.map((c, i) => (
                      <tr key={i}>
                        <td className="text-slate-500">{c.data}</td>
                        <td>{c.nf}</td>
                        <td>{c.itens}</td>
                        <td className="font-medium">{c.total}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <Card>
          <p className="text-xs text-slate-500 mb-4">
            Cadastro simplificado de clientes (não prioritário nesta fase). Nome, telefone e endereço são coletados
            automaticamente durante a venda pelo app do entregador.
          </p>
          <div className="overflow-x-auto -mx-1">
            <table className="table-clean min-w-[480px] sm:min-w-0">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Telefone</th>
                  <th>Bairro</th>
                  <th>Última compra</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="font-medium">Sr. Antônio</td>
                  <td>(47) 9 8888-1111</td>
                  <td>Centro</td>
                  <td>25/07/2026</td>
                </tr>
                <tr>
                  <td className="font-medium">Padaria Bom Pão</td>
                  <td>(47) 9 8888-2222</td>
                  <td>América</td>
                  <td>24/07/2026</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between py-2">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-ink">{value}</span>
    </div>
  );
}
