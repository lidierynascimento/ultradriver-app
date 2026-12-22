import React, { useEffect, useRef } from "react";
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { MapPin } from "lucide-react-native";
import { font } from "../theme/tokens";

export function RouteSheet({ children, top, bottom, onShowMap }: {
  children: React.ReactNode; top: number; bottom: number; onShowMap: () => void;
}) {
  const { height } = useWindowDimensions();
  const slide = useRef(new Animated.Value(height)).current;
  useEffect(() => {
    Animated.timing(slide, { toValue: 0, duration: 320, useNativeDriver: true }).start();
  }, [slide]);
  return <Animated.View style={[s.page, { transform: [{ translateY: slide }] }]}>
    <View style={[s.header, { paddingTop: top + 8 }]}>
      <Text style={s.headerTitle}>Opções da corrida</Text>
      <Pressable accessibilityRole="button" accessibilityLabel="Ver rota no mapa" onPress={onShowMap} style={s.mapButton}>
        <MapPin size={21} color="#111" strokeWidth={2.4}/>
        <Text style={s.mapLabel}>Mapa</Text>
      </Pressable>
    </View>
    <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottom + 20 }}>{children}</ScrollView>
  </Animated.View>;
}
const s = StyleSheet.create({
  page: { ...StyleSheet.absoluteFill, backgroundColor: "#FFF", elevation: 10 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 18, paddingBottom: 12, borderBottomWidth: 2, borderBottomColor: "#111", marginBottom: 12 },
  headerTitle: { fontFamily: font.bold, fontSize: 21, color: "#111", flexShrink: 1 },
  mapButton: { flexDirection: "row", alignItems: "center", gap: 6, borderWidth: 2, borderColor: "#111", borderRadius: 12, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: "#B6FF2E" },
  mapLabel: { fontFamily: font.semibold, fontSize: 13, color: "#111" },
});
