import React from "react";
import { Redirect, Tabs } from "expo-router";
import { useSession } from "../../src/auth/Session";
import { Home, Wallet, Clock, CircleHelp, type LucideIcon } from "lucide-react-native";
import { View, StyleSheet } from "react-native";
import { TrafficSign } from "../../src/components/TrafficSign";
import { colors, font } from "../../src/theme/tokens";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function TrafficTabIcon({ icon: Icon, focused, color }: { icon: LucideIcon; focused: boolean; color: string }) {
  return <View style={styles.sign}><TrafficSign shape="square" icon={Icon} size={50} selected={focused} /></View>;
}

export default function TabsLayout() {
  const { isLoaded, isSignedIn } = useSession();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/(auth)/login" />;
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.black,
      tabBarInactiveTintColor: "#8A8F8A",
      tabBarActiveBackgroundColor: "transparent",
      tabBarInactiveBackgroundColor: "transparent",
      tabBarItemStyle: { marginHorizontal: 4 },
      tabBarIconStyle: { width: 54, height: 50 },
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11, marginTop: 0 },
      tabBarStyle: {
        backgroundColor: colors.white,
        borderTopColor: colors.line,
        height: 78 + bottomPadding,
        paddingTop: 4,
        paddingBottom: bottomPadding,
      },
    }}>
      <Tabs.Screen name="index" options={{ title: "Início", tabBarIcon: ({ color, focused }) => <TrafficTabIcon icon={Home} focused={focused} color={String(color)} /> }} />
      <Tabs.Screen name="atividades" options={{ title: "Atividades", tabBarIcon: ({ color, focused }) => <TrafficTabIcon icon={Clock} focused={focused} color={String(color)} /> }} />
      <Tabs.Screen name="carteira" options={{ title: "Carteira", tabBarIcon: ({ color, focused }) => <TrafficTabIcon icon={Wallet} focused={focused} color={String(color)} /> }} />
      <Tabs.Screen name="ajuda" options={{ title: "Ajuda", tabBarIcon: ({ color, focused }) => <TrafficTabIcon icon={CircleHelp} focused={focused} color={String(color)} /> }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  sign: { width: 54, height: 50, alignItems: "center", justifyContent: "center" },
});
