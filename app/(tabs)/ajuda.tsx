import React, { useState } from "react";
import { Alert, Image, KeyboardAvoidingView, Linking, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, Mail, Shield, BriefcaseBusiness, FileText, User, X, ShieldAlert } from "lucide-react-native";
import { useMutation } from "@tanstack/react-query";
import * as ImagePicker from "expo-image-picker";
import { colors, font } from "../../src/theme/tokens";
import { supportApi, type TicketCategory, type Artwork } from "../../src/services/support";
import { frontendPreview } from "../../src/preview/mode";
import { Button } from "../../src/components/Button";
import { TrafficSign } from "../../src/components/TrafficSign";

const options = [
  { id: "sos", title: "SOS", description: "Preciso de ajuda urgente", icon: Shield, shape: "square" },
  { id: "objeto", title: "Esqueci algo na viagem", description: "Relatar objeto perdido", icon: BriefcaseBusiness, shape: "circle" },
  { id: "anunciar", title: "Quero anunciar", description: "Solicitar orçamento", icon: FileText, shape: "square" },
  { id: "parceiro", title: "Quero ser parceiro", description: "Conhecer o app do motorista", icon: User, shape: "circle" },
  { id: "denuncia", title: "Denúncias", description: "Relatar uma irregularidade ou conduta inadequada", icon: ShieldAlert, shape: "triangle" },
] as const;
const driverUrl = process.env.EXPO_PUBLIC_DRIVER_APP_URL || "";

