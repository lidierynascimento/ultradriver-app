import React from "react";
import { TouchableOpacity, Text, StyleSheet, ActivityIndicator, ViewStyle } from "react-native";
import { colors, font, radius, spacing } from "../theme/tokens";

type Props = { title: string; onPress: () => void; loading?: boolean; variant?: "primary" | "secondary" | "outline" | "ghost"; disabled?: boolean; style?: ViewStyle };
export function Button({ title, onPress, loading, variant = "primary", disabled, style }: Props) {
  const isPrimary = variant === "primary";
  const isSecondary = variant === "secondary";
  const isOutline = variant === "outline";
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.base,
        isPrimary && styles.primary,
        (isSecondary || isOutline) && styles.outline,
        variant === "ghost" && styles.ghost,
        (disabled || loading) && { opacity: 0.6 },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel={title}
    >
      {loading ? <ActivityIndicator color={colors.black} /> : <Text style={[styles.text, isPrimary ? styles.textPrimary : styles.textOutline]}>{title}</Text>}
    </TouchableOpacity>
  );
}
const styles = StyleSheet.create({
  base: { height: 52, borderRadius: radius.pill, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.lg },
  primary: { backgroundColor: colors.lime },
  outline: { backgroundColor: "transparent", borderWidth: 1.5, borderColor: colors.line },
  ghost: { backgroundColor: "transparent" },
  text: { fontSize: 16, fontFamily: font.semibold },
  textPrimary: { color: colors.black },
  textOutline: { color: colors.black },
});
