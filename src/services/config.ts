import { frontendPreview } from "../preview/mode";
import Constants from "expo-constants";

const extra = (Constants.expoConfig?.extra ?? {}) as { apiUrl?: string; clerkPublishableKey?: string; googleMapsApiKey?: string };

export const config = {
  apiUrl: (process.env.EXPO_PUBLIC_API_URL || extra.apiUrl || "http://localhost:3001").replace(/\/$/, ""),
  clerkPublishableKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY || extra.clerkPublishableKey || "",
  googleMapsApiKey: process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || extra.googleMapsApiKey || "",
};

export function hasGoogleMapsKey() {
  return !frontendPreview && Boolean(config.googleMapsApiKey && config.googleMapsApiKey !== "SUA_CHAVE_AQUI");
}
