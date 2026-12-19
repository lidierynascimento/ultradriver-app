import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, Mail, Shield, BriefcaseBusiness, FileText, User, X, ShieldAlert } from "lucide-react-native";
import { useMutation } from "@tanstack/react-query";
import { colors, font } from "../../src/theme/tokens";
import { supportApi, type TicketCategory } from "../../src/services/support";
import { frontendPreview } from "../../src/preview/mode";
import { Button } from "../../src/components/Button";
import { TrafficSign } from "../../src/components/TrafficSign";

const options = [
  { id: "sos", title: "SOS", description: "Preciso de ajuda urgente", icon: Shield, shape: "triangle" },
  { id: "objeto", title: "Esqueci algo na viagem", description: "Relatar objeto perdido", icon: BriefcaseBusiness, shape: "circle" },
  { id: "anunciar", title: "Quero anunciar", description: "Falar sobre publicidade", icon: FileText, shape: "square" },
  { id: "parceiro", title: "Quero ser parceiro", description: "Enviar interesse em parceria", icon: User, shape: "circle" },
  { id: "denuncia", title: "Denúncias", description: "Relatar uma irregularidade ou conduta inadequada", icon: ShieldAlert, shape: "triangle" },
] as const;

export default function Ajuda() {
  const [visible, setVisible] = useState(false);
  const [category, setCategory] = useState<TicketCategory | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const selected = options.find(o => o.id === category);
  const close = () => { setVisible(false); setCategory(null); setMessage(""); setError(""); };
  const open = (id: TicketCategory | null) => { setCategory(id); setMessage(""); setError(""); setVisible(true); };
  const ticket = useMutation({
    mutationFn: () => supportApi.create({ category: category!, message: message.trim() }),
    onSuccess: (data) => {
      close();
      Alert.alert(frontendPreview ? "Chamado de demonstração criado" : "Chamado enviado", `Protocolo: ${data.protocol}`);
    },
    onError: () => setError("Não foi possível enviar o chamado. Tente novamente."),
  });
  const submit = () => {
    if (!category || message.trim().length < 10) { setError("Descreva a solicitação com pelo menos 10 caracteres."); return; }
    setError(""); ticket.mutate();
  };
  const callEmergency = async () => {
    try { await Linking.openURL("tel:190"); }
    catch { Alert.alert("Emergência", "Em caso de risco imediato, ligue 190."); }
  };

  return <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
    <ScrollView contentContainerStyle={s.content}>
      <Text style={s.title}>Ajuda</Text>
      <Text style={s.subtitle}>Suporte Ultra Driver</Text>
      <Pressable onPress={() => open(null)} accessibilityRole="button" style={s.contact}>
        <TrafficSign shape="square" icon={Mail} />
        <View style={{ flex: 1 }}><Text style={s.contactTitle}>Fale conosco</Text><Text style={s.contactSub}>Abrir um chamado para o suporte</Text></View>
        <ChevronRight size={20} color={colors.black} />
      </Pressable>
      <Text style={s.section}>Como podemos ajudar?</Text>
      {options.map(({ id, title, description, icon: Icon, shape }) => (
        <Pressable key={id} onPress={() => open(id)} accessibilityRole="button" style={s.item}>
          <TrafficSign shape={shape} icon={Icon} />
          <View style={{ flex: 1 }}><Text style={s.optionTitle}>{title}</Text><Text style={s.optionSub}>{description}</Text></View>
          <ChevronRight size={19} color={colors.black} />
        </Pressable>
      ))}
    </ScrollView>
    <Modal visible={visible} animationType="slide" onRequestClose={close}>
      <SafeAreaView style={s.safe}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={s.form} keyboardShouldPersistTaps="handled">
            <View style={s.formHeader}>
              <Text style={s.title}>{selected ? selected.title : "Fale conosco"}</Text>
              <Pressable onPress={close} accessibilityLabel="Fechar chamado" hitSlop={12}><X size={25} color={colors.black} /></Pressable>
            </View>
            {!category ? <>
              <Text style={s.subtitle}>Escolha o motivo do chamado.</Text>
              {options.map(o => <Pressable key={o.id} style={s.item} onPress={() => setCategory(o.id)}>
                <TrafficSign shape={o.shape} icon={o.icon} size={40} /><Text style={[s.optionTitle, { flex: 1 }]}>{o.title}</Text><ChevronRight size={19} color={colors.black} />
              </Pressable>)}
            </> : <>
              <Text style={s.subtitle}>Descreva o que aconteceu para nossa equipe.</Text>
              {category === "sos" ? <View style={s.warning}>
                <Text style={s.warningText}>Em caso de risco imediato, ligue para a polícia pelo 190. O chamado pode levar tempo para ser atendido.</Text>
                <Pressable onPress={callEmergency} accessibilityRole="button"><Text style={s.call}>Ligar 190</Text></Pressable>
              </View> : null}
              <Text style={s.optionTitle}>Descrição</Text>
              <TextInput style={s.input} value={message} onChangeText={setMessage} multiline maxLength={2000} placeholder="Escreva os detalhes do chamado" placeholderTextColor="#777" textAlignVertical="top" />
              {frontendPreview ? <Text style={s.optionSub}>Prévia local. Nenhum chamado será enviado ao suporte.</Text> : null}
              {error ? <Text style={s.error}>{error}</Text> : null}
              <Button title="Enviar chamado" onPress={submit} loading={ticket.isPending} style={{ marginTop: 18 }} />
              <Pressable onPress={() => { setCategory(null); setError(""); }} style={{ alignSelf: "center", padding: 16 }}><Text style={s.optionTitle}>Trocar motivo</Text></Pressable>
            </>}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 32 },
  form: { padding: 20, paddingBottom: 32 },
  formHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontFamily: font.bold, fontSize: 28, color: colors.black, flexShrink: 1 },
  subtitle: { fontFamily: font.regular, fontSize: 15, color: colors.muted, marginBottom: 22 },
  contact: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, backgroundColor: "#E1F78E", padding: 16 },
  contactIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: "#C4F000", alignItems: "center", justifyContent: "center" },
  contactTitle: { fontFamily: font.semibold, fontSize: 16, color: colors.black },
  contactSub: { fontFamily: font.regular, fontSize: 12, color: colors.text },
  section: { fontFamily: font.bold, fontSize: 18, color: colors.black, marginTop: 24, marginBottom: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, marginBottom: 10 },
  optionIcon: { width: 42, height: 42, borderRadius: 12, backgroundColor: "#E8F7B5", alignItems: "center", justifyContent: "center" },
  sosIcon: { backgroundColor: "#FEE4E2" },
  optionTitle: { fontFamily: font.semibold, fontSize: 15, color: colors.black },
  optionSub: { fontFamily: font.regular, fontSize: 12, color: colors.muted },
  warning: { padding: 14, backgroundColor: "#FEE4E2", borderRadius: 14, marginBottom: 20 },
  warningText: { fontFamily: font.regular, fontSize: 13, color: "#912018" },
  call: { fontFamily: font.bold, color: "#B42318", marginTop: 8 },
  input: { minHeight: 130, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, marginTop: 8, marginBottom: 8, fontFamily: font.regular, color: colors.text },
  error: { color: colors.danger, fontFamily: font.regular, marginTop: 8 },
});
