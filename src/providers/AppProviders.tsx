import React from "react";
import { ClerkProvider, ClerkLoaded } from "@clerk/clerk-expo";
import { tokenCache } from "@clerk/clerk-expo/token-cache";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { config } from "../services/config";
import { useApiAuth } from "../hooks/useApiAuth";
import { ClerkSessionProvider, PreviewSessionProvider } from "../auth/Session";
import { frontendPreview } from "../preview/mode";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15_000, refetchOnWindowFocus: false } },
});

function AuthBridge({ children }: { children: React.ReactNode }) {
  useApiAuth();
  return <ClerkSessionProvider>{children}</ClerkSessionProvider>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  if (frontendPreview) {
    return <QueryClientProvider client={queryClient}><PreviewSessionProvider>{children}</PreviewSessionProvider></QueryClientProvider>;
  }
  return (
    <ClerkProvider publishableKey={config.clerkPublishableKey} tokenCache={tokenCache}>
      <ClerkLoaded>
        <QueryClientProvider client={queryClient}><AuthBridge>{children}</AuthBridge></QueryClientProvider>
      </ClerkLoaded>
    </ClerkProvider>
  );
}
