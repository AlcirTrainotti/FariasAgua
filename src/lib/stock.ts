import { supabase } from "./supabase";
import type { Base, Vehicle, Product, ContainerType, StockMovement } from "../types/database";

export interface BaseStockSummary {
  base: Base;
  locationId: string | null;
  cheios: number;
  vazios: number;
  vaziosUteis: number;
  vaziosNaoUteis: number;
  vehicleCount: number;
}

export interface VehicleStockSummary {
  vehicle: Vehicle;
  locationId: string | null;
  emTransito: number;
  emTransitoUteis: number;
  emTransitoNaoUteis: number;
  driverName: string | null;
  journeyStatus: string | null;
}

/** RN-018: cascos Imperatriz e Life são classificados como não úteis no MVP. */
async function containerClassificationMap(): Promise<Map<string, "util" | "nao_util">> {
  const { data } = await supabase.from("container_types").select("id, classification");
  return new Map((data ?? []).map((c) => [c.id, c.classification as "util" | "nao_util"]));
}

export interface MovementRow {
  id: string;
  created_at: string;
  movement_type: StockMovement["movement_type"];
  quantity: number;
  productName: string | null;
  containerName: string | null;
  originName: string | null;
  destinationName: string | null;
}

async function nameLookups() {
  const [{ data: products }, { data: containers }, { data: locations }] = await Promise.all([
    supabase.from("products").select("id, name"),
    supabase.from("container_types").select("id, name"),
    supabase.from("stock_locations").select("id, name"),
  ]);
  const productMap = new Map((products ?? []).map((p) => [p.id, p.name]));
  const containerMap = new Map((containers ?? []).map((c) => [c.id, c.name]));
  const locationMap = new Map((locations ?? []).map((l) => [l.id, l.name]));
  return { productMap, containerMap, locationMap };
}

export type StatusFilter = "ativos" | "inativos" | "todos";

export async function fetchBaseStockSummaries(status: StatusFilter = "ativos"): Promise<BaseStockSummary[]> {
  let baseQuery = supabase.from("bases").select("*").order("name");
  if (status !== "todos") baseQuery = baseQuery.eq("active", status === "ativos");

  const [{ data: bases }, { data: locations }, { data: balances }, { data: vehicles }, classMap] = await Promise.all([
    baseQuery,
    supabase.from("stock_locations").select("*").eq("kind", "base"),
    supabase.from("stock_balances").select("*"),
    supabase.from("vehicles").select("id, base_id").eq("active", true),
    containerClassificationMap(),
  ]);

  return ((bases as Base[]) ?? []).map((base) => {
    const loc = (locations ?? []).find((l) => l.base_id === base.id);
    const rows = loc ? (balances ?? []).filter((b) => b.location_id === loc.id) : [];
    const cheios = rows.filter((b) => b.product_id && !b.container_type_id).reduce((s, b) => s + Number(b.balance), 0);
    const containerRows = rows.filter((b) => b.container_type_id);
    const vazios = containerRows.reduce((s, b) => s + Number(b.balance), 0);
    const vaziosUteis = containerRows
      .filter((b) => classMap.get(b.container_type_id!) === "util")
      .reduce((s, b) => s + Number(b.balance), 0);
    const vaziosNaoUteis = containerRows
      .filter((b) => classMap.get(b.container_type_id!) === "nao_util")
      .reduce((s, b) => s + Number(b.balance), 0);
    const vehicleCount = (vehicles ?? []).filter((v) => v.base_id === base.id).length;
    return { base, locationId: loc?.id ?? null, cheios, vazios, vaziosUteis, vaziosNaoUteis, vehicleCount };
  });
}

export async function fetchVehicleStockSummaries(status: StatusFilter = "ativos"): Promise<VehicleStockSummary[]> {
  let vehicleQuery = supabase.from("vehicles").select("*").order("plate");
  if (status !== "todos") vehicleQuery = vehicleQuery.eq("active", status === "ativos");

  const [{ data: vehicles }, { data: locations }, { data: balances }, { data: journeys }, { data: employees }, classMap] =
    await Promise.all([
      vehicleQuery,
      supabase.from("stock_locations").select("*").eq("kind", "veiculo"),
      supabase.from("stock_balances").select("*"),
      supabase.from("journeys").select("*").in("status", ["aberta", "em_retorno"]),
      supabase.from("employees").select("id, name"),
      containerClassificationMap(),
    ]);

  return ((vehicles as Vehicle[]) ?? []).map((vehicle) => {
    const loc = (locations ?? []).find((l) => l.vehicle_id === vehicle.id);
    const rows = loc ? (balances ?? []).filter((b) => b.location_id === loc.id) : [];
    const emTransito = rows.reduce((s, b) => s + Number(b.balance), 0);
    const emTransitoUteis = rows
      .filter((b) => b.container_type_id && classMap.get(b.container_type_id) === "util")
      .reduce((s, b) => s + Number(b.balance), 0);
    const emTransitoNaoUteis = rows
      .filter((b) => b.container_type_id && classMap.get(b.container_type_id) === "nao_util")
      .reduce((s, b) => s + Number(b.balance), 0);
    const journey = (journeys ?? []).find((j) => j.vehicle_id === vehicle.id);
    const driver = journey ? (employees ?? []).find((e) => e.id === journey.driver_employee_id) : null;
    return {
      vehicle,
      locationId: loc?.id ?? null,
      emTransito,
      emTransitoUteis,
      emTransitoNaoUteis,
      driverName: driver?.name ?? null,
      journeyStatus: journey?.status ?? null,
    };
  });
}

/** Limite configurável (parameters.non_useful_container_alert_threshold) que dispara o
 * alerta de acúmulo de cascos não úteis na tela de Estoque. */
export async function fetchNonUsefulContainerAlertThreshold(): Promise<number> {
  const { data, error } = await supabase.rpc("get_non_useful_container_alert_threshold");
  if (error || data == null) return 60;
  return Number(data);
}

export async function fetchRecentMovements(limit = 30): Promise<MovementRow[]> {
  const { data: movements } = await supabase
    .from("stock_movements")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);
  const { productMap, containerMap, locationMap } = await nameLookups();

  return ((movements as StockMovement[]) ?? []).map((m) => ({
    id: m.id,
    created_at: m.created_at,
    movement_type: m.movement_type,
    quantity: Number(m.quantity),
    productName: m.product_id ? productMap.get(m.product_id) ?? null : null,
    containerName: m.container_type_id ? containerMap.get(m.container_type_id) ?? null : null,
    originName: m.origin_location_id ? locationMap.get(m.origin_location_id) ?? null : null,
    destinationName: m.destination_location_id ? locationMap.get(m.destination_location_id) ?? null : null,
  }));
}

export async function fetchProducts(): Promise<Product[]> {
  const { data } = await supabase.from("products").select("*").eq("active", true).order("name");
  return (data as Product[]) ?? [];
}

export async function fetchContainerTypes(): Promise<ContainerType[]> {
  const { data } = await supabase.from("container_types").select("*").eq("active", true).order("name");
  return (data as ContainerType[]) ?? [];
}
