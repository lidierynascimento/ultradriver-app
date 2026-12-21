import React, { useState } from "react";
import { useSignUp } from "@clerk/expo";
import { useRouter } from "expo-router";
import { AuthForm, AuthLink, Field, errorMessage } from "../../src/AuthForm";
export default function Cadastro() { return <LiveSignup/>; }
function LiveSignup() {
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState<string>();
  async function submit() {
    setError(undefined);
    try {
      if (verifying) {
        if (!code.trim()) return setError("Informe o código recebido.");
        const result = await signUp.verifications.verifyEmailCode({ code: code.trim() });
        if (result.error) return setError(errorMessage(result.error));
        if (signUp.status !== "complete") {
          const fields = signUp.missingFields?.join(", ");
          return setError(fields ? "O Clerk exige dados adicionais: " + fields + ". Confira a configuração de cadastro." : "O cadastro ainda precisa de verificação.");
        }
        await signUp.finalize({ navigate: ({ session }) => {
          if (session?.currentTask) { setError("Existe uma tarefa pendente nesta sessão."); return; }
          router.replace("/(tabs)");
        }});
      } else {
        if (name.trim().length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Informe nome e e-mail válidos.");
        if (password.length < 8) return setError("Use ao menos 8 caracteres na senha.");
        const [firstName, ...rest] = name.trim().split(/\s+/);
        const result = await signUp.password({ emailAddress: email.trim(), password, firstName, lastName: rest.join(" ") || undefined });
        if (result.error) return setError(errorMessage(result.error));
        const sent = await signUp.verifications.sendEmailCode();
        if (sent.error) return setError(errorMessage(sent.error));
        setVerifying(true);
      }
    } catch (e) { setError(errorMessage(e)); }
  }
  async function resend() {
    try {
      const result = await signUp.verifications.sendEmailCode();
      setError(result.error ? errorMessage(result.error) : undefined);
    } catch (e) { setError(errorMessage(e)); }
  }
  return <AuthForm title={verifying ? "Verificar e-mail" : "Criar conta"} subtitle={verifying ? "Digite o código enviado para " + email : "Cadastre-se como passageiro"}
    error={error} busy={fetchStatus === "fetching"} action={verifying ? "Confirmar e entrar" : "Criar conta"} onAction={submit}
    footer={<AuthLink text="Já tem conta? Entrar" onPress={() => router.replace("/(auth)/login")}/>}>
    {verifying ? <><Field label="Código de verificação" kind="code" value={code} onChange={setCode}/>
      <AuthLink text="Reenviar código" onPress={resend}/></> : <>
      <Field label="Nome completo" value={name} onChange={setName}/>
      <Field label="E-mail" kind="email" value={email} onChange={setEmail}/>
      <Field label="Senha" kind="password" value={password} onChange={setPassword}/>
    </>}
  </AuthForm>;
}
