import React, { createContext, useContext } from "react";
import { useAuth, useUser } from "@clerk/expo";

type SessionUser = { fullName: string | null; firstName?: string | null; imageUrl?: string; primaryEmailAddress?: { emailAddress: string } | null };
type Session = {
  isLoaded: boolean;
  isSignedIn: boolean;
  user: SessionUser | null;
  signOut: () => Promise<void>;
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
    user: user ? { fullName: user.fullName, firstName: user.firstName, imageUrl: user.imageUrl, primaryEmailAddress: user.primaryEmailAddress } : null,
    signOut: async () => { await signOut(); },
  }}>{children}</SessionContext.Provider>;
}

