import React from "react";
import { ClerkProvider, useAuth } from "@clerk/expo";
import { tokenCache } from "@clerk/expo/token-cache";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { config } from "../services/config";
import { useApiAuth } from "../hooks/useApiAuth";
import { ClerkSessionProvider } from "../auth/Session";
import { ActivityIndicator, Text, View } from "react-native";

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: 1, staleTime: 15_000, refetchOnWindowFocus: false } },
});

function AuthBridge({ children }: { children: React.ReactNode }) {
  useApiAuth();
  return <ClerkSessionProvider>{children}</ClerkSessionProvider>;
}

function ClerkReady({ children }: { children: React.ReactNode }) {
  const { isLoaded } = useAuth();
  if (!isLoaded) return <View style={{ flex: 1, justifyContent: "center" }}><ActivityIndicator /></View>;
  return <>{children}</>;
}

export function AppProviders({ children }: { children: React.ReactNode }) {
  if (!config.clerkPublishableKey) return <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
    <Text>Configure EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY para acessar o aplicativo.</Text>
  </View>;
  return (
    <ClerkProvider publishableKey={config.clerkPublishableKey} tokenCache={tokenCache}>
      <ClerkReady>
        <QueryClientProvider client={queryClient}><AuthBridge>{children}</AuthBridge></QueryClientProvider>
      </ClerkReady>
    </ClerkProvider>
  );
}
