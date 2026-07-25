import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { comprasHistorico } from "@/data/mock";

export default function Compras() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Compras</h2>
        <p className="text-xs text-slate-500 mt-0.5">Registro das compras feitas junto aos fornecedores (ex.: Lind'água).</p>
      </div>

      <Card>
        <CardHeader title="Nova compra" action={<button className="btn-primary">Salvar compra</button>} />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
          <div>
            <label className="label">Fornecedor</label>
            <select className="input">
              <option>Lind'água da Serra</option>
              <option>Outro fornecedor...</option>
            </select>
          </div>
          <div>
            <label className="label">Nº Nota Fiscal</label>
            <input className="input" placeholder="Ex.: 000482" />
          </div>
          <div>
            <label className="label">Data da compra</label>
            <input className="input" type="date" defaultValue="2026-07-25" />
          </div>
          <div>
            <label className="label">Forma de pagamento</label>
            <select className="input">
              <option>Boleto 30 dias</option>
              <option>PIX à vista</option>
              <option>Transferência</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[440px] sm:min-w-0">
            <thead>
              <tr>
                <th>Produto</th>
                <th>Qtd.</th>
                <th>Valor unit.</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="font-medium">Garrafão 20L Retornável</td>
                <td>200</td>
                <td>R$ 7,80</td>
                <td>R$ 1.560,00</td>
              </tr>
              <tr>
                <td className="font-medium">Garrafão 10L Retornável</td>
                <td>80</td>
                <td>R$ 5,90</td>
                <td>R$ 472,00</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="text-right mt-4 text-sm">
          <span className="text-slate-500">Total da compra: R$ 2.032,00 + frete R$ 60,00 = </span>
          <span className="font-display font-bold text-brand-greenDark">R$ 2.092,00</span>
        </div>
      </Card>

      <Card>
        <CardHeader title="Histórico de compras" />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[520px] sm:min-w-0">
            <thead>
              <tr>
                <th>Data</th>
                <th>Fornecedor</th>
                <th>NF</th>
                <th>Itens</th>
                <th>Total</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {comprasHistorico.map((c, i) => (
                <tr key={i}>
                  <td className="text-slate-500">{c.data}</td>
                  <td className="font-medium">{c.fornecedor}</td>
                  <td>{c.nf}</td>
                  <td>{c.itens}</td>
                  <td>{c.total}</td>
                  <td>
                    <Badge tone="success">{c.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
