import { CityMap } from "../src/preview/CityMap";
import { frontendPreview } from "../src/preview/mode";
import { previewLocation } from "../src/preview/data";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, Image, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, Alert, ScrollView } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from "react-native-maps";

const Map = MapView as any;
const MapMarker = Marker as any;
const RouteLine = Polyline as any;
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LocateFixed, Search, MapPin, X, Clock, ArrowLeft, Wallet } from "lucide-react-native";
import { colors, font, radius, spacing } from "../src/theme/tokens";
import { Button } from "../src/components/Button";
import { Card } from "../src/components/UI";
import { mapsApi, tripsApi } from "../src/services/endpoints";
import { formatBRL } from "../src/services/format";
import { hasGoogleMapsKey, config } from "../src/services/config";
import { useRouter, useLocalSearchParams } from "expo-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Trip } from "../src/types";

type Place = { name: string; address: string; lat: number; lng: number };
const LIVE_CATEGORIES = [
  { id: "ultra", name: "Ultra", desc: "Econômico", mult: 1 },
  { id: "confort", name: "Confort", desc: "Mais espaço", mult: 1.35 },
  { id: "moto", name: "Moto", desc: "Rápido", mult: 0.7 },
 ];

const CATEGORIES = frontendPreview ? [
  { id: "ultra", name: "Popular", desc: "Econômico", mult: 1 },
  { id: "premium", name: "Premium", desc: "Conforto", mult: 1.35 },
  { id: "mulher", name: "Mulher", desc: "Categoria Mulher", mult: 1.1 },
  { id: "pet", name: "Pet", desc: "Com seu pet", mult: 1.15 },
  { id: "moto", name: "Moto", desc: "Rápido", mult: 0.7 },
  { id: "entregas", name: "Entregas", desc: "Entrega", mult: 0.8 },
] : LIVE_CATEGORIES;

const STATUS_MSG: Record<string, string> = {
  searching_driver: "Buscando motorista...",
  driver_found: "Motorista encontrado!",
  driver_en_route: "Motorista a caminho",
  in_progress: "Viagem em andamento",
  completed: "Viagem concluída",
  cancelled: "Viagem cancelada",
};

