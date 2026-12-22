import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Keyboard, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from "react-native-maps";
import * as Location from "expo-location";
import { useAudioPlayer } from "expo-audio";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ArrowLeft, Clock, Navigation as RouteIcon, LocateFixed, MapPin, Search, Wallet } from "lucide-react-native";
import { useQueryClient } from "@tanstack/react-query";
import { RouteSheet } from "../src/components/RouteSheet";
import { Button } from "../src/components/Button";
import { mapsApi, tripsApi, type RouteEstimate } from "../src/services/endpoints";
import { hasGoogleMapsKey } from "../src/services/config";
import { decodePolyline } from "../src/services/polyline";
import { formatBRL } from "../src/services/format";
import { colors, font } from "../src/theme/tokens";
import type { Trip } from "../src/types";

type Place = { name: string; address: string; lat: number; lng: number };
type Category = "ultra" | "premium" | "mulher" | "pet" | "moto" | "entregas";
const categories: { id: Category; name: string; image: number }[] = [
  { id: "ultra", name: "Popular", image: require("../assets/images/home/category-popular.webp") },
  { id: "premium", name: "Premium", image: require("../assets/images/home/category-premium.webp") },
  { id: "mulher", name: "Mulher", image: require("../assets/images/home/category-woman.webp") },
  { id: "pet", name: "Pet", image: require("../assets/images/home/category-pet.webp") },
  { id: "moto", name: "Moto", image: require("../assets/images/home/category-moto.webp") },
  { id: "entregas", name: "Entregas", image: require("../assets/images/home/category-entregas.webp") },
];
const mapStyle = [
  { featureType: "all", elementType: "geometry", stylers: [{ color: "#e7e8e5" }] },
  { featureType: "all", elementType: "labels.text.fill", stylers: [{ color: "#626660" }] },
  { featureType: "all", elementType: "labels.text.stroke", stylers: [{ color: "#f1f2ef" }] },
  { featureType: "road", elementType: "geometry", stylers: [{ color: "#ffffff" }] },
  { featureType: "road.highway", elementType: "geometry", stylers: [{ color: "#d9dbd7" }] },
  { featureType: "water", elementType: "geometry", stylers: [{ color: "#cbd8dc" }] },
  { featureType: "poi", elementType: "geometry", stylers: [{ color: "#dce2d9" }] },
  { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
  { featureType: "transit", stylers: [{ visibility: "off" }] },
];
const statusText: Record<string, string> = {
  requested: "Corrida solicitada", searching_driver: "Buscando motorista...",
  driver_found: "Motorista encontrado!", driver_en_route: "Motorista a caminho",
  in_progress: "Viagem em andamento", completed: "Viagem concluída", cancelled: "Viagem cancelada",
};

export default function Viagem() {
  const params = useLocalSearchParams<{ categoria?: string; busca?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const qc = useQueryClient();
  const map = useRef<MapView>(null);
  const player = useAudioPlayer(require("../assets/audio/route-ready.wav"));
  const [origin, setOrigin] = useState<Place | null>(null);
  const [destination, setDestination] = useState<Place | null>(null);
  const [focus, setFocus] = useState<"origin" | "destination" | null>(params.busca ? "destination" : null);
  const [query, setQuery] = useState(params.busca || "");
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [message, setMessage] = useState("");
  const [building, setBuilding] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showRouteMap, setShowRouteMap] = useState(false);
  const [routes, setRoutes] = useState<RouteEstimate[]>([]);
  const [routeIndex, setRouteIndex] = useState(0);
  const [category, setCategory] = useState<Category>(categories.find(c => c.id === params.categoria)?.id || "ultra");
  const [payment, setPayment] = useState<"pix" | "cash">("pix");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [requesting, setRequesting] = useState(false);
  const route = routes[routeIndex];
  const coords = useMemo(() => route?.polyline ? decodePolyline(route.polyline) : [], [route?.polyline]);
  const showMap = hasGoogleMapsKey();

  async function locate() {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== "granted") { setMessage("Informe a origem ou permita acesso à localização."); return; }
      const location = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude: lat, longitude: lng } = location.coords;
      let address = "Minha localização";
      try {
        const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        if (place) address = [place.street, place.streetNumber, place.district, place.city].filter(Boolean).join(", ") || address;
      } catch {}
      setOrigin(old => old || { name: "Minha localização", address, lat, lng });
      map.current?.animateToRegion({ latitude: lat, longitude: lng, latitudeDelta: .025, longitudeDelta: .025 }, 500);
    } catch { setMessage("Não foi possível obter sua localização. Informe a origem."); }
  }
  useEffect(() => { void locate(); }, []);
  useEffect(() => {
    let cancelled = false;
    if (!focus || query.trim().length < 3) { setResults([]); setSearching(false); return; }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const data = await mapsApi.search(query.trim());
        if (!cancelled) { setResults(data.items || []); setMessage(data.warning || ""); }
      } catch { if (!cancelled) { setResults([]); setMessage("Não foi possível buscar endereços."); } }
      finally { if (!cancelled) setSearching(false); }
    }, 350);
    return () => { cancelled = true; clearTimeout(timer); };
  }, [query, focus]);

  useEffect(() => {
    if (!trip || ["completed", "cancelled"].includes(trip.status)) return;
    const timer = setInterval(async () => {
      try {
        const fresh = await tripsApi.get(trip.id);
        setTrip(fresh);
        if (["completed", "cancelled"].includes(fresh.status)) qc.invalidateQueries({ queryKey: ["trips"] });
      } catch {}
    }, 4000);
    return () => clearInterval(timer);
  }, [trip?.id, trip?.status, qc]);

  function edit(field: "origin" | "destination") {
    if (building || (trip && !["completed", "cancelled"].includes(trip.status))) return;
    setFocus(field); setQuery(""); setResults([]); setMessage("");
  }
  function selectPlace(place: Place) {
    if (focus === "origin") setOrigin(place); else setDestination(place);
    setRoutes([]); setRouteIndex(0); setSheetOpen(false); setFocus(null); setQuery(""); setResults([]); setMessage("");
    map.current?.animateToRegion({ latitude: place.lat, longitude: place.lng, latitudeDelta: .025, longitudeDelta: .025 }, 450);
    Keyboard.dismiss();
  }
  async function buildRoute() {
    if (!origin || !destination || building) return;
    Keyboard.dismiss(); setFocus(null); setMessage(""); setBuilding(true); setSheetOpen(false);
    try {
      const body = { origin: { lat: origin.lat, lng: origin.lng }, destination: { lat: destination.lat, lng: destination.lng } };
      const base = await mapsApi.estimate({ ...body, category: "ultra" });
      if (!base.polyline || decodePolyline(base.polyline).length < 2) {
        setMessage(base.warning || "Não foi possível traçar a rota. Tente novamente."); return;
      }
      const options = (base.alternatives?.length ? base.alternatives : [base])
        .filter(r => r.polyline && decodePolyline(r.polyline).length > 1);
      // Older backends return only the primary route and its selected fare.
      if (!options[0]?.prices) {
        const fares = await Promise.all(categories.map(async c => [c.id, (await mapsApi.estimate({ ...body, category: c.id })).priceCents] as const));
        options[0] = { ...options[0], prices: Object.fromEntries(fares) };
      }
      setRoutes(options); setRouteIndex(0);
      fitRoute(options[0]);
      try { await player.seekTo(0); player.play(); } catch {}
      await new Promise(resolve => setTimeout(resolve, 3000));
      setShowRouteMap(false); setSheetOpen(true);
    } catch { setMessage("Não foi possível criar a rota. Verifique a conexão e tente novamente."); }
    finally { setBuilding(false); }
  }
  function fitRoute(option: RouteEstimate, mapOnly = false) {
    const points = option.polyline ? decodePolyline(option.polyline) : [];
    if (points.length > 1) map.current?.fitToCoordinates(points, {
      edgePadding: { top: 70 + insets.top, right: 36, bottom: (mapOnly ? 95 : 350) + insets.bottom, left: 36 }, animated: true,
    });
  }
  function selectRoute(index: number) {
    setRouteIndex(index);
    if (routes[index]) fitRoute(routes[index]);
  }
  async function requestTrip() {
    const estimate = route;
    if (!origin || !destination || !estimate || requesting) return;
    setRequesting(true);
    try {
      const value = await tripsApi.create({
        origin: { address: origin.address, lat: origin.lat, lng: origin.lng },
        destination: { address: destination.address, lat: destination.lat, lng: destination.lng },
        category, paymentMethod: payment, distanceMeters: estimate.distanceMeters,
        durationSeconds: estimate.durationSeconds, routePolyline: estimate.polyline ?? undefined,
      });
      setTrip(value); setSheetOpen(true); qc.invalidateQueries({ queryKey: ["trips"] });
    } catch (e) { Alert.alert("Não foi possível solicitar", e instanceof Error ? e.message : "Tente novamente."); }
    finally { setRequesting(false); }
  }
  async function cancelTrip() {
    if (!trip) return;
    try { setTrip(await tripsApi.cancel(trip.id)); }
    catch { Alert.alert("Erro", "Não foi possível cancelar a viagem."); }
  }
  function anotherRoute() {
    setRoutes([]); setRouteIndex(0); setSheetOpen(false);
    setDestination(null); setFocus("destination"); setQuery(""); setResults([]); setMessage("");
  }
  function cancelSimulation() {
    setRoutes([]); setRouteIndex(0); setSheetOpen(false);
    setFocus(null); setQuery(""); Keyboard.dismiss();
    router.back();
  }
  function resetTrip() { setTrip(null); setDestination(null); setRoutes([]); setRouteIndex(0); setSheetOpen(false); }
  const liveTrip = trip && !["completed", "cancelled"].includes(trip.status);
  return <View style={s.page}>
    {showMap ? <MapView ref={map} style={StyleSheet.absoluteFill} provider={PROVIDER_GOOGLE} customMapStyle={mapStyle}
      initialRegion={{ latitude: -1.455, longitude: -48.49, latitudeDelta: .06, longitudeDelta: .06 }}
      showsMyLocationButton={false} showsUserLocation>
      {coords.length > 1 ? <Polyline coordinates={coords} strokeColor="#222222" strokeWidth={5} /> : null}
      {origin && coords.length > 1 ? <Marker coordinate={{ latitude: origin.lat, longitude: origin.lng }} anchor={{ x: .5, y: 1 }}>
        <View style={s.marker}><Text numberOfLines={2} style={s.markerText}>{origin.address}</Text><View style={[s.pin, { backgroundColor: "#B6FF2E" }]} /></View>
      </Marker> : null}
      {destination && coords.length > 1 ? <Marker coordinate={{ latitude: destination.lat, longitude: destination.lng }} anchor={{ x: .5, y: 1 }}>
        <View style={s.marker}><Text numberOfLines={2} style={s.markerText}>{destination.address}</Text><View style={[s.pin, { backgroundColor: "#222" }]} /></View>
      </Marker> : null}
    </MapView> : <View style={s.noMap}><MapPin size={26} color="#666"/><Text>Mapa indisponível. Confira a chave do Google Maps.</Text></View>}

    <View style={[s.top, { top: insets.top + 8 }]}>
      <Pressable style={s.back} onPress={() => sheetOpen ? setShowRouteMap(false) : router.back()} accessibilityLabel="Voltar"><ArrowLeft size={22} color="#111"/></Pressable>
      {!sheetOpen ? <View style={s.searchCard}>
        {(["origin", "destination"] as const).map(field => <Pressable key={field} style={s.field} onPress={() => edit(field)}>
          <View style={[s.dot, field === "origin" && { backgroundColor: "#B6FF2E" }]} />
          <View style={{ flex: 1 }}>
          <Text style={s.fieldLabel}>{field === "origin" ? "Origem" : "Destino"}</Text>
          {focus === field ? <TextInput autoFocus value={query} onChangeText={setQuery} placeholder={field === "origin" ? "Digite a origem" : "Digite o destino"}
            style={s.input} placeholderTextColor="#777" /> :
            <Text numberOfLines={1} style={s.fieldText}>{(field === "origin" ? origin : destination)?.address || (field === "origin" ? "Sua origem" : "Para onde vamos?")}</Text>}
          </View>
        </Pressable>)}
        {focus ? <View style={s.results}>
          {searching ? <ActivityIndicator color="#333"/> : null}
          <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 190 }}>
            {results.map((p, i) => <Pressable key={i} style={s.result} onPress={() => selectPlace(p)}>
              <Search size={16} color="#555"/><Text style={s.resultText}>{p.address}</Text>
            </Pressable>)}
          </ScrollView>
          <Pressable onPress={() => { setFocus(null); setQuery(""); Keyboard.dismiss(); }}><Text style={s.link}>Fechar busca</Text></Pressable>
        </View> : null}
        {!sheetOpen && !liveTrip ? <Pressable disabled={!origin || !destination || building} style={[s.create, (!origin || !destination || building) && { opacity: .55 }]} onPress={() => void buildRoute()}>
          {building ? <ActivityIndicator color="#111"/> : <Text style={s.createText}>Confirmar rota</Text>}
        </Pressable> : null}
      </View> : null}
    </View>
    {message ? <View style={[s.message, { top: insets.top + 180 }]}><Text style={s.resultText}>{message}</Text></View> : null}
    <Pressable style={[s.locate, { bottom: sheetOpen && showRouteMap ? insets.bottom + 86 : insets.bottom + 20 }]} onPress={() => void locate()} accessibilityLabel="Centralizar localização">
      <LocateFixed size={21} color="#111"/>
    </Pressable>
    {sheetOpen && showRouteMap ? <Pressable accessibilityRole="button" onPress={() => setShowRouteMap(false)}
      style={[s.showOptions, { bottom: insets.bottom + 14 }]}>
      <Text style={s.createText}>Ver opções da corrida</Text>
    </Pressable> : null}
    {sheetOpen && !showRouteMap ? <RouteSheet top={insets.top} bottom={insets.bottom} onShowMap={() => {
      setShowRouteMap(true);
      if (route) setTimeout(() => fitRoute(route, true), 120);
    }}>
      {trip ? <>
        <Text style={s.title}>{statusText[trip.status] || trip.status}</Text>
        <Text style={s.description}>{trip.originAddress} → {trip.destinationAddress}</Text>
        {liveTrip ? <Button title="Cancelar viagem" variant="outline" onPress={cancelTrip} /> : <Button title="Nova viagem" onPress={resetTrip}/>}
      </> : <>
        <View style={s.addressSummary}>
          <View style={s.summaryRow}><View style={[s.dot, { backgroundColor: "#B6FF2E" }]} />
            <View style={{ flex: 1 }}><Text style={s.fieldLabel}>Origem</Text><Text style={s.summaryText}>{origin?.address}</Text></View>
          </View>
          <View style={s.summaryRow}><MapPin size={17} color="#111"/>
            <View style={{ flex: 1 }}><Text style={s.fieldLabel}>Destino</Text><Text style={s.summaryText}>{destination?.address}</Text></View>
          </View>
        </View>
        <Text style={s.title}>Escolha sua corrida</Text>
        {route ? <View style={s.metrics}>
          <View style={s.metric}><RouteIcon size={17} color="#111"/><Text style={s.optionDetail}>{(route.distanceMeters / 1000).toFixed(1)} km</Text></View>
          <View style={s.metric}><Clock size={17} color="#111"/><Text style={s.optionDetail}>{Math.ceil(route.durationSeconds / 60)} min</Text></View>
        </View> : null}
        {routes.length > 1 ? <>
          <Text style={s.title}>Rotas disponíveis</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
            {routes.map((option, i) => <Pressable key={i} onPress={() => selectRoute(i)} style={[s.routeOption, routeIndex === i && s.selected]}>
              <Text style={s.optionName}>{i === 0 ? "Principal" : "Alternativa " + i}</Text>
              <Text style={s.optionDetail}>{(option.distanceMeters / 1000).toFixed(1)} km · {Math.ceil(option.durationSeconds / 60)} min</Text>
            </Pressable>)}
          </ScrollView>
        </> : null}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.horizontal}>
          {categories.map(c => <Pressable key={c.id} onPress={() => setCategory(c.id)}
            accessibilityState={{ selected: category === c.id }} style={[s.category, category === c.id && s.selected]}>
            <Image source={c.image} style={s.vehicle} resizeMode="contain"/>
            <Text style={s.optionName}>{c.name}</Text>
            <Text style={s.price}>{route?.prices?.[c.id] !== undefined ? formatBRL(route.prices[c.id]) : "—"}</Text>
          </Pressable>)}
        </ScrollView>
        <Text style={s.title}>Pagamento</Text>
        <View style={s.payRow}>{([{ id: "pix", label: "Pix" }, { id: "cash", label: "Dinheiro" }] as const).map(p =>
          <Pressable key={p.id} onPress={() => setPayment(p.id)} style={[s.pay, payment === p.id && s.selected]}>
            <Wallet size={17} color="#111"/><Text style={s.resultText}>{p.label}</Text>
          </Pressable>)}</View>
        <Button title="Solicitar viagem" loading={requesting} onPress={requestTrip}
          style={{ borderWidth: 2.5, borderColor: "#111", borderRadius: 14, marginTop: 4 }} />
        <View style={s.actions}>
          <Pressable onPress={anotherRoute} style={s.secondary}><Text style={s.optionName}>Outra rota</Text></Pressable>
          <Pressable onPress={cancelSimulation} style={s.secondary}><Text style={s.optionName}>Cancelar</Text></Pressable>
        </View>
      </>}
    </RouteSheet> : null}
  </View>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#e7e8e5" },
  noMap: { position: "absolute", top: 0, bottom: 0, left: 0, right: 0, alignItems: "center", justifyContent: "center", padding: 30 },
  top: { position: "absolute", left: 12, right: 12, alignItems: "stretch", gap: 10 },
  back: { width: 43, height: 43, backgroundColor: "#fff", borderWidth: 2.5, borderColor: "#111", borderRadius: 22, alignItems: "center", justifyContent: "center", elevation: 3 },
  searchCard: { backgroundColor: "rgba(255,255,255,0.94)", borderWidth: 2.5, borderColor: "#111", borderRadius: 18, padding: 12, elevation: 4, gap: 5 },
  field: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 38, borderBottomWidth: 1, borderBottomColor: "#e5e5e5" },
  dot: { width: 12, height: 12, borderRadius: 6, borderWidth: 2, borderColor: "#111", backgroundColor: "#fff" },
  addressSummary: { borderBottomWidth: 1, borderBottomColor: "#ddd", paddingBottom: 8, marginBottom: 4, gap: 8 },
  summaryRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  summaryText: { fontFamily: font.medium, fontSize: 14, color: "#111" },
  actions: { flexDirection: "row", gap: 8, marginTop: 10 },
  secondary: { flex: 1, alignItems: "center", borderWidth: 2, borderColor: "#111", borderRadius: 12, paddingVertical: 11 },
  fieldLabel: { color: "#555", fontFamily: font.semibold, fontSize: 11 },
  fieldText: { color: "#222", fontFamily: font.medium, fontSize: 14 },
  input: { flex: 1, color: "#111", fontFamily: font.regular, fontSize: 14 },
  results: { gap: 5 }, result: { flexDirection: "row", alignItems: "center", gap: 7, paddingVertical: 9 },
  resultText: { flex: 1, fontFamily: font.medium, fontSize: 14, color: "#111" },
  link: { color: "#333", fontFamily: font.semibold, paddingVertical: 5 },
  create: { backgroundColor: "#B6FF2E", borderWidth: 2, borderColor: "#111", borderRadius: 12, alignItems: "center", justifyContent: "center", minHeight: 38, marginTop: 4 },
  createText: { fontFamily: font.bold, color: "#111", fontSize: 14 },
  message: { position: "absolute", left: 60, right: 16, backgroundColor: "#fff", padding: 10, borderRadius: 10 },
  showOptions: { position: "absolute", left: 18, right: 18, minHeight: 50, alignItems: "center", justifyContent: "center", backgroundColor: "#B6FF2E", borderWidth: 2, borderColor: "#111", borderRadius: 12, elevation: 4 },
  locate: { position: "absolute", right: 16, width: 42, height: 42, backgroundColor: "#fff", borderRadius: 21, alignItems: "center", justifyContent: "center", elevation: 3 },
  marker: { alignItems: "center", maxWidth: 165 }, pin: { width: 17, height: 17, borderRadius: 9, borderWidth: 3, borderColor: "#fff" },
  markerText: { backgroundColor: "#fff", color: "#111", fontFamily: font.semibold, fontSize: 11, borderRadius: 7, paddingHorizontal: 6, paddingVertical: 4, overflow: "hidden" },
  title: { fontFamily: font.bold, color: "#111", fontSize: 19, marginTop: 6 },
  description: { color: colors.muted, fontFamily: font.regular, fontSize: 13, marginBottom: 8 },
  metrics: { flexDirection: "row", gap: 8, marginTop: 8, marginBottom: 4 },
  metric: { flexDirection: "row", alignItems: "center", gap: 6, paddingRight: 10, paddingVertical: 5 },
  horizontal: { gap: 8, paddingVertical: 8 },
  category: { width: 116, alignItems: "center", justifyContent: "center", gap: 3, borderWidth: 2, borderColor: "#111", borderRadius: 15, padding: 7, backgroundColor: "#fff" },
  routeOption: { borderWidth: 2, borderColor: "#111", borderRadius: 14, padding: 10 },
  optionName: { fontFamily: font.bold, fontSize: 14, color: "#111", textAlign: "center" },
  optionDetail: { fontFamily: font.medium, fontSize: 12, color: "#333" },
  selected: { borderColor: "#A7D900", backgroundColor: "#F2FAD9" },
  vehicle: { width: 96, height: 48 }, price: { fontFamily: font.bold, fontSize: 15, color: "#111" },
  payRow: { flexDirection: "row", gap: 8, marginVertical: 10 },
  pay: { flex: 1, flexDirection: "row", alignItems: "center", gap: 7, borderWidth: 2, borderColor: "#111", borderRadius: 12, padding: 10 },
});
