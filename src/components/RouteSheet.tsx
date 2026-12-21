import React, { useMemo, useState } from "react";
import { PanResponder, ScrollView, StyleSheet, View, useWindowDimensions, Pressable } from "react-native";

export function RouteSheet({ children, bottom }: { children: React.ReactNode; bottom: number }) {
  const { height } = useWindowDimensions();
  const sizes = [72 + bottom, Math.round(height * .43), Math.round(height * .76)];
  const [snap, setSnap] = useState(1);
  const gesture = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dy) > 5,
    onPanResponderRelease: (_, g) => {
      if (g.dy < -24) setSnap(v => Math.min(2, v + 1));
      if (g.dy > 24) setSnap(v => Math.max(0, v - 1));
    },
  }), []);
  return <View style={[s.sheet, { height: sizes[snap] }]}>
    <View {...gesture.panHandlers}>
      <Pressable accessibilityRole="adjustable" accessibilityLabel="Expandir ou recolher opções"
        accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
        onAccessibilityAction={e => setSnap(v => e.nativeEvent.actionName === "increment" ? Math.min(2, v + 1) : Math.max(0, v - 1))}
        onPress={() => setSnap(v => v === 2 ? 1 : v + 1)} style={s.handleArea}>
        <View style={s.handle} />
      </Pressable>
    </View>
    {snap === 0 ? <Pressable onPress={() => setSnap(1)} style={s.collapsed}><View style={s.handle} /></Pressable> :
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottom + 18 }}>{children}</ScrollView>}
  </View>;
}
const s = StyleSheet.create({
  sheet: { position: "absolute", bottom: 0, left: 0, right: 0, backgroundColor: "#FFF", borderTopLeftRadius: 25, borderTopRightRadius: 25, elevation: 8, shadowColor: "#000", shadowOpacity: .16, shadowRadius: 8, shadowOffset: { width: 0, height: -3 } },
  handleArea: { height: 29, alignItems: "center", justifyContent: "center" },
  handle: { width: 42, height: 5, borderRadius: 4, backgroundColor: "#B6B8B5" },
  collapsed: { alignItems: "center", padding: 8 },
});