export default function Home() {
  const params = useLocalSearchParams<{ categoria?: string; busca?: string }>();
  const insets = useSafeAreaInsets();
  const mapRef = useRef<MapView>(null);
  const router = useRouter();
  const qc = useQueryClient();
  const [region, setRegion] = useState<Region>({ latitude: -23.55052, longitude: -46.633308, latitudeDelta: 0.04, longitudeDelta: 0.04 });
  const [origin, setOrigin] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [query, setQuery] = useState(params.busca || "");
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [focus, setFocus] = useState<"origin" | "destination" | null>(params.busca !== undefined ? "destination" : null);
  const [category, setCategory] = useState(CATEGORIES.some(c => c.id === params.categoria) ? params.categoria! : "ultra");
  const [estimate, setEstimate] = useState<{ distanceMeters: number; durationSeconds: number; priceCents: number; polyline: string | null; warning?: string } | null>(null);
  const [payment, setPayment] = useState<"pix" | "cash">("pix");
  const [estimating, setEstimating] = useState(false);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);
  const [locError, setLocError] = useState<string | null>(null);

  useEffect(() => {
    if (frontendPreview) {
      setOrigin({ name: "Minha localização", address: "Belém, PA (prévia)", lat: previewLocation.latitude, lng: previewLocation.longitude });
      setRegion({ ...previewLocation, latitudeDelta: 0.04, longitudeDelta: 0.04 });
      return;
    }
    void (async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") { setLocError("Permissão de localização negada. Ative para ver motoristas próximos."); return; }
    const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    const r = { latitude: loc.coords.latitude, longitude: loc.coords.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 };
    setRegion(r);
    setOrigin({ name: "Minha localização", address: "Localização atual", lat: r.latitude, lng: r.longitude });
    mapRef.current?.animateToRegion(r, 600);
  })(); }, []);

  useEffect(() => {
    if (!query || query.length < 3 || !focus) { setResults([]); return; }
    const t = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await mapsApi.search(query);
        setResults(res.items || []);
      } catch { setResults([]); }
      finally { setSearching(false); }
    }, 350);
    return () => clearTimeout(t);
  }, [query, focus]);

  useEffect(() => { (async () => {
    if (!origin || !destination) { setEstimate(null); return; }
    setEstimating(true);
    try {
      const e = await mapsApi.estimate({ origin: { lat: origin.lat, lng: origin.lng }, destination: { lat: destination.lat, lng: destination.lng }, category });
      setEstimate(e);
    } catch { setEstimate(null); }
    finally { setEstimating(false); }
  })(); }, [origin?.lat, origin?.lng, destination?.lat, destination?.lng, category]);

  // poll active trip
  useEffect(() => {
    if (!activeTrip) return;
    if (["completed", "cancelled"].includes(activeTrip.status)) return;
    const t = setInterval(async () => {
      try {
        const fresh = await tripsApi.get(activeTrip.id);
        setActiveTrip(fresh);
        if (["completed", "cancelled"].includes(fresh.status)) qc.invalidateQueries({ queryKey: ["trips"] });
      } catch {}
    }, 4000);
    return () => clearInterval(t);
  }, [activeTrip?.id, activeTrip?.status]);

  const requestTrip = async () => {
    if (!origin || !destination) return;
    try {
      const trip = await tripsApi.create({
        origin: { address: origin.address || origin.name, lat: origin.lat, lng: origin.lng },
        destination: { address: destination.address || destination.name, lat: destination.lat, lng: destination.lng },
        category,
        paymentMethod: payment,
        distanceMeters: estimate?.distanceMeters,
        durationSeconds: estimate?.durationSeconds,
        routePolyline: estimate?.polyline ?? undefined,
      });
      setActiveTrip(trip);
      qc.invalidateQueries({ queryKey: ["trips"] });
    } catch (e: any) {
      Alert.alert("Não foi possível solicitar", e.message || "Tente novamente.");
    }
  };

  const cancelTrip = async () => {
    if (!activeTrip) return;
    try { const t = await tripsApi.cancel(activeTrip.id); setActiveTrip(t); } catch (e: any) { Alert.alert("Erro", e.message); }
  };
  const advanceDemo = async () => {
    if (!activeTrip) return;
    try { const t = await tripsApi.demoAdvance(activeTrip.id); setActiveTrip(t); } catch (e: any) { Alert.alert("Demo", e.message); }
  };

  const centerOnMe = async () => {
    if (frontendPreview) {
      setOrigin({ name: "Minha localização", address: "Belém, PA (prévia)", lat: previewLocation.latitude, lng: previewLocation.longitude });
      return;
    }
    try {
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const r = { latitude: loc.coords.latitude, longitude: loc.coords.longitude, latitudeDelta: 0.02, longitudeDelta: 0.02 };
      mapRef.current?.animateToRegion(r, 500);
      if (!origin) setOrigin({ name: "Minha localização", address: "Localização atual", lat: r.latitude, lng: r.longitude });
    } catch { Alert.alert("Localização", "Não foi possível obter sua localização."); }
  };

  const selectPlace = (p: Place) => {
    if (focus === "origin") setOrigin(p); else setDestination(p);
    setQuery(""); setResults([]); setFocus(null);
    mapRef.current?.animateToRegion({ latitude: p.lat, longitude: p.lng, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 500);
  };

  const routeCoords = useMemo(() => {
    if (!origin || !destination) return [];
    // simple straight line fallback when no polyline decode; backend provides polyline (not decoded here for simplicity)
    return [
      { latitude: origin.lat, longitude: origin.lng },
      { latitude: destination.lat, longitude: destination.lng },
    ];
  }, [origin, destination]);

  const showMap = hasGoogleMapsKey();
  const vehicles: Record<string, any> = {
    ultra: require("../assets/images/home/category-popular.webp"),
    premium: require("../assets/images/home/category-premium.webp"),
    confort: require("../assets/images/home/category-premium.webp"),
    mulher: require("../assets/images/home/category-woman.webp"),
    pet: require("../assets/images/home/category-pet.webp"),
    moto: require("../assets/images/home/category-moto.webp"),
    entregas: require("../assets/images/home/category-entregas.webp"),
  };
  return <View style={styles.container}>
    <View style={[styles.mapPanel, { height: 205 + insets.top }]}>
      {showMap ? <Map ref={mapRef} style={StyleSheet.absoluteFill} provider={PROVIDER_GOOGLE} initialRegion={region} showsUserLocation showsMyLocationButton={false}>
        {origin ? <MapMarker coordinate={{ latitude: origin.lat, longitude: origin.lng }} title="Origem" pinColor={colors.limeDark} /> : null}
        {destination ? <MapMarker coordinate={{ latitude: destination.lat, longitude: destination.lng }} title="Destino" pinColor={colors.black} /> : null}
        {routeCoords.length === 2 ? <RouteLine coordinates={routeCoords} strokeColor={colors.black} strokeWidth={4} /> : null}
      </Map> : frontendPreview ? <CityMap /> : <View style={styles.mapFallback}><MapPin size={30} color={colors.limeDark} /><Text style={styles.fallbackText}>Mapa indisponível</Text></View>}
      <TouchableOpacity style={[styles.mapBack, { top: insets.top + 8 }]} onPress={() => router.back()} accessibilityLabel="Voltar">
        <ArrowLeft size={22} color={colors.black} />
      </TouchableOpacity>
      <TouchableOpacity style={styles.mapLocate} onPress={centerOnMe} accessibilityLabel="Centralizar localização">
        <LocateFixed size={21} color={colors.black} />
      </TouchableOpacity>
    </View>
    <ScrollView style={styles.sheet} contentContainerStyle={{ padding: 18, paddingBottom: Math.max(insets.bottom, 16) }} keyboardShouldPersistTaps="handled">
      <View style={styles.sheetHandle} />
      {activeTrip && !["completed", "cancelled"].includes(activeTrip.status) ? <>
        <Text style={styles.sheetTitle}>{STATUS_MSG[activeTrip.status] || activeTrip.status}</Text>
        <Text style={styles.sheetSub}>{activeTrip.originAddress} → {activeTrip.destinationAddress}</Text>
        <Button title="Cancelar viagem" onPress={cancelTrip} variant="outline" style={{ marginTop: 14 }} />
        {frontendPreview ? <Button title="Avançar (demo)" onPress={advanceDemo} style={{ marginTop: 10 }} /> : null}
      </> : <>
        <Text style={styles.sheetTitle}>Para onde vamos?</Text>
        {locError ? <Text style={styles.warn}>{locError}</Text> : null}
        <TouchableOpacity style={styles.searchRow} onPress={() => { setFocus("destination"); setQuery(""); }}>
          <Search size={19} color={colors.muted} />
          <Text style={[styles.searchPlaceholder, destination && { color: colors.text }]} numberOfLines={1}>{destination?.address || "Buscar destino"}</Text>
        </TouchableOpacity>
        {focus ? <View style={styles.searchBox}>
          <TextInput autoFocus placeholder={focus === "origin" ? "Origem" : "Digite o destino"} value={query} onChangeText={setQuery} style={styles.searchInput} placeholderTextColor="#777" />
          {searching ? <ActivityIndicator color={colors.limeDark} /> : null}
          {results.map((r, i) => <TouchableOpacity key={i} style={styles.resultRow} onPress={() => selectPlace(r)}>
            <MapPin size={16} color={colors.limeDark} /><View style={{ flex: 1 }}><Text style={styles.resultName}>{r.name}</Text><Text style={styles.resultAddr}>{r.address}</Text></View>
          </TouchableOpacity>)}
          {!searching && query.length >= 3 && !results.length ? <Text style={styles.muted}>Nenhum destino encontrado.</Text> : null}
          <TouchableOpacity onPress={() => { setFocus(null); setQuery(""); setResults([]); }}><Text style={styles.link}>Fechar busca</Text></TouchableOpacity>
        </View> : null}
        <View style={styles.quickRow}>
          <QuickChip label="Estudos" onPress={() => { setFocus("destination"); setQuery("Estudos"); }} />
          <QuickChip label="Trabalho" onPress={() => { setFocus("destination"); setQuery("Trabalho"); }} />
        </View>
        <Text style={styles.section}>Categorias</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9 }}>
          {CATEGORIES.map(c => <TouchableOpacity key={c.id} onPress={() => setCategory(c.id)} style={[styles.catCard, category === c.id && styles.catCardSel]} accessibilityState={{ selected: category === c.id }}>
            <Image source={vehicles[c.id]} style={{ width: "100%", height: 42 }} resizeMode="contain" />
            <Text style={styles.catName}>{c.name}</Text>
          </TouchableOpacity>)}
        </ScrollView>
        <Text style={styles.section}>Pagamento</Text>
        <View style={styles.paymentRow}>
          {([{ id: "pix", label: "Pix" }, { id: "cash", label: "Dinheiro" }] as const).map(p => (
            <TouchableOpacity key={p.id} onPress={() => setPayment(p.id)} accessibilityState={{ selected: payment === p.id }} style={[styles.payment, payment === p.id && styles.paymentSelected]}>
              <Wallet size={18} color={colors.black} /><Text style={styles.catName}>{p.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        {destination ? <>
          <Text style={styles.estimateText}>{estimating ? "Calculando..." : estimate ? `${(estimate.distanceMeters/1000).toFixed(1)} km · ${Math.round(estimate.durationSeconds/60)} min` : "Estimativa indisponível"}</Text>
          {estimate?.warning ? <Text style={styles.warn}>{estimate.warning}</Text> : null}
          <Button title="Solicitar viagem" onPress={requestTrip} disabled={!origin || !estimate || estimating} style={{ marginTop: 12 }} />
        </> : null}
        {activeTrip && ["completed", "cancelled"].includes(activeTrip.status) ? <TouchableOpacity onPress={() => { setActiveTrip(null); setDestination(null); setEstimate(null); }}><Text style={styles.link}>Nova viagem</Text></TouchableOpacity> : null}
      </>}
    </ScrollView>
  </View>;
}

function QuickChip({ label, onPress }: { label: string; onPress: () => void }) {
  return <TouchableOpacity onPress={onPress} style={styles.chip}><Text style={styles.chipText}>{label}</Text></TouchableOpacity>;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  mapPanel: { overflow: "hidden" },
  mapFallback: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#EEF2E8" },
  fallbackText: { fontFamily: font.regular, color: colors.muted },
  mapBack: { position: "absolute", left: 16, width: 42, height: 42, backgroundColor: "#FFF", borderRadius: 21, alignItems: "center", justifyContent: "center", elevation: 3 },
  mapLocate: { position: "absolute", right: 16, bottom: 15, width: 40, height: 40, backgroundColor: "#FFF", borderRadius: 20, alignItems: "center", justifyContent: "center", elevation: 3 },
  sheet: { flex: 1, marginTop: -6, backgroundColor: colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24 },
  sheetHandle: { width: 42, height: 5, borderRadius: 3, backgroundColor: "#D9DDD5", alignSelf: "center", marginBottom: 10 },
  sheetTitle: { fontFamily: font.bold, fontSize: 22, color: colors.black },
  sheetSub: { fontFamily: font.regular, fontSize: 13, color: colors.muted, marginTop: 6 },
  searchRow: { marginTop: 10, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.bg, borderRadius: 14, paddingHorizontal: 14, height: 48, borderWidth: 1, borderColor: colors.line },
  searchPlaceholder: { flex: 1, fontFamily: font.regular, color: colors.muted, fontSize: 15 },
  searchBox: { marginTop: 10, gap: 8 },
  searchInput: { backgroundColor: colors.bg, borderRadius: 12, paddingHorizontal: 14, height: 46, fontFamily: font.regular, color: colors.text, borderWidth: 1, borderColor: colors.line },
  resultRow: { flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  resultName: { fontFamily: font.medium, color: colors.text, fontSize: 14 },
  resultAddr: { fontFamily: font.regular, color: colors.muted, fontSize: 12 },
  quickRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  chip: { backgroundColor: "#F1F4EC", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  chipText: { fontFamily: font.medium, color: colors.text, fontSize: 12 },
  section: { fontFamily: font.bold, fontSize: 18, color: colors.black, marginTop: 16, marginBottom: 8 },
  catCard: { width: 100, padding: 8, borderRadius: 14, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white, alignItems: "center" },
  catCardSel: { borderColor: "#B8E900", backgroundColor: "#F3FAD9" },
  catName: { fontFamily: font.semibold, color: colors.text, fontSize: 13 },
  paymentRow: { flexDirection: "row", gap: 10 },
  payment: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, padding: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 12 },
  paymentSelected: { borderColor: "#A9D500", backgroundColor: "#F3FAD9" },
  estimateText: { fontFamily: font.regular, color: colors.muted, fontSize: 13, marginTop: 10 },
  warn: { fontFamily: font.regular, color: "#8A5A00", fontSize: 12, marginTop: 6 },
  muted: { fontFamily: font.regular, color: colors.muted, fontSize: 12 },
  link: { fontFamily: font.semibold, color: colors.black, fontSize: 13, marginTop: 8, textDecorationLine: "underline" },
});
