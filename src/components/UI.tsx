import React from "react";
import { View, Text, StyleSheet, ViewStyle } from "react-native";
import { colors, font, radius, spacing } from "../theme/tokens";

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.card, style]}>{children}</View>;
}
export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySub}>{subtitle}</Text> : null}
    </View>
  );
}
export function Screen({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.screen, style]}>{children}</View>;
}
const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: radius.lg, padding: spacing.md, borderWidth: 1, borderColor: colors.line },
  empty: { padding: spacing.xl, alignItems: "center" },
  emptyTitle: { fontFamily: font.semibold, fontSize: 16, color: colors.text, textAlign: "center" },
  emptySub: { marginTop: 8, fontFamily: font.regular, fontSize: 14, color: colors.muted, textAlign: "center" },
  screen: { flex: 1, backgroundColor: colors.bg },
});
