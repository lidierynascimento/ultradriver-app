import React, { useEffect, useState } from "react";
import { Image, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";

type Item = { id: string; kind: "ad" | "publication"; title: string; body?: string | null; imageUrl: string; linkUrl?: string | null };
export function AppContentFeed({ load, compact = false }: { load: () => Promise<{ data: Item[] }>; compact?: boolean }) {
  const [items, setItems] = useState<Item[]>([]);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let active = true;
    const refresh = () => { void load().then(r => { if (active) setItems(Array.isArray(r.data) ? r.data : []); }).catch(() => {}); };
    refresh(); const timer = setInterval(refresh, 120000);
    return () => { active = false; clearInterval(timer); };
  }, [load]);
  if (!items.length) return null;
  const cards = items.map(item => <Pressable key={item.id} style={s.card} disabled={!item.linkUrl}
    onPress={() => { if (item.linkUrl?.startsWith("https://")) void Linking.openURL(item.linkUrl).catch(() => {}); }}>
    <Image source={{ uri: item.imageUrl }} style={s.image} resizeMode="cover" />
    <View style={s.copy}><Text style={s.kind}>{item.kind === "ad" ? "Anúncio" : "Publicação"}</Text>
      <Text style={s.title}>{item.title}</Text>{item.body ? <Text style={s.body}>{item.body}</Text> : null}</View>
  </Pressable>);
  if (compact) return <>
    <Pressable style={s.button} onPress={() => setOpen(true)} accessibilityRole="button"><Text style={s.title}>Novidades</Text></Pressable>
    <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
      <View style={s.modal}><Pressable style={s.button} onPress={() => setOpen(false)}><Text style={s.title}>Fechar</Text></Pressable>
        <ScrollView>{cards}</ScrollView></View>
    </Modal>
  </>;
  return <View style={s.feed}>{cards}</View>;
}
const s = StyleSheet.create({
  feed: { paddingHorizontal: 12, gap: 10, marginTop: 10 },
  card: { backgroundColor: "#fff", borderWidth: 1, borderColor: "#B9C5A8", borderRadius: 14, overflow: "hidden", marginBottom: 10 },
  image: { width: "100%", height: 140, backgroundColor: "#eff7d5" },
  copy: { padding: 12, gap: 4 }, kind: { fontSize: 11, color: "#587000", fontWeight: "700" },
  title: { fontSize: 15, color: "#161b12", fontWeight: "700" }, body: { fontSize: 13, color: "#455140" },
  button: { alignSelf: "flex-start", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: "#C7F20B", borderWidth: 2, borderColor: "#161b12" },
  modal: { flex: 1, backgroundColor: "#f5f7f2", padding: 20, paddingTop: 55, gap: 12 },
});
