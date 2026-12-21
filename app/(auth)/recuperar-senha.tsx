import React, { useState } from "react";
import { useSignIn } from "@clerk/expo";
import { useRouter } from "expo-router";
import { AuthForm, AuthLink, Field, errorMessage } from "../../src/AuthForm";
export default function Recuperar() { return <ResetForm/>; }
function ResetForm() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string>();
  async function submit() {
    setError(undefined);
    try {
      if (step === 0) {
        if (!email.trim()) return setError("Informe seu e-mail.");
        const created = await signIn.create({ identifier: email.trim() });
        if (created.error) return setError(errorMessage(created.error));
        const sent = await signIn.resetPasswordEmailCode.sendCode();
        if (sent.error) return setError(errorMessage(sent.error));
        setStep(1);
      } else if (step === 1) {
        const verified = await signIn.resetPasswordEmailCode.verifyCode({ code: code.trim() });
        if (verified.error) return setError(errorMessage(verified.error));
        if (signIn.status !== "needs_new_password") return setError("Não foi possível verificar o código.");
        setStep(2);
      } else {
        if (password.length < 8) return setError("Use pelo menos 8 caracteres.");
        const reset = await signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: true });
        if (reset.error) return setError(errorMessage(reset.error));
        if (signIn.status !== "complete") return setError("A sessão exige verificação adicional.");
        await signIn.finalize({ navigate: ({ session }) => {
          if (session?.currentTask) { setError("Existe uma tarefa pendente nesta sessão."); return; }
          router.replace("/(tabs)");
        }});
      }
    } catch (e) { setError(errorMessage(e)); }
  }
  return <AuthForm title="Recuperar senha" subtitle={step === 0 ? "Informe seu e-mail" : step === 1 ? "Digite o código enviado para " + email : "Escolha uma nova senha"}
    error={error} busy={fetchStatus === "fetching"} action={["Enviar código", "Verificar código", "Redefinir senha"][step]} onAction={submit}
    footer={<AuthLink text="Voltar ao login" onPress={() => router.replace("/(auth)/login")}/>}>
    {step === 0 ? <Field label="E-mail" kind="email" value={email} onChange={setEmail}/> :
      step === 1 ? <Field label="Código" kind="code" value={code} onChange={setCode}/> :
      <Field label="Nova senha" kind="password" value={password} onChange={setPassword}/>}
  </AuthForm>;
}
