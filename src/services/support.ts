import { api } from "./api";
import { frontendPreview } from "../preview/mode";

export type TicketCategory = "contato" | "sos" | "objeto" | "anunciar" | "parceiro" | "denuncia";
export type Artwork = { uri: string; name: string; mimeType: string };
export type SupportTicketInput = {
  category: TicketCategory;
  message: string;
  subject?: string;
  campaignDays?: number;
  artwork?: Artwork;
};
export type SupportTicket = SupportTicketInput & { protocol: string };

export const supportApi = {
  create: (input: SupportTicketInput) => {
    if (!input.artwork || frontendPreview) return api.post<SupportTicket>("/support/tickets", input);
    const form = new FormData();
    form.append("category", input.category);
    form.append("message", input.message);
    if (input.subject) form.append("subject", input.subject);
    if (input.campaignDays) form.append("campaignDays", String(input.campaignDays));
    form.append("artwork", { uri: input.artwork.uri, name: input.artwork.name, type: input.artwork.mimeType } as unknown as Blob);
    return api.upload<SupportTicket>("/support/tickets", form);
  },
};
