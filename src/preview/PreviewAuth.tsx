import React, { useState } from "react";
import { Image, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { Lock, Mail, User } from "lucide-react-native";
import { Input } from "../components/Input";
import { Button } from "../components/Button";
import { useSession } from "../auth/Session";
import { colors, font } from "../theme/tokens";

export function PreviewAuth({ signup = false }: { signup?: boolean }) {
  const router = useRouter();
  const { startPreviewSession } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const enter = () => {
    if (signup && !name.trim()) return setError("Informe seu nome.");
    if (!email.includes("@")) return setError("Informe um e-mail válido.");
    if (password.length < 8) return setError("Use uma senha de pelo menos 8 caracteres.");
    startPreviewSession(signup ? name.trim() : "Passageiro Ultra Driver", email.trim());
    router.replace("/(tabs)");
  };
  return <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
    <ScrollView contentContainerStyle={s.container} keyboardShouldPersistTaps="handled">
      <Image source={require("../../assets/images/logo-ultradriver.png")} style={s.logo} resizeMode="contain" />
      <Text style={s.title}>{signup ? "Criar conta" : "Entrar"}</Text>
      <Text style={s.subtitle}>{signup ? "Cadastre-se para começar" : "Entre na sua conta"}</Text>
      <Text style={s.notice}>Prévia local · use dados fictícios</Text>
      {signup ? <Input label="Nome completo" value={name} onChangeText={setName} placeholder="Digite seu nome completo" left={<User size={20} color="#222" />} /> : null}
      <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Digite seu e-mail" left={<Mail size={20} color="#222" />} />
      <Input label="Senha" value={password} onChangeText={setPassword} secureTextEntry secureToggle placeholder="Digite sua senha" left={<Lock size={20} color="#222" />} />
      {error ? <Text style={s.error}>{error}</Text> : null}
      <Button title={signup ? "Criar conta" : "Entrar"} onPress={enter} />
      {!signup ? <TouchableOpacity style={s.demo} onPress={() => { startPreviewSession("Passageiro Ultra Driver", "demo@ultradriver.local"); router.replace("/(tabs)"); }}><Text style={s.link}>Explorar demonstração</Text></TouchableOpacity> : null}
      <TouchableOpacity style={s.demo} onPress={() => router.replace(signup ? "/(auth)/login" : "/(auth)/signup")}>
        <Text style={s.link}>{signup ? "Já tem uma conta? Entrar" : "Ainda não tem conta? Cadastre-se"}</Text>
      </TouchableOpacity>
    </ScrollView>
  </KeyboardAvoidingView>;
}
const s = StyleSheet.create({
  container: { padding: 24, paddingTop: 64, paddingBottom: 40 },
  logo: { width: 190, height: 70, alignSelf: "center", marginBottom: 28 },
  title: { fontFamily: font.bold, fontSize: 30, color: colors.black, textAlign: "center" },
  subtitle: { fontFamily: font.regular, fontSize: 15, color: colors.text, textAlign: "center", marginBottom: 12 },
  notice: { fontFamily: font.medium, fontSize: 12, color: colors.muted, textAlign: "center", marginBottom: 22 },
  error: { color: colors.danger, marginBottom: 12 },
  demo: { alignItems: "center", paddingVertical: 12 },
  link: { fontFamily: font.semibold, color: colors.black, fontSize: 14, textDecorationLine: "underline" },
});
