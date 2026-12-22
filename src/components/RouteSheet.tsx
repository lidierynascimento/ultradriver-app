import React, { useMemo, useRef, useState } from "react";
import { Animated, PanResponder, ScrollView, StyleSheet, Text, View, useWindowDimensions, Pressable } from "react-native";
import { font } from "../theme/tokens";

export function RouteSheet({ children, bottom }: { children: React.ReactNode; bottom: number }) {
  const { height } = useWindowDimensions();
  const sizes = useRef([84 + bottom, Math.round(height * .43), Math.round(height * .76)]);
  sizes.current = [84 + bottom, Math.round(height * .43), Math.round(height * .76)];
  const [snap, setSnap] = useState(1);
  const snapRef = useRef(1);
  const offset = useRef(0);
  const start = useRef(0);
  const sheetHeight = useRef(new Animated.Value(sizes.current[1])).current;
  const moveTo = (index: number) => {
    snapRef.current = index;
    setSnap(index);
    Animated.spring(sheetHeight, { toValue: sizes.current[index], useNativeDriver: false, tension: 95, friction: 14 }).start();
  };
  const gesture = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_, g) => {
      const vertical = Math.abs(g.dy) > 8 && Math.abs(g.dy) > Math.abs(g.dx) * 1.3;
      return vertical && (snapRef.current < 2 || (g.dy > 0 && offset.current <= 0));
    },
    onPanResponderGrant: () => {
      start.current = sizes.current[snapRef.current];
      sheetHeight.stopAnimation();
    },
    onPanResponderMove: (_, g) => {
      sheetHeight.setValue(Math.max(sizes.current[0], Math.min(sizes.current[2], start.current - g.dy)));
    },
    onPanResponderRelease: (_, g) => {
      const target = start.current - g.dy;
      const nearest = sizes.current.reduce((best, size, i, all) =>
        Math.abs(size - target) < Math.abs(all[best] - target) ? i : best, 0);
      const index = Math.abs(g.dy) > 35 || Math.abs(g.vy) > .6
        ? Math.max(0, Math.min(2, snapRef.current + (g.dy < 0 ? 1 : -1))) : nearest;
      moveTo(index);
    },
    onPanResponderTerminate: () => moveTo(snapRef.current),
  }), [sheetHeight]);
  return <Animated.View style={[s.sheet, { height: sheetHeight }]} {...gesture.panHandlers}>
    <Pressable accessibilityRole="adjustable" accessibilityLabel="Expandir ou recolher opções"
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={e => moveTo(Math.max(0, Math.min(2, snapRef.current + (e.nativeEvent.actionName === "increment" ? 1 : -1))))}
      onPress={() => moveTo(snapRef.current === 2 ? 1 : snapRef.current + 1)} style={s.handleArea}>
      <View style={s.handle} />
      {snap === 0 ? <Text style={s.collapsed}>Opções da corrida · arraste para cima</Text> : null}
    </Pressable>
    {snap !== 0 ? <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}
      scrollEnabled={snap === 2} onScroll={e => { offset.current = e.nativeEvent.contentOffset.y; }} scrollEventThrottle={16}
      contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: bottom + 18 }}>{children}</ScrollView> : null}
  </Animated.View>;
}
const s = StyleSheet.create({
  sheet: { position: "absolute", bottom: -3, left: -3, right: -3, backgroundColor: "#FFF", borderWidth: 3, borderColor: "#111", borderTopLeftRadius: 28, borderTopRightRadius: 28, elevation: 8 },
  handleArea: { height: 30, alignItems: "center", justifyContent: "center" },
  handle: { width: 44, height: 6, borderRadius: 4, backgroundColor: "#111" },
  collapsed: { fontFamily: font.semibold, fontSize: 12, color: "#111", marginTop: 5 },
});
