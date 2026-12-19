import React, { createContext, useContext, useState } from "react";
import { setPreviewProfile } from "../preview/data";
import { useAuth, useUser } from "@clerk/clerk-expo";

type SessionUser = { fullName: string | null; imageUrl?: string; primaryEmailAddress?: { emailAddress: string } | null };
type Session = {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: SessionUser | null;
  signOut: () => Promise<void>;
  startPreviewSession: (name: string, email: string) => void;
};

const SessionContext = createContext<Session | null>(null);
export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("SessionProvider ausente");
  return session;
}

export function ClerkSessionProvider({ children }: { children: React.ReactNode }) {
  const { isLoaded, isSignedIn, signOut } = useAuth();
  const { user } = useUser();
  return <SessionContext.Provider value={{
    isLoaded, isSignedIn: !!isSignedIn,
    user: user ? { fullName: user.fullName, imageUrl: user.imageUrl, primaryEmailAddress: user.primaryEmailAddress } : null,
    signOut: async () => { await signOut(); },
    startPreviewSession: () => { throw new Error("Prévia indisponível"); },
  }}>{children}</SessionContext.Provider>;
}

export function PreviewSessionProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(null);
  return <SessionContext.Provider value={{
    isLoaded: true, isSignedIn: !!user, user,
    signOut: async () => { setUser(null); },
    startPreviewSession: (name, email) => {
      setPreviewProfile(name, email);
      setUser({ fullName: name || "Passageiro Ultra Driver", primaryEmailAddress: { emailAddress: email } });
    },
  }}>{children}</SessionContext.Provider>;
}
