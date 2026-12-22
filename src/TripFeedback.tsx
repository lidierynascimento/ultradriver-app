import React, { useState } from "react";
import { Alert, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";

export const reasons = [
  ["changed_plans", "Mudei meus planos"], ["wrong_address", "Endereço incorreto"],
  ["long_wait", "Demora na espera"], ["passenger_absent", "Passageiro ausente"],
  ["vehicle_issue", "Problema com o veículo"], ["safety", "Questão de segurança"], ["other", "Outro motivo"],
] as const;
export function CancelSheet({ visible, actor, onClose, onConfirm }: {
  visible: boolean; actor: "passenger" | "driver"; onClose: () => void;
  onConfirm: (reason: string, detail?: string) => Promise<void>;
}) {
  const [reason, setReason] = useState(""), [detail, setDetail] = useState(""), [busy, setBusy] = useState(false);
  const options = reasons.filter(([id]) => actor === "driver" || !["passenger_absent", "vehicle_issue"].includes(id));
  function close() { if (!busy) { setReason(""); setDetail(""); onClose(); } }
  async function confirm() {
    if (!reason || (reason === "other" && !detail.trim())) return;
    setBusy(true);
    try { await onConfirm(reason, detail.trim() || undefined); setReason(""); setDetail(""); onClose(); }
    catch (e) { Alert.alert("Cancelamento", e instanceof Error ? e.message : "Tente novamente."); }
    finally { setBusy(false); }
  }
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
    <View style={s.overlay}><View style={s.sheet}>
      <Text style={s.title}>Por que cancelar?</Text>
      <ScrollView keyboardShouldPersistTaps="handled" style={{ flexGrow: 0 }}>
        {options.map(([id, label]) => <Pressable key={id} onPress={() => setReason(id)} style={[s.option, reason === id && s.selected]}><Text style={s.label}>{label}</Text></Pressable>)}
        {reason === "other" && <TextInput style={s.input} value={detail} onChangeText={setDetail} placeholder="Descreva o motivo" maxLength={300} multiline/>}
      </ScrollView>
      <Pressable disabled={busy || !reason || (reason === "other" && !detail.trim())} onPress={() => void confirm()} style={[s.primary, (!reason || busy) && { opacity: .5 }]}><Text style={s.label}>{busy ? "Cancelando..." : "Confirmar cancelamento"}</Text></Pressable>
      <Pressable onPress={close} style={s.option}><Text style={s.label}>Voltar</Text></Pressable>
    </View></View>
  </Modal>;
}
export function RatingSheet({ visible, title, onClose, onRate }: {
  visible: boolean; title: string; onClose: () => void; onRate: (rating: number) => Promise<unknown>;
}) {
  const [rating, setRating] = useState(0), [busy, setBusy] = useState(false);
  function close() { setRating(0); onClose(); }
  async function submit() {
    if (!rating) return;
    setBusy(true);
    try { await onRate(rating); close(); } catch (e) { Alert.alert("Avaliação", e instanceof Error ? e.message : "Tente novamente."); }
    finally { setBusy(false); }
  }
  return <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
    <View style={s.overlay}><View style={s.sheet}>
      <Text style={s.title}>{title}</Text><Text>Seu feedback é opcional.</Text>
      <View style={{ flexDirection: "row", justifyContent: "center", gap: 8 }}>
        {[1,2,3,4,5].map(n => <Pressable key={n} accessibilityLabel={n + " estrelas"} onPress={() => setRating(n)}><Text style={{ fontSize: 34, color: n <= rating ? "#83A900" : "#777" }}>★</Text></Pressable>)}
      </View>
      <Pressable disabled={!rating || busy} onPress={() => void submit()} style={[s.primary, (!rating || busy) && { opacity: .5 }]}><Text style={s.label}>Enviar avaliação</Text></Pressable>
      <Pressable onPress={close} style={s.option}><Text style={s.label}>Pular</Text></Pressable>
    </View></View>
  </Modal>;
}
const s = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,.45)" },
  sheet: { backgroundColor: "#FFF", padding: 20, paddingBottom: 32, gap: 10, borderTopWidth: 2, borderColor: "#111" },
  title: { fontSize: 22, fontWeight: "900", color: "#111" },
  option: { padding: 12, borderWidth: 1, borderColor: "#CCC", borderRadius: 10, marginVertical: 3, alignItems: "center" },
  selected: { backgroundColor: "#E5F79B", borderColor: "#111" },
  label: { color: "#111", fontWeight: "800" },
  primary: { backgroundColor: "#B6FF2E", padding: 14, borderWidth: 2, borderColor: "#111", borderRadius: 12, alignItems: "center" },
  input: { borderWidth: 1, borderColor: "#999", padding: 10, borderRadius: 8 },
});
