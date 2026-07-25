import { Plus } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { usuarios } from "@/data/mock";

const perfilTone = {
  Administrador: "info",
  Gestor: "success",
  Entregador: "warning",
} as const;

export default function Usuarios() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-[15px] font-display font-semibold text-navy-dark">Usuários</h2>
        <p className="text-xs text-slate-500 mt-0.5">Cada colaborador acessa com login individual e perfil de permissão.</p>
      </div>

      <Card>
        <CardHeader title="Todos os usuários" action={<button className="btn-primary"><Plus size={15} /> Novo usuário</button>} />
        <div className="overflow-x-auto -mx-1">
          <table className="table-clean min-w-[560px] sm:min-w-0">
            <thead>
              <tr>
                <th>Nome</th>
                <th>Perfil</th>
                <th>Filial</th>
                <th>Status</th>
                <th>Último acesso</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u, i) => (
                <tr key={i}>
                  <td className="font-medium">{u.nome}</td>
                  <td>
                    <Badge tone={perfilTone[u.perfil]}>{u.perfil}</Badge>
                  </td>
                  <td className="text-slate-500">{u.filial}</td>
                  <td>
                    <Badge tone={u.status === "Ativo" ? "success" : "warning"}>{u.status}</Badge>
                  </td>
                  <td className="text-slate-500">{u.acesso}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
