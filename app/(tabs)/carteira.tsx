import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Check, ChevronDown, CreditCard, Wallet, X } from "lucide-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { walletApi } from "../../src/services/endpoints";
import { api } from "../../src/services/api";
import { frontendPreview } from "../../src/preview/mode";
import { formatBRL } from "../../src/services/format";
import { colors, font } from "../../src/theme/tokens";
import { Button } from "../../src/components/Button";

const keyTypes = ["CPF", "E-mail", "Telefone", "Chave aleatória"] as const;
type KeyType = typeof keyTypes[number];
type CardKind = "credito" | "debito";
type Method = "pix" | CardKind;
type SavedCard = { last4: string; holder: string };
const methodNames: Record<Method, string> = { pix: "Pix", credito: "Cartão de crédito", debito: "Cartão de débito" };

export default function Carteira() {
  const qc = useQueryClient();
  const wallet = useQuery({ queryKey: ["wallet"], queryFn: walletApi.get });
  const [type, setType] = useState<KeyType>("CPF");
  const [expanded, setExpanded] = useState(false);
  const [key, setKey] = useState("");
  const [identity, setIdentity] = useState<{ type: KeyType; key: string } | null>(null);
  const [cards, setCards] = useState<Partial<Record<CardKind, SavedCard>>>({});
  const [editing, setEditing] = useState<CardKind | null>(null);
  const [error, setError] = useState("");
  const [recharge, setRecharge] = useState(false);
  const [step, setStep] = useState<"valor" | "pagamento" | "confirmar">("valor");
  const [amount, setAmount] = useState("");
  const [cents, setCents] = useState(0);
  const [method, setMethod] = useState<Method | null>(null);
  const [rechargeError, setRechargeError] = useState("");

  const topup = useMutation({
    mutationFn: () => api.post("/wallet/topup", { amountCents: cents, method }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["wallet"] });
      setRecharge(false);
      const receiptIdentity = method === "pix" && identity ? `\nIdentificação Pix: ${identity.type} · ••••${identity.key.slice(-4)}` : "";
      Alert.alert("Recibo de demonstração", `Recarga de ${formatBRL(cents)}\nForma: ${method ? methodNames[method] : ""}${receiptIdentity}\nNenhum pagamento real foi feito.`);
    },
    onError: () => setRechargeError("Não foi possível simular a recarga."),
  });
  const openRecharge = () => {
    setAmount(""); setCents(0); setMethod(null); setStep("valor"); setRechargeError(""); setRecharge(true);
  };
  const simulate = () => {
    const value = Math.round(Number(amount.replace(",", ".")) * 100);
    if (!Number.isSafeInteger(value) || value <= 0) { setRechargeError("Informe um valor válido."); return; }
    setCents(value); setRechargeError(""); setStep("pagamento");
  };
  const saveIdentity = () => {
    const value = key.trim();
    const valid = type === "CPF" ? value.replace(/\D/g, "").length === 11
      : type === "E-mail" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
      : type === "Telefone" ? value.replace(/\D/g, "").length >= 10
      : value.length >= 8;
    if (!valid) { setError("Informe uma chave compatível com o tipo selecionado."); return; }
    if (!frontendPreview) { setError("O cadastro de identificação aguarda integração com o backend."); return; }
    setIdentity({ type, key: value }); setError(""); setKey(""); setExpanded(false);
  };

  return <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
    <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
      <Text style={s.title}>Carteira</Text>
      <View style={s.balance}>
        <View style={s.balanceTop}><Wallet size={25} color={colors.black} />
          <Pressable onPress={openRecharge} accessibilityRole="button" style={s.badge}><Text style={s.badgeText}>＋ Carregar</Text></Pressable>
        </View>
        <Text style={s.label}>Saldo disponível</Text>
        <Text style={s.value}>{wallet.isLoading ? "..." : wallet.isError ? "Indisponível" : formatBRL(wallet.data?.balanceCents ?? 0)}</Text>
      </View>
      <Text style={s.section}>Formas de pagamento</Text>
      <View style={s.card}>
        <Text style={s.cardTitle}>Pix</Text>
        <Text style={s.note}>Sua chave identifica você para a emissão do recibo.</Text>
        {identity ? <Text style={s.saved}><Check size={16} color="#397000" /> Chave cadastrada · {identity.type}</Text> : null}
        <Text style={s.fieldLabel}>Tipo de chave Pix</Text>
        <Pressable style={s.select} onPress={() => setExpanded(!expanded)} accessibilityRole="button" accessibilityState={{ expanded }}>
          <Text style={s.fieldText}>{type}</Text><ChevronDown size={19} color={colors.black} />
        </Pressable>
        {expanded ? <View style={s.options}>{keyTypes.map(t => <Pressable key={t} style={s.option} onPress={() => { setType(t); setKey(""); setExpanded(false); }}>
          <Text style={s.fieldText}>{t}</Text>{type === t ? <Check size={18} color={colors.black} /> : null}
        </Pressable>)}</View> : null}
        <Text style={s.fieldLabel}>Chave Pix</Text>
        <TextInput style={s.input} value={key} onChangeText={setKey} placeholder={`Digite sua chave (${type})`} autoCapitalize="none" />
        {error ? <Text style={s.error}>{error}</Text> : null}
        <Button title="Salvar chave Pix" onPress={saveIdentity} variant="outline" style={{ marginTop: 10 }} />
      </View>
      {(["credito", "debito"] as const).map(kind => <View key={kind} style={s.card}>
        <Pressable onPress={() => setEditing(editing === kind ? null : kind)} accessibilityRole="button" accessibilityState={{ expanded: editing === kind }} style={s.cardHeader}>
          <CreditCard size={22} color={colors.black} />
          <View style={{ flex: 1 }}><Text style={s.cardTitle}>{methodNames[kind]}</Text>
            <Text style={s.note}>{cards[kind] ? `Cadastrado · final ${cards[kind]?.last4}` : "Cadastrar cartão"}</Text>
          </View><ChevronDown size={20} color={colors.black} />
        </Pressable>
        {editing === kind ? <CardForm onSave={(card) => { setCards(prev => ({ ...prev, [kind]: card })); setEditing(null); }} /> : null}
      </View>)}
      {frontendPreview ? <Text style={s.note}>Prévia local. Use dados fictícios. Nenhum pagamento real será realizado.</Text> : null}
    </ScrollView>
    <Modal visible={recharge} animationType="slide" onRequestClose={() => setRecharge(false)}>
      <SafeAreaView style={s.safe}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
            <View style={s.cardHeader}><Text style={[s.title, { flex: 1 }]}>Carregar carteira</Text>
              <Pressable onPress={() => setRecharge(false)} accessibilityLabel="Fechar"><X size={24} color={colors.black} /></Pressable>
            </View>
            {step === "valor" ? <>
              <Text style={s.fieldLabel}>Valor da recarga</Text>
              <TextInput style={s.input} value={amount} onChangeText={setAmount} placeholder="R$ 0,00" keyboardType="decimal-pad" />
              <Button title="Simular recarga" onPress={simulate} style={{ marginTop: 16 }} />
            </> : step === "pagamento" ? <>
              <Text style={s.cardTitle}>Recarga de {formatBRL(cents)}</Text>
              <Text style={s.section}>Escolha como pagar</Text>
              {(["pix", "credito", "debito"] as const).map(m => {
                const available = m === "pix" || !!cards[m];
                return <Pressable key={m} disabled={!available} onPress={() => { setMethod(m); setStep("confirmar"); }} style={[s.select, { marginBottom: 10 }, !available && { opacity: 0.5 }]}>
                  <Text style={s.fieldText}>{methodNames[m]}</Text><Text style={s.note}>{m === "pix" ? "Selecionar" : available ? `Final ${cards[m]?.last4}` : "Cadastre primeiro"}</Text>
                </Pressable>;
              })}
              <Button title="Alterar valor" variant="outline" onPress={() => setStep("valor")} />
            </> : <>
              <Text style={s.cardTitle}>Confirmar recarga</Text>
              <Text style={s.value}>{formatBRL(cents)}</Text>
              <Text style={s.note}>Pagamento por {method ? methodNames[method] : ""}</Text>
              {method === "pix" && !identity ? <Text style={s.note}>Cadastre sua chave Pix na Carteira para identificação no recibo.</Text> : null}
              {method === "pix" && !identity ?
                <Button title="Cadastrar chave Pix" onPress={() => setRecharge(false)} style={{ marginTop: 16 }} /> :
                frontendPreview ? <Button title="Confirmar simulação" onPress={() => topup.mutate()} loading={topup.isPending} style={{ marginTop: 16 }} /> :
                <Text style={s.note}>Pagamento real aguarda integração com o provedor.</Text>}
              <Button title="Voltar às formas de pagamento" variant="outline" onPress={() => setStep("pagamento")} style={{ marginTop: 10 }} />
            </>}
            {rechargeError ? <Text style={s.error}>{rechargeError}</Text> : null}
            {frontendPreview ? <Text style={s.note}>Simulação local, sem cobrança real.</Text> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

function CardForm({ onSave }: { onSave: (card: SavedCard) => void }) {
  const [holder, setHolder] = useState("");
  const [number, setNumber] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvv, setCvv] = useState("");
  const [error, setError] = useState("");
  const save = () => {
    const digits = number.replace(/\D/g, "");
    if (!holder.trim() || digits.length < 13 || digits.length > 19 || !/^\d{2}\/\d{2}$/.test(expiry) || cvv.length < 3) {
      setError("Preencha os dados do cartão de demonstração."); return;
    }
    if (!frontendPreview) { setError("O cadastro aguarda integração com um provedor de cartões."); return; }
    onSave({ holder: holder.trim(), last4: digits.slice(-4) });
    setNumber(""); setCvv(""); setExpiry("");
  };
  return <View style={s.form}>
    <Text style={s.fieldLabel}>Nome no cartão</Text><TextInput style={s.input} value={holder} onChangeText={setHolder} placeholder="Nome do titular" />
    <Text style={s.fieldLabel}>Número do cartão</Text><TextInput style={s.input} value={number} onChangeText={setNumber} keyboardType="number-pad" maxLength={19} placeholder="Número fictício" />
    <View style={{ flexDirection: "row", gap: 10 }}>
      <View style={{ flex: 1 }}><Text style={s.fieldLabel}>Validade</Text><TextInput style={s.input} value={expiry} onChangeText={v => { const n = v.replace(/\D/g, "").slice(0, 4); setExpiry(n.length > 2 ? n.slice(0, 2) + "/" + n.slice(2) : n); }} placeholder="MM/AA" keyboardType="number-pad" /></View>
      <View style={{ flex: 1 }}><Text style={s.fieldLabel}>CVV</Text><TextInput style={s.input} value={cvv} onChangeText={v => setCvv(v.replace(/\D/g, "").slice(0, 4))} secureTextEntry keyboardType="number-pad" maxLength={4} placeholder="•••" /></View>
    </View>
    <Text style={s.note}>Use apenas dados fictícios. Número completo e CVV não são salvos.</Text>
    {error ? <Text style={s.error}>{error}</Text> : null}
    <Button title="Cadastrar cartão" onPress={save} variant="outline" />
  </View>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg }, content: { padding: 20, paddingBottom: 32 },
  title: { fontFamily: font.bold, fontSize: 30, color: colors.black, marginBottom: 18 },
  balance: { backgroundColor: "#C4F000", borderRadius: 22, padding: 22, gap: 6 },
  balanceTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 8 },
  badge: { backgroundColor: "#111", borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  badgeText: { fontFamily: font.semibold, color: "#C4F000", fontSize: 14 },
  label: { fontFamily: font.medium, fontSize: 15, color: colors.black },
  value: { fontFamily: font.bold, fontSize: 34, color: colors.black },
  section: { fontFamily: font.bold, fontSize: 20, color: colors.black, marginTop: 22, marginBottom: 10 },
  card: { backgroundColor: colors.white, borderRadius: 17, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: colors.line },
  cardHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardTitle: { fontFamily: font.semibold, fontSize: 17, color: colors.black },
  fieldLabel: { fontFamily: font.medium, fontSize: 13, color: colors.text, marginTop: 10, marginBottom: 5 },
  select: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, borderRadius: 12, padding: 13 },
  options: { backgroundColor: colors.white, borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", padding: 12 },
  fieldText: { fontFamily: font.regular, color: colors.text, fontSize: 14 },
  input: { backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 14, height: 48, fontFamily: font.regular, color: colors.text },
  form: { paddingTop: 6, gap: 7 },
  note: { fontFamily: font.regular, fontSize: 12, color: colors.muted, marginVertical: 5 },
  saved: { fontFamily: font.medium, fontSize: 12, color: "#397000" },
  error: { color: colors.danger, fontFamily: font.regular, fontSize: 12 },
});
