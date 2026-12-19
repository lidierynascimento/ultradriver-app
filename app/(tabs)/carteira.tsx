import React, { useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronDown, Check, Wallet } from "lucide-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { walletApi } from "../../src/services/endpoints";
import { api } from "../../src/services/api";
import { frontendPreview } from "../../src/preview/mode";
import { formatBRL } from "../../src/services/format";
import { colors, font } from "../../src/theme/tokens";
import { Button } from "../../src/components/Button";

const keyTypes = ["CPF", "E-mail", "Telefone", "Chave aleatória"] as const;
type KeyType = typeof keyTypes[number];

export default function Carteira() {
  const qc = useQueryClient();
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: walletApi.get });
  const [type, setType] = useState<KeyType>("CPF");
  const [expanded, setExpanded] = useState(false);
  const [key, setKey] = useState("");
  const [amount, setAmount] = useState("");
  const [loadingForm, setLoadingForm] = useState(false);
  const [error, setError] = useState("");
  const topup = useMutation({
    mutationFn: (amountCents: number) => api.post("/wallet/topup", { amountCents }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["wallet"] });
      setKey(""); setAmount(""); setLoadingForm(false); setError("");
      Alert.alert("Recarga simulada", "O saldo de demonstração foi atualizado.");
    },
    onError: () => setError("Não foi possível simular a recarga."),
  });
  const submit = () => {
    const cents = Math.round(Number(amount.replace(",", ".")) * 100);
    if (!key.trim() || !Number.isFinite(cents) || cents <= 0) {
      setError("Informe a chave Pix e um valor válido."); return;
    }
    if (!frontendPreview) { setError("A recarga Pix aguarda integração com o provedor de pagamentos."); return; }
    setError(""); topup.mutate(cents);
  };
  return <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Carteira</Text>
      <View style={s.balance}>
        <Wallet size={25} color={colors.black} />
        <Text style={s.label}>Saldo disponível</Text>
        <Text style={s.value}>{wallet.isLoading ? "..." : wallet.isError ? "Indisponível" : formatBRL(wallet.data?.balanceCents ?? 0)}</Text>
      </View>
      <Text style={s.section}>Carregar carteira</Text>
      <Pressable style={s.pixRow} onPress={() => setLoadingForm(!loadingForm)} accessibilityRole="button" accessibilityState={{ expanded: loadingForm }}>
        <Text style={s.pixTitle}>Pix</Text><ChevronDown size={22} color={colors.black} />
      </Pressable>
      {loadingForm ? <View style={s.form}>
        <Text style={s.fieldLabel}>Tipo de chave Pix</Text>
        <Pressable style={s.select} onPress={() => setExpanded(!expanded)} accessibilityRole="button">
          <Text style={s.fieldText}>{type}</Text><ChevronDown size={19} color={colors.black} />
        </Pressable>
        {expanded ? <View style={s.options}>{keyTypes.map(t => <Pressable key={t} style={s.option} onPress={() => { setType(t); setKey(""); setExpanded(false); }}>
          <Text style={s.fieldText}>{t}</Text>{type === t ? <Check size={18} color={colors.black} /> : null}
        </Pressable>)}</View> : null}
        <Text style={s.fieldLabel}>Chave Pix</Text>
        <TextInput style={s.input} value={key} onChangeText={setKey} placeholder={`Digite sua chave (${type})`} autoCapitalize="none" />
        <Text style={s.fieldLabel}>Valor da recarga</Text>
        <TextInput style={s.input} value={amount} onChangeText={setAmount} placeholder="R$ 0,00" keyboardType="decimal-pad" />
        {frontendPreview ? <Text style={s.note}>Prévia local. Nenhum pagamento real será realizado.</Text> : null}
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button title={frontendPreview ? "Simular recarga" : "Continuar"} onPress={submit} loading={topup.isPending} />
      </View> : null}
    </ScrollView>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg }, content: { padding: 20, paddingBottom: 32 },
  title: { fontFamily: font.bold, fontSize: 30, color: colors.black, marginBottom: 20 },
  balance: { backgroundColor: "#C4F000", borderRadius: 22, padding: 22, gap: 6 },
  label: { fontFamily: font.medium, fontSize: 15, color: colors.black },
  value: { fontFamily: font.bold, fontSize: 36, color: colors.black },
  section: { fontFamily: font.bold, fontSize: 20, color: colors.black, marginTop: 24, marginBottom: 12 },
  pixRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: colors.white, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.line },
  pixTitle: { fontFamily: font.semibold, fontSize: 16, color: colors.black },
  form: { paddingTop: 8, gap: 9 }, fieldLabel: { fontFamily: font.medium, fontSize: 13, color: colors.text, marginTop: 6 },
  select: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 12, padding: 13 },
  options: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  fieldText: { fontFamily: font.regular, color: colors.text, fontSize: 14 },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, height: 48, fontFamily: font.regular, color: colors.text },
  note: { fontFamily: font.regular, fontSize: 12, color: colors.muted }, error: { color: colors.danger },
});
