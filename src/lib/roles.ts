import type { UserRole } from "../types/database";

export const roleLabels: Record<UserRole, string> = {
  administrador: "Administrador",
  gestor_operacional: "Gestor operacional",
  atendente_vendedor: "Atendente/vendedor",
  estoquista: "Estoquista",
  entregador: "Entregador",
  financeiro: "Financeiro",
  auditor: "Auditor",
};

export const roleTone: Record<UserRole, "info" | "success" | "warning" | "neutral"> = {
  administrador: "info",
  gestor_operacional: "info",
  atendente_vendedor: "success",
  estoquista: "success",
  entregador: "warning",
  financeiro: "success",
  auditor: "neutral",
};
