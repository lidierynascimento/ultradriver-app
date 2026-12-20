import type { Trip } from "../types";

type Place = { name: string; address: string; lat: number; lng: number };
type SavedPlace = { id: string; label: string; address: string; latitude: number; longitude: number };
export const previewLocation = { latitude: -1.4558, longitude: -48.4902 };
const places: Place[] = [
  { name: "Praça da República", address: "Praça da República, Campina, Belém, PA", lat: -1.4523, lng: -48.4901 },
  { name: "Estação das Docas", address: "Av. Boulevard Castilhos França, Campina, Belém, PA", lat: -1.4511, lng: -48.5041 },
  { name: "UFPA", address: "Rua Augusto Corrêa, Guamá, Belém, PA", lat: -1.4699, lng: -48.4432 },
  { name: "Trabalho", address: "Av. Nazaré, Nazaré, Belém, PA", lat: -1.4548, lng: -48.4835 },
  { name: "Estudos", address: "Av. Perimetral, Terra Firme, Belém, PA", lat: -1.4665, lng: -48.4538 },
];
let profile = { fullName: "Passageiro Ultra Driver", phone: "", email: "demo@ultradriver.local" };
let saved: SavedPlace[] = [];
let trips: Trip[] = [];
let balanceCents = 3250;
let nextId = 1;
const tickets: { category: string; message: string; protocol: string; subject?: string; campaignDays?: number; artwork?: unknown }[] = [];
export function setPreviewProfile(name: string, email: string) { profile = { ...profile, fullName: name, email }; }
const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export async function previewRequest<T>(path: string, init: RequestInit): Promise<T> {
  const url = new URL(path, "https://preview.local");
  const route = url.pathname;
  const method = init.method || "GET";
  const body = typeof init.body === "string" ? JSON.parse(init.body) : {};
  let result: unknown;
  if (route === "/me") {
    if (method === "PATCH") profile = { ...profile, ...body };
    result = { profile, user: { email: profile.email } };
  } else if (route === "/me/sync") {
    profile = { ...profile, ...body }; result = { profile };
  } else if (route === "/wallet") {
    result = { id: "preview-wallet", balanceCents, currency: "BRL" };
  } else if (route === "/wallet/topup" && method === "POST") {
    if (!Number.isInteger(body.amountCents) || body.amountCents <= 0) throw new Error("Valor inválido.");
    balanceCents += body.amountCents;
    result = { id: "preview-wallet", balanceCents, currency: "BRL" };
  } else if (route === "/wallet/transactions") {
    result = { items: [
      { id: "tx1", type: "credit", amountCents: 5000, description: "Crédito de demonstração", createdAt: "2026-12-18T12:00:00Z" },
      { id: "tx2", type: "debit", amountCents: 1750, description: "Viagem de demonstração", createdAt: "2026-12-19T12:00:00Z" },
    ] };
  } else if (route === "/saved-places") {
    if (method === "POST") {
      const place = { id: String(nextId++), ...body } as SavedPlace;
      saved = [...saved, place]; result = place;
    } else result = { items: saved };
  } else if (route.startsWith("/saved-places/") && method === "DELETE") {
    saved = saved.filter(p => p.id !== route.split("/")[2]); result = null;
  } else if (route === "/support/tickets" && method === "POST") {
    const ticket = { ...body, protocol: `UD-DEMO-${String(nextId++).padStart(5, "0")}` };
    tickets.push(ticket); result = ticket;
  } else if (route === "/maps/places") {
    const query = normalize(url.searchParams.get("query") || "");
    result = { items: places.filter(p => normalize(p.name + " " + p.address).includes(query)) };
  } else if (route === "/maps/estimate") {
    result = { distanceMeters: 4200, durationSeconds: 780, priceCents: 1750, currency: "BRL", polyline: null, warning: "Estimativa fictícia para prévia." };
  } else if (route === "/trips" && method === "POST") {
    const trip: Trip = {
      id: String(nextId++), status: "searching_driver", category: body.category,
      originAddress: body.origin.address, originLat: String(body.origin.lat), originLng: String(body.origin.lng),
      destinationAddress: body.destination.address, destinationLat: String(body.destination.lat), destinationLng: String(body.destination.lng),
      distanceMeters: body.distanceMeters ?? 4200, durationSeconds: body.durationSeconds ?? 780,
      priceCents: 1750, requestedAt: new Date().toISOString(), isDemo: true,
    };
    trips = [trip, ...trips]; result = trip;
  } else if (route === "/trips") {
    result = { items: trips, nextCursor: null };
  } else if (route.startsWith("/trips/")) {
    const [, , id, action] = route.split("/");
    const trip = trips.find(t => t.id === id);
    if (!trip) throw new Error("Viagem de demonstração não encontrada.");
    if (action === "cancel") trip.status = "cancelled";
    if (action === "demo-advance") {
      const next: Partial<Record<Trip["status"], Trip["status"]>> = { searching_driver: "driver_found", driver_found: "driver_en_route", driver_en_route: "in_progress", in_progress: "completed" };
      trip.status = next[trip.status] || trip.status;
      trip.driverName = "Motorista de demonstração";
      trip.driverVehicle = "Sedã"; trip.driverPlate = "DEMO";
    }
    result = { ...trip };
  } else {
    throw new Error("Recurso indisponível na prévia local.");
  }
  return result as T;
}
