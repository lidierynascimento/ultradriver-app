import { Tabs } from "expo-router";
import { Home, Wallet, Clock, User } from "lucide-react-native";
import { colors, font } from "../../src/theme/tokens";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.black,
        tabBarInactiveTintColor: "#8A8F8A",
        tabBarActiveBackgroundColor: "#E1F78E",
        tabBarItemStyle: { borderRadius: 15, marginHorizontal: 4 },
        tabBarLabelStyle: { fontFamily: font.medium, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: colors.white,
          borderTopColor: colors.line,
          height: 56 + bottomPadding,
          paddingTop: 6,
          paddingBottom: bottomPadding,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: ({ color, size }) => <Home color={String(color)} size={size} /> }} />
      <Tabs.Screen name="carteira" options={{ title: "Carteira", tabBarIcon: ({ color, size }) => <Wallet color={String(color)} size={size} /> }} />
      <Tabs.Screen name="atividades" options={{ title: "Atividades", tabBarIcon: ({ color, size }) => <Clock color={String(color)} size={size} /> }} />
      <Tabs.Screen name="conta" options={{ title: "Conta", tabBarIcon: ({ color, size }) => <User color={String(color)} size={size} /> }} />
    </Tabs>
  );
}
