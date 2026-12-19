import { frontendPreview } from "../../src/preview/mode";
import { PreviewAuth } from "../../src/preview/PreviewAuth";
import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, KeyboardAvoidingView, Platform } from "react-native";
import { useSignIn, useSSO } from "@clerk/clerk-expo";
import { Link, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import { Mail, Lock } from "lucide-react-native";
import { Input } from "../../src/components/Input";
import { Button } from "../../src/components/Button";
import { colors, font, spacing } from "../../src/theme/tokens";

WebBrowser.maybeCompleteAuthSession();

export default function Screen() {
  return frontendPreview ? <PreviewAuth /> : <RealLogin />;
}

function RealLogin() {
  const { signIn, setActive, isLoaded } = useSignIn();
  const { startSSOFlow } = useSSO();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSignIn = async () => {
    if (!isLoaded) return;
    setLoading(true); setError(null);
    try {
      const attempt = await signIn.create({ identifier: email.trim(), password });
      if (attempt.status === "complete") {
        await setActive({ session: attempt.createdSessionId });
        router.replace("/(tabs)");
      } else {
        setError("Verificação adicional necessária. Conclua o acesso pelo fluxo indicado.");
      }
    } catch (e: any) {
      setError(e?.errors?.[0]?.longMessage || e?.errors?.[0]?.message || "Não foi possível entrar. Verifique seus dados.");
    } finally {
      setLoading(false);
    }
  };

  const onGoogle = async () => {
    setError(null);
    try {
      const { createdSessionId, setActive: ssoSetActive } = await startSSOFlow({
        strategy: "oauth_google",
        redirectUrl: Linking.createURL("/(tabs)", { scheme: "ultradriver" }),
      });
      if (createdSessionId && ssoSetActive) {
        await ssoSetActive({ session: createdSessionId });
        router.replace("/(tabs)");
      }
    } catch (e: any) {
      setError(e?.errors?.[0]?.longMessage || "Login com Google não configurado ou indisponível.");
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Image source={require("../../assets/images/logo-ultradriver.png")} style={styles.logo} resizeMode="contain" />
        <Text style={styles.title}>Entrar</Text>
        <Text style={styles.subtitle}>Entre na sua conta</Text>

        {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}

        <Input left={<Mail size={20} color="#222" />} label="E-mail ou telefone" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Digite seu e-mail ou telefone" />
        <Input left={<Lock size={20} color="#222" />} label="Senha" value={password} onChangeText={setPassword} placeholder="Digite sua senha" secureTextEntry secureToggle />

        <TouchableOpacity onPress={() => router.push("/(auth)/recuperar-senha")} style={{ alignSelf: "flex-end", marginBottom: 16 }}>
          <Text style={styles.link}>Esqueci minha senha</Text>
        </TouchableOpacity>

        <Button title="Entrar" onPress={onSignIn} loading={loading} disabled={!email || !password} />

        <View style={styles.footerRow}>
          <Text style={styles.footerText}>Ainda não tem conta? </Text>
          <Link href="/(auth)/signup" asChild>
            <TouchableOpacity><Text style={styles.linkBold}>Cadastre-se</Text></TouchableOpacity>
          </Link>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 64, paddingBottom: 40 },
  logo: { width: 190, height: 70, alignSelf: "center", marginBottom: 32 },
  title: { fontSize: 30, fontFamily: font.bold, color: colors.black, textAlign: "center" },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted, textAlign: "center", marginTop: 6, marginBottom: 28 },
  link: { color: colors.muted, fontFamily: font.medium, fontSize: 13 },
  linkBold: { color: colors.black, fontFamily: font.semibold, fontSize: 14, textDecorationLine: "underline" },
  dividerRow: { flexDirection: "row", alignItems: "center", marginVertical: 18 },
  divider: { flex: 1, height: 1, backgroundColor: colors.line },
  dividerText: { marginHorizontal: 12, color: colors.muted, fontFamily: font.regular },
  footerRow: { flexDirection: "row", justifyContent: "center", marginTop: 22 },
  footerText: { color: colors.muted, fontFamily: font.regular, fontSize: 14 },
  errorBox: { backgroundColor: "#FDECEC", borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { color: "#B42318", fontFamily: font.regular, fontSize: 13 },
});
