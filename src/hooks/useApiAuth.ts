import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-expo";
import { api, setTokenGetter } from "../services/api";

export function useApiAuth() {
  const { getToken, isSignedIn } = useAuth();
  useEffect(() => {
    setTokenGetter(async () => {
      try { return await getToken(); } catch { return null; }
    });
    if (!isSignedIn) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let attempts = 0;
    async function register() {
      try { await api.post("/me/passenger", {}); }
      catch {
        if (!cancelled && attempts++ < 3) timer = setTimeout(register, 3000 * attempts);
        else if (!cancelled) console.warn("Não foi possível sincronizar o perfil de passageiro.");
      }
    }
    void register();
    return () => { cancelled = true; if (timer) clearTimeout(timer); };
  }, [getToken, isSignedIn]);
}
