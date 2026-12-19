export function formatBRL(cents: number) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}
export function formatDate(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}
export function formatTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}
export function shortAddress(addr: string) {
  if (!addr) return "";
  const parts = addr.split(",");
  return parts.slice(0, 2).join(",").trim();
}
export const statusLabel: Record<string, string> = {
  requested: "Solicitada",
  searching_driver: "Buscando motorista",
  driver_found: "Motorista encontrado",
  driver_en_route: "Motorista a caminho",
  in_progress: "Em andamento",
  completed: "Concluída",
  cancelled: "Cancelada",
};
