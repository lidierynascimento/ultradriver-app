import { api } from "./api";

export type TicketCategory = "sos" | "objeto" | "anunciar" | "parceiro" | "denuncia";
export type SupportTicketInput = { category: TicketCategory; message: string };
export type SupportTicket = SupportTicketInput & { protocol: string };

export const supportApi = {
  create: (input: SupportTicketInput) => api.post<SupportTicket>("/support/tickets", input),
};
