// Tipos do schema Supabase (mão, alinhados a supabase/migrations/*.sql).
// Quando o projeto Supabase existir, prefira gerar via `supabase gen types typescript`
// e substituir este arquivo — mantendo os tipos de domínio abaixo como referência.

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
export type MovementType = "entrada" | "saida" | "transferencia" | "ajuste" | "estorno";
export type PaymentMethod = "dinheiro" | "pix" | "cartao" | "fiado";
export type ClosingStatus = "pendente" | "aprovado" | "rejeitado";
export type OccurrenceStatus = "aberta" | "em_andamento" | "encerrada";
export type ContainerClass = "util" | "nao_util";
export type VehicleStatus = "disponivel" | "em_rota" | "manutencao" | "bloqueado";
export type PurchaseStatus = "rascunho" | "confirmada" | "recebida" | "cancelada";
export type LoadStatus = "rascunho" | "confirmado" | "cancelado";

export interface Base {
  id: string;
  business_unit_id: string;
  name: string;
  is_main: boolean;
  address: string | null;
  active: boolean;
}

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

export interface Supplier {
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

export interface StockLocation {
  id: string;
  kind: "base" | "veiculo";
  base_id: string | null;
  vehicle_id: string | null;
  name: string;
}

export interface StockMovement {
  id: string;
  movement_type: MovementType;
  product_id: string;
  container_type_id: string | null;
  quantity: number;
  origin_location_id: string | null;
  destination_location_id: string | null;
  reference_type: string | null;
  reference_id: string | null;
  reversed_movement_id: string | null;
  correlation_id: string;
  created_by: string | null;
  created_at: string;
}

export interface StockBalance {
  location_id: string;
  product_id: string;
  container_type_id: string | null;
  balance: number;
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

export interface VehicleLoad {
  id: string;
  vehicle_id: string;
  base_id: string;
  journey_id: string | null;
  status: LoadStatus;
  created_at: string;
  confirmed_at: string | null;
}

export interface VehicleLoadItem {
  id: string;
  vehicle_load_id: string;
  product_id: string;
  container_type_id: string | null;
  quantity: number;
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

export interface DeliveryItem {
  id: string;
  delivery_id: string;
  product_id: string;
  quantity: number;
  container_type_id: string | null;
  containers_collected: number;
}

export interface DeliveryContainerItem {
  id: string;
  delivery_id: string;
  container_type_id: string;
  quantity: number;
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

export interface SpotSaleItem {
  id: string;
  spot_sale_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  container_type_id: string | null;
  containers_collected: number;
}

export interface SpotSaleContainerItem {
  id: string;
  spot_sale_id: string;
  container_type_id: string;
  quantity: number;
}

export interface Payment {
  id: string;
  reference_type: "delivery" | "spot_sale";
  reference_id: string;
  method: PaymentMethod;
  amount: number;
  amount_expected: number;
  change_given: number;
  divergent: boolean;
  divergence_reason: string | null;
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

export interface Occurrence {
  id: string;
  journey_id: string | null;
  delivery_id: string | null;
  category: string;
  description: string;
  status: OccurrenceStatus;
  opened_at: string;
  closed_at: string | null;
}

export interface Purchase {
  id: string;
  supplier_id: string;
  base_id: string;
  invoice_number: string | null;
  status: PurchaseStatus;
  total: number;
  created_at: string;
  received_at: string | null;
}

export interface PurchaseItem {
  id: string;
  purchase_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
}

export interface PurchaseContainerItem {
  id: string;
  purchase_id: string;
  container_type_id: string;
  quantity: number;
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
