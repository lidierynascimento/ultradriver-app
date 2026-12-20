import React from "react";
import { Tabs } from "expo-router";
import { Home, Wallet, Clock, CircleHelp, type LucideIcon } from "lucide-react-native";
import { View, StyleSheet } from "react-native";
import { TrafficSign } from "../../src/components/TrafficSign";
import { colors, font } from "../../src/theme/tokens";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function TrafficTabIcon({ icon: Icon, focused, color }: { icon: LucideIcon; focused: boolean; color: string }) {
  if (!focused) return <Icon color={color} size={23} strokeWidth={2} />;
  return <View style={styles.sign}><TrafficSign shape="circle" icon={Icon} size={40} /></View>;
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.black,
      tabBarInactiveTintColor: "#8A8F8A",
      tabBarActiveBackgroundColor: "transparent",
      tabBarInactiveBackgroundColor: "transparent",
      tabBarItemStyle: { marginHorizontal: 4 },
      tabBarIconStyle: { width: 46, height: 40 },
      tabBarLabelStyle: { fontFamily: font.medium, fontSize: 11, marginTop: 0 },
      tabBarStyle: {
        backgroundColor: colors.white,
        borderTopColor: colors.line,
        height: 68 + bottomPadding,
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
  sign: { width: 46, height: 40, alignItems: "center", justifyContent: "center" },
});
