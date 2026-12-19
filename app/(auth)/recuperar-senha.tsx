import { frontendPreview } from "../../src/preview/mode";
import React, { useState } from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import { useSignIn } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { Input } from "../../src/components/Input";
import { Button } from "../../src/components/Button";
import { colors, font } from "../../src/theme/tokens";

export default function Screen() {
  return frontendPreview ? <View style={{ flex: 1, padding: 32, justifyContent: "center" }}><Text>Disponível ao conectar o Clerk.</Text><PreviewBack /></View> : <RealRecuperarSenha />;
}

function RealRecuperarSenha() {
  const { signIn, isLoaded } = useSignIn();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const sendCode = async () => {
    if (!isLoaded) return;
    setLoading(true); setError(null);
    try {
      await signIn.create({ strategy: "reset_password_email_code", identifier: email.trim() });
      setSent(true);
      setOk("Código enviado para seu e-mail.");
    } catch (e: any) {
      setError(e?.errors?.[0]?.longMessage || "Não foi possível enviar o código.");
    } finally { setLoading(false); }
  };

  const reset = async () => {
    if (!isLoaded) return;
    setLoading(true); setError(null);
    try {
      const attempt = await signIn.attemptFirstFactor({ strategy: "reset_password_email_code", code: code.trim(), password: newPassword });
      if (attempt.status === "complete") {
        setOk("Senha redefinida. Faça login com a nova senha.");
        setTimeout(() => router.replace("/(auth)/login"), 800);
      } else {
        setError("Não foi possível concluir. Tente novamente.");
      }
    } catch (e: any) {
      setError(e?.errors?.[0]?.longMessage || "Código inválido ou senha fraca.");
    } finally { setLoading(false); }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Recuperar senha</Text>
      <Text style={styles.subtitle}>Informe seu e-mail para receber o código de redefinição.</Text>
      {error ? <View style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
      {ok ? <View style={styles.okBox}><Text style={styles.okText}>{ok}</Text></View> : null}

      <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="seu@email.com" />
      {!sent ? (
        <Button title="Enviar código" onPress={sendCode} loading={loading} disabled={!email} />
      ) : (
        <>
          <Input label="Código" value={code} onChangeText={setCode} keyboardType="number-pad" placeholder="000000" />
          <Input label="Nova senha" value={newPassword} onChangeText={setNewPassword} secureTextEntry secureToggle placeholder="Nova senha" />
          <Button title="Redefinir senha" onPress={reset} loading={loading} disabled={!code || newPassword.length < 8} />
        </>
      )}
    </ScrollView>
  );
}
const styles = StyleSheet.create({
  container: { padding: 24, paddingTop: 80, backgroundColor: colors.bg, flexGrow: 1 },
  title: { fontSize: 28, fontFamily: font.bold, color: colors.black },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 8, marginBottom: 24 },
  errorBox: { backgroundColor: "#FDECEC", borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { color: "#B42318", fontFamily: font.regular, fontSize: 13 },
  okBox: { backgroundColor: "#ECFDF3", borderRadius: 12, padding: 12, marginBottom: 14 },
  okText: { color: "#067647", fontFamily: font.regular, fontSize: 13 },
});

function PreviewBack() {
  const router = useRouter();
  return <Button title="Voltar ao login" onPress={() => router.replace("/(auth)/login")} />;
}
