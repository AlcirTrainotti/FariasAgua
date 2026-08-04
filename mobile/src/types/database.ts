// Tipos do schema Supabase — espelho de src/types/database.ts (app web).
// Mantidos em sincronia manualmente; ver supabase/migrations/*.sql no repo raiz.

export type UserRole =
  | "administrador"
  | "gestor_operacional"
  | "atendente_vendedor"
  | "estoquista"
  | "entregador"
  | "financeiro"
  | "auditor";

export type JourneyStatus = "fila" | "aberta" | "em_retorno" | "fechada" | "cancelada";
export type DeliveryStatus = "pendente" | "concluida" | "cancelada";
export type OrderStatus = "pendente" | "atribuido" | "em_rota" | "concluido" | "cancelado";
export type ContainerClass = "util" | "nao_util";
export type VehicleStatus = "disponivel" | "em_rota" | "manutencao" | "bloqueado";
export type ClosingStatus = "pendente" | "aprovado" | "rejeitado";

export interface Employee {
  id: string;
  name: string;
  cpf: string;
  phone: string | null;
  role: UserRole;
  base_id: string | null;
  photo_url: string | null;
  active: boolean;
}

export interface UserProfile {
  id: string;
  employee_id: string | null;
  cpf: string;
  role: UserRole;
  base_id: string | null;
  active: boolean;
  failed_login_attempts: number;
  locked_until: string | null;
}

export interface ContainerType {
  id: string;
  name: string;
  classification: ContainerClass;
  active: boolean;
}

export interface Product {
  id: string;
  name: string;
  unit: string;
  volume_l: number | null;
  requires_container: boolean;
  container_type_id: string | null;
  container_deposit_price: number | null;
  photo_url: string | null;
  active: boolean;
  current_price?: number;
}

export interface Customer {
  id: string;
  name: string;
  document: string | null;
  phone: string | null;
  address: string | null;
  active: boolean;
}

export interface Vehicle {
  id: string;
  plate: string;
  model: string | null;
  capacity_units: number;
  base_id: string;
  status: VehicleStatus;
  odometer_km: number;
  active: boolean;
}

export interface Journey {
  id: string;
  vehicle_id: string | null;
  driver_employee_id: string;
  base_id: string;
  status: JourneyStatus;
  odometer_start: number | null;
  odometer_end: number | null;
  started_at: string;
  return_started_at: string | null;
  closed_at: string | null;
}

export interface Delivery {
  id: string;
  journey_id: string;
  order_id: string | null;
  customer_id: string | null;
  status: DeliveryStatus;
  address: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface SpotSale {
  id: string;
  journey_id: string;
  customer_id: string | null;
  walk_in_name: string | null;
  status: DeliveryStatus;
  address: string | null;
  created_at: string;
}

export interface JourneyClosing {
  id: string;
  journey_id: string;
  status: ClosingStatus;
  stock_ok: boolean;
  containers_ok: boolean;
  payments_ok: boolean;
  odometer_end: number | null;
  divergence_notes: string | null;
  closed_at: string | null;
  approved_at: string | null;
}

export interface Order {
  id: string;
  customer_id: string;
  base_id: string;
  status: OrderStatus;
  priority: number;
  assigned_journey_id: string | null;
  preferred_driver_employee_id: string | null;
  delivery_address: string | null;
  position: number | null;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
}
