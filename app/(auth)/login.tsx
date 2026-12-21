import React, { useEffect, useState } from "react";
import { useAuth, useSignIn } from "@clerk/expo";
import { useRouter } from "expo-router";
import { AuthForm, AuthLink, Field, errorMessage } from "../../src/AuthForm";
export default function Login() {
  return <LiveLogin/>;
}
function LiveLogin() {
  const { signIn, fetchStatus } = useSignIn();
  const { isLoaded, isSignedIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  useEffect(() => { if (isLoaded && isSignedIn) router.replace("/(tabs)"); }, [isLoaded, isSignedIn, router]);
  async function submit() {
    if (!email.trim() || !password) return setError("Informe e-mail e senha.");
    setError(undefined);
    try {
      const result = await signIn.password({ identifier: email.trim(), password });
      if (result.error) return setError(errorMessage(result.error));
      if (signIn.status !== "complete") return setError("Sua conta exige uma etapa adicional de verificação. Verifique as opções de acesso no Clerk.");
      await signIn.finalize({ navigate: ({ session }) => {
        if (session?.currentTask) { setError("Existe uma tarefa pendente nesta sessão."); return; }
        router.replace("/(tabs)");
      }});
    } catch (e) { setError(errorMessage(e)); }
  }
  return <AuthForm title="Entrar" subtitle="Acesse sua conta de passageiro" error={error} busy={fetchStatus === "fetching"}
    action="Entrar" onAction={submit} footer={<AuthLink text="Ainda não tem conta? Cadastre-se" onPress={() => router.push("/(auth)/signup")}/>}>
    <Field label="E-mail" kind="email" value={email} onChange={setEmail}/>
    <Field label="Senha" kind="password" value={password} onChange={setPassword}/>
    <AuthLink text="Esqueci minha senha" onPress={() => router.push("/(auth)/recuperar-senha")}/>
  </AuthForm>;
}
