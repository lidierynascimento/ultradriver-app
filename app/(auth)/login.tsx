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
  const [verifying, setVerifying] = useState(false);
  const [code, setCode] = useState("");

  async function finish() {
    const result = await signIn.finalize({ navigate: ({ session }) => {
      if (session?.currentTask) { setError("Existe uma tarefa pendente nesta sessão."); return; }
      router.replace("/(tabs)");
    }});
    if (result.error) setError(errorMessage(result.error));
  }

  async function sendCode() {
    const result = await signIn.mfa.sendEmailCode();
    if (result.error) { setError(errorMessage(result.error)); return false; }
    return true;
  }

  async function submit() {
    setError(undefined);
    try {
      if (verifying) {
        if (!code.trim()) return setError("Informe o código recebido por e-mail.");
        const result = await signIn.mfa.verifyEmailCode({ code: code.trim() });
        if (result.error) return setError(errorMessage(result.error));
      } else {
        if (!email.trim() || !password) return setError("Informe e-mail e senha.");
        const result = await signIn.password({ emailAddress: email.trim(), password });
        if (result.error) return setError(errorMessage(result.error));
        if (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") {
          if (!signIn.supportedSecondFactors?.some(f => f.strategy === "email_code")) {
            return setError("Sua conta exige outro método de verificação. Entre em contato com o suporte.");
          }
          if (await sendCode()) setVerifying(true);
          return;
        }
      }
      if (signIn.status !== "complete") return setError("A verificação ainda não foi concluída.");
      await finish();
    } catch (e) { setError(errorMessage(e)); }
  }

  return <AuthForm title={verifying ? "Verificar acesso" : "Entrar"} subtitle={verifying ? "Digite o código enviado para " + email : "Acesse sua conta de passageiro"} error={error} busy={fetchStatus === "fetching"}
    action={verifying ? "Confirmar código" : "Entrar"} onAction={submit}
    footer={verifying ? <AuthLink text="Voltar ao login" onPress={() => { signIn.reset(); setVerifying(false); setCode(""); setError(undefined); }}/>
      : <AuthLink text="Ainda não tem conta? Cadastre-se" onPress={() => router.push("/(auth)/signup")}/>}>
    {verifying ? <>
      <Field label="Código de verificação" kind="code" value={code} onChange={setCode}/>
      <AuthLink text="Reenviar código" onPress={() => { setError(undefined); void sendCode().catch(e => setError(errorMessage(e))); }}/>
    </> : <>
      <Field label="E-mail" kind="email" value={email} onChange={setEmail}/>
      <Field label="Senha" kind="password" value={password} onChange={setPassword}/>
      <AuthLink text="Esqueci minha senha" onPress={() => router.push("/(auth)/recuperar-senha")}/>
    </>}
  </AuthForm>;
}
