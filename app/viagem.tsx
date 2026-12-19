import { frontendPreview } from "../src/preview/mode";
import { previewLocation } from "../src/preview/data";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, FlatList, ActivityIndicator, Platform, Alert, ScrollView } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from "react-native-maps";

const Map = MapView as any;
const MapMarker = Marker as any;
const RouteLine = Polyline as any;
import * as Location from "expo-location";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LocateFixed, Search, MapPin, Navigation, X, Clock } from "lucide-react-native";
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
  return (
    <View style={styles.container}>
      {showMap ? (
        <Map ref={mapRef} style={StyleSheet.absoluteFill} provider={PROVIDER_GOOGLE} initialRegion={region} showsUserLocation showsMyLocationButton={false}>
          {origin ? <MapMarker coordinate={{ latitude: origin.lat, longitude: origin.lng }} title="Origem" pinColor={colors.limeDark} /> : null}
          {destination ? <MapMarker coordinate={{ latitude: destination.lat, longitude: destination.lng }} title="Destino" pinColor={colors.black} /> : null}
          {routeCoords.length === 2 ? <RouteLine coordinates={routeCoords} strokeColor={colors.black} strokeWidth={4} /> : null}
        </Map>
      ) : (
        <View style={[StyleSheet.absoluteFill, styles.mapFallback]}>
          <MapPin size={40} color={colors.limeDark} />
          <Text style={styles.fallbackTitle}>{frontendPreview ? "Prévia de viagem" : "Mapa aguardando configuração"}</Text>
          <Text style={styles.fallbackText}>Defina EXPO_PUBLIC_GOOGLE_MAPS_API_KEY no .env e configure as chaves no Google Cloud (Maps SDK Android/iOS). O restante do app pode ser testado.</Text>
        </View>
      )}

      <View style={[styles.topBar, { top: insets.top + 10 }]}>
        <View style={styles.brandPill}><Text style={styles.brandPillText}>Ultra Driver</Text></View>
        <TouchableOpacity style={styles.roundBtn} onPress={() => router.push("/(tabs)/conta")} accessibilityLabel="Perfil">
          <Text style={{ fontFamily: font.bold, color: colors.black }}>U</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={[styles.locateBtn, { bottom: activeTrip ? 360 : 340 }]} onPress={centerOnMe} accessibilityLabel="Centralizar localização">
        <LocateFixed size={22} color={colors.black} />
      </TouchableOpacity>

      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
        {activeTrip && !["completed", "cancelled"].includes(activeTrip.status) ? (
          <View>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>{STATUS_MSG[activeTrip.status] || activeTrip.status}</Text>
            <Text style={styles.sheetSub}>{activeTrip.originAddress} → {activeTrip.destinationAddress}</Text>
            {activeTrip.driverName ? <Text style={styles.driver}>Motorista (demo): {activeTrip.driverName} • {activeTrip.driverVehicle} • {activeTrip.driverPlate}</Text> : null}
            <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
              <View style={{ flex: 1 }}><Button title="Cancelar" onPress={cancelTrip} variant="outline" /></View>
              {process.env.NODE_ENV !== "production" ? <View style={{ flex: 1 }}><Button title="Avançar (demo)" onPress={advanceDemo} /></View> : null}
            </View>
            <Text style={styles.demoNote}>Ambiente de demonstração: progressão simulada.</Text>
          </View>
        ) : (
          <View>
            <View style={styles.sheetHandle} />
            <Text style={styles.sheetTitle}>Para onde vamos?</Text>
            {locError ? <Text style={styles.warn}>{locError}</Text> : null}

            <TouchableOpacity style={styles.searchRow} onPress={() => { setFocus("destination"); setQuery(""); }}>
              <Search size={18} color={colors.muted} />
              <Text style={[styles.searchPlaceholder, destination && { color: colors.text }]} numberOfLines={1}>
                {destination ? destination.address || destination.name : "Buscar destino"}
              </Text>
              {destination ? <TouchableOpacity onPress={() => { setDestination(null); setEstimate(null); }}><X size={18} color={colors.muted} /></TouchableOpacity> : null}
            </TouchableOpacity>

            {focus ? (
              <View style={styles.searchBox}>
                <TextInput
                  autoFocus
                  placeholder={focus === "origin" ? "Origem" : "Destino"}
                  value={query}
                  onChangeText={setQuery}
                  style={styles.searchInput}
                  placeholderTextColor="#9AA09A"
                />
                {searching ? <ActivityIndicator color={colors.limeDark} /> : null}
                {results.map((r, i) => (
                  <TouchableOpacity key={i} style={styles.resultRow} onPress={() => selectPlace(r)}>
                    <MapPin size={16} color={colors.limeDark} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.resultName}>{r.name}</Text>
                      <Text style={styles.resultAddr} numberOfLines={1}>{r.address}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
                {!searching && query.length >= 3 && results.length === 0 ? <Text style={styles.muted}>Nenhum resultado. Verifique a chave do Google no backend.</Text> : null}
                <TouchableOpacity onPress={() => { setFocus(null); setQuery(""); setResults([]); }}><Text style={styles.link}>Fechar busca</Text></TouchableOpacity>
              </View>
            ) : null}

            <View style={styles.quickRow}>
              <QuickChip label="Casa" onPress={() => { setFocus("destination"); setQuery("Casa"); }} />
              <QuickChip label="Trabalho" onPress={() => { setFocus("destination"); setQuery("Trabalho"); }} />
              <QuickChip label="Origem: atual" onPress={centerOnMe} />
            </View>

            {destination ? (
              <View style={{ marginTop: 10 }}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {CATEGORIES.map((c) => {
                    const sel = c.id === category;
                    const price = estimate ? Math.round(estimate.priceCents * c.mult) : null;
                    return (
                      <TouchableOpacity key={c.id} onPress={() => setCategory(c.id)} style={[styles.catCard, sel && styles.catCardSel]}>
                        <Text style={styles.catName}>{c.name}</Text>
                        <Text style={styles.catDesc}>{c.desc}</Text>
                        <Text style={styles.catPrice}>{price ? formatBRL(price) : "—"}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
                <View style={styles.estimateRow}>
                  <Clock size={14} color={colors.muted} />
                  <Text style={styles.estimateText}>
                    {estimating ? "Calculando..." : estimate ? `${(estimate.distanceMeters/1000).toFixed(1)} km • ${Math.round(estimate.durationSeconds/60)} min` : "Selecione origem e destino"}
                  </Text>
                </View>
                {estimate?.warning ? <Text style={styles.warn}>{estimate.warning}</Text> : null}
                <Button title={estimating ? "Calculando..." : "Solicitar viagem"} onPress={requestTrip} disabled={!origin || !destination || estimating} style={styles.requestBtn} />
              </View>
            ) : null}

            {activeTrip && ["completed","cancelled"].includes(activeTrip.status) ? (
              <View style={styles.doneBox}>
                <Text style={styles.doneText}>{STATUS_MSG[activeTrip.status]} {activeTrip.isDemo ? "(demo)" : ""}</Text>
                <TouchableOpacity onPress={() => { setActiveTrip(null); setDestination(null); setEstimate(null); }}><Text style={styles.link}>Nova viagem</Text></TouchableOpacity>
              </View>
            ) : null}
          </View>
        )}
      </View>
    </View>
  );
}

function QuickChip({ label, onPress }: { label: string; onPress: () => void }) {
  return <TouchableOpacity onPress={onPress} style={styles.chip}><Text style={styles.chipText}>{label}</Text></TouchableOpacity>;
}

const styles = StyleSheet.create({
  requestBtn: { marginTop: 12 },
  container: { flex: 1, backgroundColor: colors.bg },
  mapFallback: { backgroundColor: "#EEF2E8", alignItems: "center", justifyContent: "center", padding: 32 },
  fallbackTitle: { fontFamily: font.semibold, fontSize: 18, color: colors.text, marginTop: 12, textAlign: "center" },
  fallbackText: { fontFamily: font.regular, fontSize: 13, color: colors.muted, marginTop: 8, textAlign: "center", lineHeight: 20 },
  topBar: { position: "absolute", left: 16, right: 16, flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  brandPill: { backgroundColor: colors.white, paddingHorizontal: 14, paddingVertical: 10, borderRadius: 999, borderWidth: 1, borderColor: colors.line },
  brandPillText: { fontFamily: font.bold, color: colors.black, fontSize: 13, letterSpacing: 1 },
  roundBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.lime, alignItems: "center", justifyContent: "center" },
  locateBtn: { position: "absolute", right: 16, width: 48, height: 48, borderRadius: 24, backgroundColor: colors.white, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.line, elevation: 3 },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: colors.white, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, paddingTop: 10, borderTopWidth: 1, borderColor: colors.line, elevation: 10 },
  sheetHandle: { width: 44, height: 5, borderRadius: 3, backgroundColor: "#D9DDD5", alignSelf: "center", marginBottom: 12 },
  sheetTitle: { fontFamily: font.bold, fontSize: 22, color: colors.black },
  sheetSub: { fontFamily: font.regular, fontSize: 13, color: colors.muted, marginTop: 6 },
  searchRow: { marginTop: 14, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: colors.bg, borderRadius: 16, paddingHorizontal: 14, height: 52, borderWidth: 1, borderColor: colors.line },
  searchPlaceholder: { flex: 1, fontFamily: font.regular, color: colors.muted, fontSize: 15 },
  searchBox: { marginTop: 10, gap: 8 },
  searchInput: { backgroundColor: colors.bg, borderRadius: 12, paddingHorizontal: 14, height: 46, fontFamily: font.regular, color: colors.text, borderWidth: 1, borderColor: colors.line },
  resultRow: { flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  resultName: { fontFamily: font.medium, color: colors.text, fontSize: 14 },
  resultAddr: { fontFamily: font.regular, color: colors.muted, fontSize: 12 },
  quickRow: { flexDirection: "row", gap: 8, marginTop: 12 },
  chip: { backgroundColor: "#F1F4EC", paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999 },
  chipText: { fontFamily: font.medium, color: colors.text, fontSize: 12 },
  catCard: { width: 110, padding: 12, borderRadius: 16, borderWidth: 1.5, borderColor: colors.line, backgroundColor: colors.white },
  catCardSel: { borderColor: colors.limeDark, backgroundColor: "#FAFFF0" },
  catName: { fontFamily: font.semibold, color: colors.text, fontSize: 14 },
  catDesc: { fontFamily: font.regular, color: colors.muted, fontSize: 11, marginTop: 2 },
  catPrice: { fontFamily: font.bold, color: colors.black, fontSize: 15, marginTop: 8 },
  estimateRow: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 10 },
  estimateText: { fontFamily: font.regular, color: colors.muted, fontSize: 13 },
  warn: { fontFamily: font.regular, color: "#8A5A00", fontSize: 12, marginTop: 6 },
  muted: { fontFamily: font.regular, color: colors.muted, fontSize: 12, marginTop: 6 },
  link: { fontFamily: font.semibold, color: colors.black, fontSize: 13, marginTop: 8, textDecorationLine: "underline" },
  driver: { fontFamily: font.medium, color: colors.text, fontSize: 13, marginTop: 10 },
  demoNote: { fontFamily: font.regular, color: colors.muted, fontSize: 11, marginTop: 10 },
  doneBox: { marginTop: 12, padding: 12, backgroundColor: "#F6F8F3", borderRadius: 12 },
  doneText: { fontFamily: font.medium, color: colors.text },
});

