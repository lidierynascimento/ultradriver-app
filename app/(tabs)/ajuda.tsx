import React, { useState } from "react";
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { ChevronRight, Mail, BookOpen } from "lucide-react-native";
import { colors, font } from "../../src/theme/tokens";

const questions = [
  { title: "Como solicitar uma viagem?", answer: "Na Home, toque em “Para onde vamos?”, busque o destino, escolha a categoria e confira a estimativa antes de solicitar." },
  { title: "Como acompanhar minhas viagens?", answer: "Abra a aba Atividades para consultar viagens em andamento e o histórico." },
  { title: "Onde vejo meu saldo?", answer: "Na aba Carteira você encontra o saldo e as movimentações disponíveis." },
  { title: "Como acessar minha conta?", answer: "Toque no seu avatar no canto superior direito da Home para acessar seus dados e locais salvos." },
];

export default function Ajuda() {
  const [open, setOpen] = useState<number | null>(null);
  const contact = async () => {
    try { await Linking.openURL("mailto:suporte@ultradriver.com.br?subject=Suporte%20Ultra%20Driver"); }
    catch { Alert.alert("Suporte", "Envie um e-mail para suporte@ultradriver.com.br."); }
  };
  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.title}>Ajuda</Text>
        <Text style={s.subtitle}>Como podemos ajudar?</Text>
        <Pressable onPress={contact} accessibilityRole="button" style={s.contact}>
          <View style={s.contactIcon}><Mail size={23} color={colors.black} /></View>
          <View style={{ flex: 1 }}><Text style={s.contactTitle}>Fale conosco</Text><Text style={s.contactSub}>Enviar e-mail para o suporte</Text></View>
          <ChevronRight size={20} color={colors.black} />
        </Pressable>
        <View style={s.heading}><BookOpen size={21} color={colors.black} /><Text style={s.section}>Perguntas frequentes</Text></View>
        {questions.map((q, i) => (
          <View key={q.title} style={s.item}>
            <Pressable onPress={() => setOpen(open === i ? null : i)} accessibilityRole="button" accessibilityState={{ expanded: open === i }} style={s.question}>
              <Text style={s.questionText}>{q.title}</Text>
              <ChevronRight size={19} color={colors.black} style={{ transform: [{ rotate: open === i ? "90deg" : "0deg" }] }} />
            </Pressable>
            {open === i ? <Text style={s.answer}>{q.answer}</Text> : null}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  content: { padding: 20, paddingBottom: 32 },
  title: { fontFamily: font.bold, fontSize: 30, color: colors.black },
  subtitle: { fontFamily: font.regular, fontSize: 15, color: colors.muted, marginBottom: 22 },
  contact: { flexDirection: "row", alignItems: "center", gap: 12, borderRadius: 18, backgroundColor: "#E1F78E", padding: 16 },
  contactIcon: { width: 42, height: 42, borderRadius: 13, backgroundColor: "#C4F000", alignItems: "center", justifyContent: "center" },
  contactTitle: { fontFamily: font.semibold, fontSize: 16, color: colors.black },
  contactSub: { fontFamily: font.regular, fontSize: 12, color: colors.text },
  heading: { flexDirection: "row", alignItems: "center", gap: 9, marginTop: 26, marginBottom: 12 },
  section: { fontFamily: font.bold, fontSize: 18, color: colors.black },
  item: { backgroundColor: colors.white, borderRadius: 14, borderWidth: 1, borderColor: colors.line, marginBottom: 9 },
  question: { flexDirection: "row", alignItems: "center", gap: 10, padding: 15 },
  questionText: { flex: 1, fontFamily: font.medium, fontSize: 14, color: colors.text },
  answer: { fontFamily: font.regular, fontSize: 13, lineHeight: 21, color: colors.muted, paddingHorizontal: 15, paddingBottom: 15 },
});
