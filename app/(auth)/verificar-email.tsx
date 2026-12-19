import { frontendPreview } from "../../src/preview/mode";
import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useSignUp } from "@clerk/clerk-expo";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Input } from "../../src/components/Input";
import { Button } from "../../src/components/Button";
import { colors, font } from "../../src/theme/tokens";
import { meApi } from "../../src/services/endpoints";

export default function Screen() {
  return frontendPreview ? <View style={{ flex: 1, padding: 32, justifyContent: "center" }}><Text>Disponível ao conectar o Clerk.</Text><PreviewBack /></View> : <RealVerificarEmail />;
}

function RealVerificarEmail() {
  const { signUp, setActive, isLoaded } = useSignUp();
  const router = useRouter();
  const params = useLocalSearchParams<{ fullName?: string; phone?: string; email?: string }>();
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onVerify = async () => {
    if (!isLoaded) return;
    setLoading(true); setError(null);
    try {
      const attempt = await signUp.attemptEmailAddressVerification({ code: code.trim() });
      if (attempt.status === "complete") {
        await setActive({ session: attempt.createdSessionId });
        // sync profile to backend (idempotent)
        try {
          await meApi.sync({
            fullName: params.fullName || "Usuário Ultra",
            phone: params.phone || null,
            acceptedTerms: true,
            acceptedPrivacy: true,
            email: params.email || null,
          });
        } catch {
          // non-blocking: backend may not be configured yet in dev
        }
        router.replace("/(tabs)");
      } else {
        setError("Verificação pendente. Confira o código e tente novamente.");
      }
    } catch (e: any) {
      setError(e?.errors?.[0]?.longMessage || "Código inválido. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Verifique seu e-mail</Text>
      <Text style={styles.subtitle}>Enviamos um código para {params.email || "seu e-mail"}. Digite abaixo para concluir.</Text>
      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
      <Input label="Código de verificação" value={code} onChangeText={setCode} keyboardType="number-pad" placeholder="000000" />
      <Button title="Confirmar e entrar" onPress={onVerify} loading={loading} disabled={code.length < 4} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 80, backgroundColor: colors.bg, flexGrow: 1 },
  title: { fontSize: 28, fontFamily: font.bold, color: colors.black },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 8, marginBottom: 24 },
  errorBox: { backgroundColor: "#FDECEC", borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { color: "#B42318", fontFamily: font.regular, fontSize: 13 },
});

function PreviewBack() {
  const router = useRouter();
  return <Button title="Voltar ao login" onPress={() => router.replace("/(auth)/login")} />;
}