export default function Ajuda() {
  const [category, setCategory] = useState<TicketCategory | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [days, setDays] = useState("");
  const [artwork, setArtwork] = useState<Artwork | null>(null);
  const [error, setError] = useState("");
  const selected = options.find(o => o.id === category);
  const open = (id: TicketCategory) => { setSubject(""); setMessage(""); setDays(""); setArtwork(null); setError(""); setCategory(id); };
  const close = () => setCategory(null);
  const ticket = useMutation({
    mutationFn: () => supportApi.create({
      category: category!, message: message.trim(),
      ...(category === "contato" ? { subject: subject.trim() } : {}),
      ...(category === "anunciar" ? { campaignDays: Number(days), ...(artwork ? { artwork } : {}) } : {}),
    }),
    onSuccess: data => { close(); Alert.alert(frontendPreview ? "Chamado de demonstração criado" : "Solicitação enviada", `Protocolo: ${data.protocol}`); },
    onError: () => setError("Não foi possível enviar. Tente novamente."),
  });
  const submit = () => {
    if (!category) return;
    if (category === "contato" && !subject.trim()) { setError("Informe o assunto."); return; }
    if (category === "anunciar") {
      if (!Number.isInteger(Number(days)) || Number(days) < 1) { setError("Informe a duração em dias."); return; }
      if (!artwork && !message.trim()) { setError("Adicione uma arte ou mensagem para o anúncio."); return; }
    } else if (message.trim().length < 10) { setError("Descreva a solicitação com pelo menos 10 caracteres."); return; }
    setError(""); ticket.mutate();
  };
  const pickArt = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85 });
      if (!result.canceled && result.assets[0]) {
        const a = result.assets[0];
        setArtwork({ uri: a.uri, name: a.fileName || "arte.jpg", mimeType: a.mimeType || "image/jpeg" });
      }
    } catch { setError("Não foi possível abrir a galeria."); }
  };
  const openDriver = async () => {
    if (!/^https:\/\//i.test(driverUrl)) { Alert.alert("App Motorista", "O link de download ainda não foi configurado."); return; }
    try { await Linking.openURL(driverUrl); } catch { Alert.alert("App Motorista", "Não foi possível abrir o link."); }
  };
  const callEmergency = async () => {
    try { await Linking.openURL("tel:190"); } catch { Alert.alert("Emergência", "Em caso de risco imediato, ligue 190."); }
  };

  return <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
    <ScrollView contentContainerStyle={s.content}>
      <Text style={s.title}>Ajuda</Text><Text style={s.subtitle}>Suporte Ultra Driver</Text>
      <Pressable onPress={() => open("contato")} accessibilityRole="button" style={s.contact}>
        <TrafficSign shape="square" icon={Mail} />
        <View style={{ flex: 1 }}><Text style={s.optionTitle}>Fale conosco</Text><Text style={s.optionSub}>Abrir um chamado para o suporte</Text></View>
        <ChevronRight size={20} color={colors.black} />
      </Pressable>
      <Text style={s.section}>Como podemos ajudar?</Text>
      {options.map(({ id, title, description, icon, shape }) => <Pressable key={id} onPress={() => open(id)} accessibilityRole="button" style={s.item}>
        <TrafficSign shape={shape} icon={icon} /><View style={{ flex: 1 }}><Text style={s.optionTitle}>{title}</Text><Text style={s.optionSub}>{description}</Text></View>
        <ChevronRight size={19} color={colors.black} />
      </Pressable>)}
    </ScrollView>
    <Modal visible={category !== null} animationType="slide" presentationStyle="fullScreen" onRequestClose={close}>
      <SafeAreaView style={s.safe}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
            <View style={s.header}><Text style={[s.title, { flex: 1 }]}>{selected?.title || "Fale conosco"}</Text>
              <Pressable onPress={close} accessibilityLabel="Fechar chamado" hitSlop={12}><X size={25} color={colors.black} /></Pressable>
            </View>
            {category === "sos" ? <View style={s.warning}>
              <Text style={s.warningText}>Em caso de risco imediato, ligue 190. O chamado pode levar tempo para ser atendido.</Text>
              <Pressable onPress={callEmergency}><Text style={s.call}>Ligar 190</Text></Pressable>
            </View> : null}
            {category === "parceiro" ? <View style={s.item}>
              <TrafficSign shape="circle" icon={User} /><View style={{ flex: 1 }}><Text style={s.optionTitle}>App Motorista</Text>
                <Pressable onPress={openDriver} accessibilityRole="link"><Text style={s.link}>{driverUrl ? "Baixar aplicativo" : "Link de download indisponível"}</Text></Pressable>
              </View>
            </View> : null}
            {category === "contato" ? <>
              <Text style={s.label}>Assunto</Text>
              <TextInput style={s.field} value={subject} onChangeText={setSubject} placeholder="Como podemos ajudar?" maxLength={120} />
            </> : null}
            {category === "anunciar" ? <>
              <Text style={s.label}>Arte do anúncio</Text>
              <Pressable style={s.item} onPress={pickArt} accessibilityRole="button">
                <FileText size={22} color={colors.black} /><Text style={[s.optionTitle, { flex: 1 }]}>{artwork ? "Trocar arte" : "Selecionar imagem"}</Text>
              </Pressable>
              {artwork ? <View style={s.header}><Image source={{ uri: artwork.uri }} style={s.thumbnail} /><Pressable onPress={() => setArtwork(null)}><Text style={s.link}>Remover arte</Text></Pressable></View> : null}
            </> : null}
            <Text style={s.label}>{category === "anunciar" ? "Mensagem do anúncio" : "Descrição"}</Text>
            <TextInput style={[s.field, s.multiline]} value={message} onChangeText={setMessage} multiline maxLength={2000} placeholder={category === "anunciar" ? "Escreva a mensagem ou envie uma arte" : "Descreva sua solicitação"} textAlignVertical="top" />
            {category === "anunciar" ? <>
              <Text style={s.label}>Duração do anúncio em dias</Text>
              <TextInput style={s.field} value={days} onChangeText={setDays} keyboardType="number-pad" placeholder="Ex.: 7" maxLength={4} />
            </> : null}
            {frontendPreview ? <Text style={s.note}>Prévia local. O chamado não será enviado ao suporte.</Text> : null}
            {error ? <Text style={s.error}>{error}</Text> : null}
            <Button title={category === "anunciar" ? "Enviar solicitação de orçamento" : "Enviar chamado"} onPress={submit} loading={ticket.isPending} style={{ marginTop: 18 }} />
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg }, content: { padding: 20, paddingBottom: 32 },
  title: { fontFamily: font.bold, fontSize: 28, color: colors.black }, subtitle: { fontFamily: font.regular, fontSize: 15, color: colors.muted, marginBottom: 22 },
  contact: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, backgroundColor: "#E1F78E", padding: 16 },
  section: { fontFamily: font.bold, fontSize: 18, color: colors.black, marginTop: 24, marginBottom: 12 },
  item: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 15, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, marginBottom: 10 },
  optionTitle: { fontFamily: font.semibold, fontSize: 15, color: colors.black }, optionSub: { fontFamily: font.regular, fontSize: 12, color: colors.muted },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 18 },
  label: { fontFamily: font.semibold, fontSize: 14, color: colors.text, marginTop: 12, marginBottom: 6 },
  field: { fontFamily: font.regular, color: colors.text, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 14, minHeight: 48 },
  multiline: { minHeight: 120 }, thumbnail: { width: 100, height: 70, borderRadius: 10 },
  note: { fontFamily: font.regular, fontSize: 12, color: colors.muted, marginTop: 12 },
  link: { fontFamily: font.medium, color: colors.black, textDecorationLine: "underline", marginTop: 4 },
  warning: { padding: 14, backgroundColor: "#FEE4E2", borderRadius: 14, marginBottom: 12 },
  warningText: { fontFamily: font.regular, fontSize: 13, color: "#912018" }, call: { fontFamily: font.bold, color: "#B42318", marginTop: 8 },
  error: { color: colors.danger, fontFamily: font.regular, marginTop: 8 },
});
