import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Eye, EyeOff, Lock, Mail, User } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type FieldProps = { label: string; value: string; onChange: (v: string) => void; kind?: "email" | "password" | "name" | "code" };
export function Field({ label, value, onChange, kind = "name" }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const Icon = kind === "email" ? Mail : kind === "password" ? Lock : User;
  return <View style={s.field}>
    <Text style={s.label}>{label}</Text>
    <View style={s.inputRow}>
      {kind !== "code" && <Icon size={20} color="#111"/>}
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} autoCapitalize={kind === "name" ? "words" : "none"}
        keyboardType={kind === "email" ? "email-address" : kind === "code" ? "number-pad" : "default"}
        secureTextEntry={kind === "password" && !visible} placeholder={label} placeholderTextColor="#666"
        autoComplete={kind === "email" ? "email" : kind === "password" ? "current-password" : "off"} style={s.input}/>
      {kind === "password" && <Pressable accessibilityLabel={visible ? "Ocultar senha" : "Mostrar senha"} onPress={() => setVisible(!visible)} hitSlop={8}>{visible ? <EyeOff size={20} color="#111"/> : <Eye size={20} color="#111"/>}</Pressable>}
    </View>
  </View>;
}
export function AuthForm({ title, subtitle, children, error, busy, action, onAction, footer }: {
  title: string; subtitle: string; children: React.ReactNode; error?: string; busy?: boolean;
  action: string; onAction: () => void; footer: React.ReactNode;
}) {
  return <SafeAreaView style={s.page}><KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : "height"}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag">
      <Image source={require("../assets/images/logo-ultradriver.png")} style={s.logo} resizeMode="contain"/>
      <Text style={s.title}>{title}</Text><Text style={s.subtitle}>{subtitle}</Text>
      {error ? <Text accessibilityRole="alert" style={s.error}>{error}</Text> : null}
      {children}
      <Pressable disabled={busy} onPress={onAction} style={[s.button, busy && { opacity: .6 }]}><Text style={s.buttonText}>{busy ? "Aguarde..." : action}</Text></Pressable>
      <View style={s.footer}>{footer}</View>
    </ScrollView>
  </KeyboardAvoidingView></SafeAreaView>;
}
export function AuthLink({ text, onPress }: { text: string; onPress: () => void }) {
  return <Pressable onPress={onPress} style={{ paddingVertical: 5 }}><Text style={s.link}>{text}</Text></Pressable>;
}
export function errorMessage(error: unknown) {
  if (error && typeof error === "object") {
    const e = error as { message?: string; longMessage?: string; errors?: Array<{ message?: string; longMessage?: string }> };
    const detail = e.errors?.[0];
    return detail?.longMessage || detail?.message || e.longMessage || e.message || "Não foi possível concluir. Tente novamente.";
  }
  return typeof error === "string" ? error : "Não foi possível concluir. Tente novamente.";
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#F7F7F4" },
  content: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 24, paddingVertical: 24, gap: 12 },
  logo: { width: 190, height: 70, alignSelf: "center", marginBottom: 8 },
  mark: { alignSelf: "center", backgroundColor: "#C7F20B", borderWidth: 2.5, borderColor: "#111", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 6, marginBottom: 8 },
  markText: { fontSize: 23, fontWeight: "900", fontStyle: "italic", color: "#111" },
  title: { fontSize: 30, fontWeight: "900", textAlign: "center", color: "#111" },
  subtitle: { fontSize: 15, textAlign: "center", color: "#444", marginBottom: 12 },
  field: { gap: 5 }, label: { fontSize: 15, fontWeight: "800", color: "#111" },
  inputRow: { minHeight: 52, flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 13, borderWidth: 1.5, borderColor: "#111", borderRadius: 12, backgroundColor: "#FFF" },
  input: { flex: 1, fontSize: 16, color: "#111", paddingVertical: 10 },
  button: { backgroundColor: "#C7F20B", borderWidth: 2.5, borderColor: "#111", borderRadius: 12, minHeight: 52, alignItems: "center", justifyContent: "center", marginTop: 8 },
  buttonText: { fontSize: 18, fontWeight: "900", color: "#111" },
  footer: { alignItems: "center" }, link: { fontSize: 15, fontWeight: "800", color: "#111", textDecorationLine: "underline" },
  error: { backgroundColor: "#FCE8E6", color: "#9E2119", padding: 10, borderRadius: 8 }
});
