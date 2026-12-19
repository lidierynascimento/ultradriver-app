import { useEffect } from "react";
import { useAuth } from "@clerk/clerk-expo";
import { setTokenGetter } from "../services/api";

export function useApiAuth() {
  const { getToken, isSignedIn } = useAuth();
  useEffect(() => {
    setTokenGetter(async () => {
      try {
        return await getToken();
      } catch {
        return null;
      }
    });
  }, [getToken, isSignedIn]);
}
