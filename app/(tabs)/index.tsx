import { AppContentFeed } from "../../src/AppContentFeed";
import { api } from "../../src/services/api";
import { frontendPreview } from "../../src/preview/mode";
import React, { useState } from "react";
import { Alert, Image, Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { BookOpen, BriefcaseBusiness, ChevronRight, GraduationCap, Search, X } from "lucide-react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSession } from "../../src/auth/Session";
import { useQuery } from "@tanstack/react-query";
import { placesApi } from "../../src/services/endpoints";
import { font } from "../../src/theme/tokens";

const loadAppContent = () => api.get<{ data: any[] }>("/app/content?audience=passenger");

const categories = [
  { id: "ultra", name: "Popular", image: require("../../assets/images/home/category-popular.webp"), available: true },
  { id: "premium", name: "Premium", image: require("../../assets/images/home/category-premium.webp"), available: true },
  { id: "mulher", name: "Mulher", image: require("../../assets/images/home/category-woman.webp"), available: true },
  { id: "pet", name: "Pet", image: require("../../assets/images/home/category-pet.webp"), available: true },
  { id: "moto", name: "Moto", image: require("../../assets/images/home/category-moto.webp"), available: true },
  { id: "entregas", name: "Entregas", image: require("../../assets/images/home/category-entregas.webp"), available: true },
] as const;

export default function Home() {
  const router = useRouter();
  const { isSignedIn, user } = useSession();
  const displayName = (user?.firstName || user?.fullName || "").trim().split(/\s+/)[0];
  const [selected, setSelected] = useState<string>("ultra");
  const [modal, setModal] = useState<"guia" | "rotas" | null>(null);
  const [routeLabel, setRouteLabel] = useState("Estudos");
  const saved = useQuery({ queryKey: ["saved-places"], queryFn: placesApi.list, enabled: !!isSignedIn && modal === "rotas" });
  const search = (busca?: string) => {
    const category = categories.find(c => c.id === selected);
    if (!category || (!frontendPreview && !category.available)) {
      Alert.alert("Categoria indisponível", "Esta categoria ainda não está disponível para solicitação.");
      return;
    }
    setModal(null);
    router.push({ pathname: "/viagem", params: { categoria: selected, ...(busca !== undefined ? { busca } : {}) } });
  };
  const openRoute = (label: string) => { setRouteLabel(label); setModal("rotas"); };
  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <View style={s.header}>
          <Image source={require("../../assets/images/logo-ultradriver.png")} style={s.logo} resizeMode="contain" />
          <Pressable style={s.profileButton} onPress={() => router.push("/conta")} accessibilityRole="button" accessibilityLabel={displayName ? `Abrir conta de ${displayName}` : "Abrir conta"}>
            {displayName ? <Text style={s.profileName} numberOfLines={1}>{displayName}</Text> : null}
            <Image source={user?.imageUrl ? { uri: user.imageUrl } : require("../../assets/images/home/avatar.png")} style={s.avatar} />
          </Pressable>
      </View>
      <ScrollView style={s.scroll} contentContainerStyle={s.content} showsVerticalScrollIndicator={false}>
        <Pressable style={s.search} onPress={() => search()} accessibilityRole="button" accessibilityLabel="Para onde vamos?">
          <Search color="#0D0D0D" size={27} strokeWidth={2.5} />
          <Text style={s.searchText}>Para onde vamos?</Text>
        </Pressable>
        <Pressable onPress={() => setModal("guia")} accessibilityRole="button" accessibilityLabel="Conheça a Ultra Driver, Guia" style={s.banner}>
          <View style={s.bannerCopy}>
            <Text style={s.bannerTitle}>Conheça a Ultra Driver</Text>
            <View style={s.guideBadge}><BookOpen size={15} color="#C4F000" /><Text style={s.guideText}>Guia</Text></View>
          </View>
          <Image source={require("../../assets/images/home/guia-cidade.png")} style={s.bannerImage} resizeMode="cover" />
        </Pressable>
        {isSignedIn && <AppContentFeed load={loadAppContent} />}
        <View style={s.dots}><View style={[s.dot, s.dotActive]} /><View style={s.dot} /></View>
        <Text style={s.heading}>Categorias</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.categoryRow} style={s.categoryScroll}>
          {categories.map(c => (
            <Pressable key={c.id} onPress={() => setSelected(c.id)} accessibilityRole="button" accessibilityState={{ selected: selected === c.id }} style={[s.category, selected === c.id && s.categorySelected]}>
              <Image source={c.image} style={s.vehicle} resizeMode="contain" />
              <Text style={s.categoryText}>{c.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <Text style={[s.heading, s.routesHeading]}>Rotas</Text>
        <View style={s.routeRow}>
          <Pressable style={s.route} onPress={() => openRoute("Estudos")}>
            <GraduationCap size={25} color="#111" strokeWidth={2.2} />
            <Text style={s.routeText}>Estudos</Text><ChevronRight size={19} color="#111" />
          </Pressable>
          <Pressable style={s.route} onPress={() => openRoute("Trabalho")}>
            <BriefcaseBusiness size={24} color="#111" strokeWidth={2.2} />
            <Text style={s.routeText}>Trabalho</Text><ChevronRight size={19} color="#111" />
          </Pressable>
        </View>
      </ScrollView>
      <Modal visible={modal !== null} transparent animationType="fade" onRequestClose={() => setModal(null)}>
        <View style={s.overlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setModal(null)} accessibilityLabel="Fechar" />
          <View style={s.dialog}>
            <View style={s.dialogHeader}>
              {modal === "guia" ? <BookOpen color="#111" size={24} /> : <GraduationCap color="#111" size={24} />}
              <Text style={s.dialogTitle}>{modal === "guia" ? "Guia Ultra Driver" : routeLabel}</Text>
              <Pressable onPress={() => setModal(null)} accessibilityLabel="Fechar"><X color="#111" size={24} /></Pressable>
            </View>
            {modal === "guia" ? <Text style={s.dialogText}>Escolha uma categoria, busque seu destino e confira a estimativa antes de solicitar sua viagem. Acompanhe suas viagens em Atividades.</Text> : <>
              {saved.data?.items?.filter((p: any) => String(p.label).toLowerCase() === routeLabel.toLowerCase()).map((p: any) =>
                <Pressable key={p.id} onPress={() => search(p.address)} style={s.saved}><Text style={s.routeText}>{p.address}</Text></Pressable>
              )}
              <Text style={s.dialogText}>Busque o endereço de {routeLabel.toLowerCase()} para planejar sua rota.</Text>
              <Pressable style={s.action} onPress={() => search(routeLabel)}><Text style={s.actionText}>Buscar endereço</Text></Pressable>
            </>}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F8F8F8" },
  scroll: { flex: 1 },
  content: { paddingTop: 4, paddingBottom: 22 },
  header: { paddingHorizontal: 16, paddingTop: 4, paddingBottom: 8, flexDirection: "row", alignItems: "center", justifyContent: "space-between", backgroundColor: "#F8F8F8" },
  logo: { width: 140, height: 46 },
  profileButton: { flexDirection: "row", alignItems: "center", gap: 8, maxWidth: "52%" },
  profileName: { flexShrink: 1, fontFamily: font.semibold, color: "#111", fontSize: 15 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: "#FFF" },
  search: { marginHorizontal: 12, height: 56, borderRadius: 22, backgroundColor: "#E9E9EB", flexDirection: "row", alignItems: "center", paddingHorizontal: 18, gap: 12 },
  searchText: { fontFamily: font.bold, fontSize: 19, color: "#101010" },
  banner: { marginHorizontal: 12, marginTop: 14, height: 124, borderRadius: 16, overflow: "hidden", flexDirection: "row", backgroundColor: "#DDF851" },
  bannerCopy: { flex: 1, paddingLeft: 14, paddingVertical: 9, justifyContent: "center", gap: 5, zIndex: 1 },
  bannerTitle: { fontFamily: font.bold, color: "#101010", fontSize: 16, lineHeight: 20 },
  guideBadge: { alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: 5, backgroundColor: "#101010", borderRadius: 16, paddingHorizontal: 9, paddingVertical: 3 },
  guideText: { fontFamily: font.semibold, color: "#C4F000", fontSize: 12 },
  bannerImage: { width: "48%", height: "100%" },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8, marginTop: 9, marginBottom: 13 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: "#DFDFE1" },
  dotActive: { backgroundColor: "#B9EF00" },
  heading: { fontFamily: font.bold, fontSize: 23, color: "#101010", marginHorizontal: 14 },
  categoryScroll: { flexGrow: 0, marginTop: 10 },
  categoryRow: { paddingHorizontal: 11, gap: 7 },
  category: { width: 105, height: 105, borderRadius: 17, backgroundColor: "#EDEDEF", borderWidth: 2, borderColor: "transparent", justifyContent: "center", alignItems: "center", paddingHorizontal: 5 },
  categorySelected: { borderColor: "#B9EF00", backgroundColor: "#F1F7DC" },
  vehicle: { width: "100%", height: 55 },
  categoryText: { fontFamily: font.bold, color: "#101010", fontSize: 14, marginTop: 2 },
  routesHeading: { marginTop: 16, marginBottom: 10 },
  routeRow: { flexDirection: "row", marginHorizontal: 10, gap: 9 },
  route: { flex: 1, flexDirection: "row", alignItems: "center", gap: 7, backgroundColor: "#EDEDEF", borderRadius: 14, paddingHorizontal: 10, height: 46 },
  routeText: { flex: 1, fontFamily: font.bold, fontSize: 14, color: "#111" },
  overlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.38)", justifyContent: "center", padding: 22 },
  dialog: { backgroundColor: "#FFF", padding: 20, borderRadius: 22 },
  dialogHeader: { flexDirection: "row", alignItems: "center", gap: 10 },
  dialogTitle: { flex: 1, fontFamily: font.bold, fontSize: 19, color: "#111" },
  dialogText: { fontFamily: font.regular, fontSize: 14, color: "#333", marginVertical: 14 },
  action: { backgroundColor: "#C4F000", borderRadius: 14, padding: 12, alignItems: "center" },
  actionText: { fontFamily: font.bold, color: "#111" },
  saved: { paddingVertical: 10 },
});
