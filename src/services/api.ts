import { frontendPreview } from "../preview/mode";
import { previewRequest } from "../preview/data";
import { config } from "./config";

type GetToken = () => Promise<string | null>;

let getTokenFn: GetToken = async () => null;
export function setTokenGetter(fn: GetToken) {
  getTokenFn = fn;
}

export class ApiError extends Error {
  status: number;
  body: unknown;
  constructor(message: string, status: number, body: unknown) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

async function request<T>(path: string, init: RequestInit = {}, auth = true): Promise<T> {
  if (frontendPreview) return previewRequest<T>(path, init);
  const multipart = typeof FormData !== "undefined" && init.body instanceof FormData;
  const headers: Record<string, string> = { ...(multipart ? {} : { "Content-Type": "application/json" }), ...(init.headers as any) };
  if (auth) {
    const token = await getTokenFn();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(`${config.apiUrl}${path}`, { ...init, headers });
  } catch (e) {
    throw new ApiError("Sem conexão com o servidor. Verifique sua internet.", 0, null);
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  const body = text ? safeJson(text) : null;
  if (!res.ok) {
    const msg = (body as any)?.error || (res.status === 401 ? "Sessão expirada. Faça login novamente." : "Erro ao comunicar com o servidor.");
    throw new ApiError(msg, res.status, body);
  }
  return body as T;
}

function safeJson(t: string) { try { return JSON.parse(t); } catch { return t; } }

export const api = {
  get: <T>(path: string) => request<T>(path, { method: "GET" }),
  upload: <T>(path: string, body: FormData) => request<T>(path, { method: "POST", body }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(path: string) => request<T>(path, { method: "DELETE" }),
};
