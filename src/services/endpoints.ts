import { api } from "./api";
import type { Trip, Wallet, WalletTx } from "../types";

export const meApi = {
  get: () => api.get<any>("/me"),
  patch: (data: { fullName?: string; phone?: string | null }) => api.patch("/me", data),
  sync: (data: { fullName: string; phone?: string | null; acceptedTerms?: boolean; acceptedPrivacy?: boolean; email?: string | null }) =>
    api.post("/me/sync", data),
};

export const tripsApi = {
  list: (cursor?: string) => api.get<{ items: Trip[]; nextCursor: string | null }>(`/trips${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""}`),
  get: (id: string) => api.get<Trip & { statusHistory: any[] }>(`/trips/${id}`),
  create: (data: any) => api.post<Trip>("/trips", data),
  cancel: (id: string, body: { reason: string; detail?: string }) => api.post<Trip>(`/trips/${id}/cancel`, body),
  rate: (id: string, rating: number) => api.post(`/trips/${id}/rating`, { rating }),
  demoAdvance: (id: string) => api.post<Trip>(`/trips/${id}/demo-advance`),
};

export const walletApi = {
  get: () => api.get<Wallet>("/wallet"),
  transactions: () => api.get<{ items: WalletTx[] }>(`/wallet/transactions`),
};

export const placesApi = {
  list: () => api.get<{ items: any[] }>("/saved-places"),
  create: (data: { label: string; address: string; latitude: number; longitude: number }) => api.post("/saved-places", data),
  remove: (id: string) => api.del(`/saved-places/${id}`),
};

export type RouteEstimate = {
  distanceMeters: number; durationSeconds: number; priceCents: number; currency: string;
  polyline: string | null; warning?: string; prices?: Record<string, number>; quoteIds?: Record<string, string>; expiresAt?: string;
};
export type RouteResponse = RouteEstimate & { alternatives?: RouteEstimate[] };

export const mapsApi = {
  search: (query: string) => api.get<{ items: { name: string; address: string; lat: number; lng: number }[]; warning?: string }>(`/maps/places?query=${encodeURIComponent(query)}`),
  estimate: (body: { origin: { lat: number; lng: number }; destination: { lat: number; lng: number }; category: string }) =>
    api.post<RouteResponse>("/maps/estimate", body),
};
