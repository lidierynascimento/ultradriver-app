import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import type { LucideIcon } from "lucide-react-native";

export type SignShape = "triangle" | "circle" | "square";
export function TrafficSign({ shape, icon: Icon, size = 46, selected = true }: { shape: SignShape; icon: LucideIcon; size?: number; selected?: boolean }) {
  return <View style={{ width: size, height: size }} accessible={false}>
    <Svg width={size} height={size} viewBox="0 0 46 46" style={StyleSheet.absoluteFill}>
      {shape === "triangle" ? <Path d="M20.5 5.5 Q23 1.5 25.5 5.5 L43 36 Q45 40 40 40 H6 Q1 40 3 36 Z" fill={selected ? "#C4F000" : "#F0F0F0"} stroke={selected ? "#111" : "#8A8F8A"} strokeWidth={3} strokeLinejoin="round" /> :
        shape === "circle" ? <Circle cx={23} cy={23} r={19} fill={selected ? "#C4F000" : "#F0F0F0"} stroke={selected ? "#111" : "#8A8F8A"} strokeWidth={3} /> :
        <Rect x={5} y={5} width={36} height={36} rx={7} fill={selected ? "#C4F000" : "#F0F0F0"} stroke={selected ? "#111" : "#8A8F8A"} strokeWidth={3} />}
    </Svg>
    <View style={[styles.icon, shape === "triangle" && { top: size * 0.22 }]}>
      <Icon size={shape === "triangle" ? size * 0.36 : size * 0.43} color={selected ? "#111" : "#666D66"} strokeWidth={2.5} />
    </View>
  </View>;
}
const styles = StyleSheet.create({
  icon: { position: "absolute", left: 0, right: 0, top: 0, bottom: 0, alignItems: "center", justifyContent: "center" },
});
