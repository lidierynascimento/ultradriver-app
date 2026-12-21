import type { ExpoConfig } from "expo/config";

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY || "";

export default ({ config }: { config: ExpoConfig }) =>
  ({
    ...config,
    name: "Ultra Driver",
    slug: "ultradriver-app",
    version: "1.0.0",
    orientation: "portrait",
    icon: "./assets/images/logo-ultradriver.png",
    scheme: "ultradriver",
    userInterfaceStyle: "light",
    splash: {
      image: "./assets/images/splash-app.png",
      resizeMode: "contain",
      backgroundColor: "#F7F8F5",
    },
    ios: {
      supportsTablet: false,
      bundleIdentifier: "com.ultradriver.app",
      config: {
        googleMapsApiKey: GOOGLE_MAPS_API_KEY,
      },
      infoPlist: {
        NSLocationWhenInUseUsageDescription:
          "Usamos sua localização para mostrar motoristas e rotas próximas.",
      },
    },
    android: {
      softwareKeyboardLayoutMode: "resize",
      package: "com.ultradriver.app",
      adaptiveIcon: {
        foregroundImage: "./assets/images/logo-ultradriver.png",
        backgroundColor: "#F7F8F5",
      },
      permissions: ["ACCESS_COARSE_LOCATION", "ACCESS_FINE_LOCATION"],
      config: {
        googleMaps: {
          apiKey: GOOGLE_MAPS_API_KEY,
        },
      },
    },
    plugins: [
      "expo-router",
      "expo-audio",
      "expo-secure-store",
      ["expo-image-picker", { photosPermission: "Permitir selecionar a arte do anúncio." }],
      [
        "expo-location",
        {
          locationWhenInUsePermission:
            "Usamos sua localização para mostrar motoristas e rotas próximas.",
        },
      ],
      ["expo-font", { fonts: [] }],
    ],
    experiments: { typedRoutes: true },
    extra: {
      clerkPublishableKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
      apiUrl: process.env.EXPO_PUBLIC_API_URL,
      googleMapsApiKey: GOOGLE_MAPS_API_KEY,
    },
  }) as ExpoConfig;
