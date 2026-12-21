import { Redirect } from "expo-router";
// A verificação agora acontece no próprio formulário de cadastro.
export default function VerificarEmail() { return <Redirect href="/(auth)/signup"/>; }
