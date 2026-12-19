import React, { useState } from "react";
import { View, TextInput, Text, StyleSheet, TouchableOpacity, TextInputProps } from "react-native";
import { colors, font, radius, spacing } from "../theme/tokens";
import { Eye, EyeOff } from "lucide-react-native";

type Props = TextInputProps & { label?: string; error?: string; right?: React.ReactNode; left?: React.ReactNode; secureToggle?: boolean };
export function Input({ label, error, style, secureToggle, secureTextEntry, left, right, ...props }: Props) {
  const [hidden, setHidden] = useState(!!secureTextEntry);
  const isSecure = secureToggle ? hidden : secureTextEntry;
  return (
    <View style={{ marginBottom: spacing.md }}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.wrap, error ? styles.wrapError : null]}>
        {left ? <View style={{ marginRight: 10 }}>{left}</View> : null}
        <TextInput
          placeholderTextColor="#9AA09A"
          style={[styles.input, style]}
          secureTextEntry={isSecure}
          {...props}
        />
        {right}
        {secureToggle ? (
          <TouchableOpacity onPress={() => setHidden((v) => !v)} hitSlop={10} accessibilityLabel={hidden ? "Mostrar senha" : "Ocultar senha"}>
            {hidden ? <EyeOff size={20} color={colors.muted} /> : <Eye size={20} color={colors.muted} />}
          </TouchableOpacity>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}
const styles = StyleSheet.create({
  label: { fontFamily: font.medium, fontSize: 13, color: colors.text, marginBottom: 6 },
  wrap: { flexDirection: "row", alignItems: "center", backgroundColor: "#F0F0F1", borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, height: 52 },
  wrapError: { borderColor: colors.danger },
  input: { flex: 1, fontFamily: font.regular, fontSize: 15, color: colors.text },
  error: { marginTop: 6, color: colors.danger, fontFamily: font.regular, fontSize: 12 },
});
