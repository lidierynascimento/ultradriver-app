import { frontendPreview } from "../../src/preview/mode";
import { PreviewAuth } from "../../src/preview/PreviewAuth";
import React, { useState } from "react";
import { View, Text, Image, StyleSheet, ScrollView, TouchableOpacity, KeyboardAvoidingView, Platform } from "react-native";
import { useSignUp } from "@clerk/clerk-expo";
import { useRouter, Link } from "expo-router";
import { Input } from "../../src/components/Input";
import { Button } from "../../src/components/Button";
import { colors, font, spacing } from "../../src/theme/tokens";
import { Check, User, Mail, Lock } from "lucide-react-native";

export default function Screen() {
  return frontendPreview ? <PreviewAuth signup /> : <RealSignup />;
}

function RealSignup() {
  const { signUp, isLoaded } = useSignUp();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async () => {
    setError(null);
    if (!fullName.trim()) return setError("Informe seu nome completo.");
    if (!email.trim()) return setError("Informe um e-mail válido.");
    if (phone.replace(/\D/g, "").length < 10) return setError("Informe um telefone com DDD.");
    if (password.length < 8) return setError("A senha deve ter pelo menos 8 caracteres.");
    if (password !== confirm) return setError("As senhas não conferem.");
    if (!terms || !privacy) return setError("Aceite os Termos de uso e a Política de privacidade.");
    if (!isLoaded) return;

    setLoading(true);
    try {
      await signUp.create({
        emailAddress: email.trim(),
        password,
        firstName: fullName.trim().split(" ")[0],
        lastName: fullName.trim().split(" ").slice(1).join(" ") || undefined,
      });
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      router.push({
        pathname: "/(auth)/verificar-email",
        params: { fullName, phone, email: email.trim() },
      });
    } catch (e: any) {
      setError(e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || "Não foi possível criar sua conta.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Image source={require("../../assets/images/logo-ultradriver.png")} style={styles.logo} resizeMode="contain" />
        <Text style={styles.title}>Criar conta</Text>
        <Text style={styles.subtitle}>Cadastre-se para começar</Text>

        {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

        <Input left={<User size={20} color="#222" />} label="Nome completo" value={fullName} onChangeText={setFullName} placeholder="Digite seu nome completo" />
        <Input left={<Mail size={20} color="#222" />} label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Digite seu e-mail" />
        <Input label="Telefone (com DDD)" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Digite seu telefone" />
        <Input left={<Lock size={20} color="#222" />} label="Senha" value={password} onChangeText={setPassword} placeholder="Mínimo 8 caracteres" secureTextEntry secureToggle />
        <Input label="Confirmar senha" value={confirm} onChangeText={setConfirm} placeholder="Repita a senha" secureTextEntry secureToggle />

        <CheckRow checked={terms} onPress={() => setTerms((v) => !v)} label="Li e aceito os Termos de uso" />
        <CheckRow checked={privacy} onPress={() => setPrivacy((v) => !v)} label="Li e aceito a Política de privacidade" />

        <Button title="Criar conta" onPress={onSubmit} loading={loading} style={styles.submitBtn} />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Já tem uma conta? </Text>
          <Link href="/(auth)/login" asChild>
            <TouchableOpacity><Text style={styles.linkBold}>Entrar</Text></TouchableOpacity>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function CheckRow({ checked, onPress, label }: { checked: boolean; onPress: () => void; label: string }) {
  return (
    <TouchableOpacity onPress={onPress} style={styles.checkRow} accessibilityRole="checkbox" accessibilityState={{ checked }}>
      <View style={[styles.box, checked && styles.boxOn]}>{checked ? <Check size={14} color={colors.black} /> : null}</View>
      <Text style={styles.checkLabel}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 64, paddingBottom: 40 },
  logo: { width: 190, height: 70, alignSelf: "center", marginBottom: 24 },
  title: { textAlign: "center", fontSize: 30, fontFamily: font.bold, color: colors.black },
  subtitle: { textAlign: "center", fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 6, marginBottom: 24 },
  errorBox: { backgroundColor: "#FDECEC", borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { color: "#B42318", fontFamily: font.regular, fontSize: 13 },
  checkRow: { flexDirection: "row", alignItems: "center", marginBottom: 10 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: colors.line, alignItems: "center", justifyContent: "center", marginRight: 10, backgroundColor: colors.white },
  boxOn: { backgroundColor: colors.lime, borderColor: colors.lime },
  checkLabel: { flex: 1, fontFamily: font.regular, color: colors.text, fontSize: 13 },
  footerRow: { flexDirection: "row", justifyContent: "center", marginTop: 22 },
  submitBtn: { marginTop: 10 },
  footerText: { color: colors.muted, fontFamily: font.regular, fontSize: 14 },
  linkBold: { color: colors.black, fontFamily: font.semibold, fontSize: 14, textDecorationLine: "underline" },
});

