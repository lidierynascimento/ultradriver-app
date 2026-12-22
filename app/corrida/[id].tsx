import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, StyleSheet, Text, View } from "react-native";
import MapView, { Marker, PROVIDER_GOOGLE } from "react-native-maps";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { ArrowLeft, User } from "lucide-react-native";
import { tripsApi } from "../../src/services/endpoints";
import { formatBRL } from "../../src/services/format";
import { hasGoogleMapsKey } from "../../src/services/config";
import { useActiveTrip } from "../../src/active-trip";
import { CancelSheet } from "../../src/TripFeedback";
import type { Trip } from "../../src/types";

const labels: Record<string,string> = { requested: "Solicitada", searching_driver: "Buscando motorista", driver_found: "Motorista encontrado", driver_en_route: "Motorista a caminho", in_progress: "Viagem em andamento", completed: "Viagem concluída", cancelled: "Viagem cancelada" };
const categories: Record<string,string> = { ultra: "Popular", premium: "Premium", mulher: "Mulher", pet: "Pet", moto: "Moto", entregas: "Entregas" };
export default function TripPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), router = useRouter();
  const { setActiveId, completeTrip } = useActiveTrip();
  const [trip, setTrip] = useState<Trip | null>(null), [error, setError] = useState("");
  const [cancel, setCancel] = useState(false);
  const map = useRef<MapView>(null);
  useEffect(() => {
    let live = true, timer: ReturnType<typeof setTimeout>;
    async function poll() {
      try {
        const fresh = await tripsApi.get(id);
        if (!live) return;
        setTrip(fresh); setError("");
        if (fresh.status === "completed") { completeTrip(id); return; }
        if (fresh.status === "cancelled") { setActiveId(null); return; }
      } catch { if (live) setError("Não foi possível atualizar a corrida."); }
      if (live) timer = setTimeout(poll, 4000);
    }
    void poll(); return () => { live = false; clearTimeout(timer); };
  }, [id, setActiveId, completeTrip]);
  const active = trip && !["completed", "cancelled"].includes(trip.status);
  const origin = trip ? { latitude: Number(trip.originLat), longitude: Number(trip.originLng) } : null;
  const destination = trip ? { latitude: Number(trip.destinationLat), longitude: Number(trip.destinationLng) } : null;
  useEffect(() => {
    if (origin && destination) map.current?.fitToCoordinates([origin, destination], { edgePadding: { top: 100, bottom: 300, left: 40, right: 40 }, animated: true });
  }, [trip?.id]);
  async function cancelTrip(reason: string, detail?: string) {
    const updated = await tripsApi.cancel(id, { reason, detail });
    setTrip(updated); setActiveId(null);
  }
  function leave() { if (router.canGoBack()) router.back(); else router.replace("/(tabs)"); }
  return <SafeAreaView style={s.page}>
    {trip && origin && destination && hasGoogleMapsKey() ? <MapView ref={map} style={StyleSheet.absoluteFill} provider={PROVIDER_GOOGLE}
      initialRegion={{ ...origin, latitudeDelta: .04, longitudeDelta: .04 }}>
      <Marker coordinate={origin} title={trip.originAddress} pinColor="#8BB500"/>
      <Marker coordinate={destination} title={trip.destinationAddress}/>
    </MapView> : null}
    <Pressable style={s.back} onPress={leave} accessibilityLabel="Voltar"><ArrowLeft size={22} color="#111"/></Pressable>
    <View style={s.sheet}>
      {!trip ? error ? <Text>{error}</Text> : <ActivityIndicator/> : <>
        <Text style={s.title}>{trip.metadata?.cancellation?.reason === "no_driver"
          ? "Nenhum motorista disponível" : labels[trip.status] || trip.status}</Text>
        {trip.metadata?.cancellation?.reason === "no_driver" && <Text>A busca terminou sem aceite. Você pode solicitar novamente.</Text>}
        {trip.driverUserId || trip.driverName ? <View style={s.driver}>
          {trip.driverAvatarUrl ? <Image source={{ uri: trip.driverAvatarUrl }} style={s.avatar}/> : <View style={s.avatar}><User size={25} color="#111"/></View>}
          <View style={{ flex: 1 }}><Text style={s.bold}>{trip.driverName || "Motorista"}</Text>
            <Text>{trip.driverVehicle || "Modelo não informado"} · {trip.driverPlate || "Placa não informada"}</Text></View>
        </View> : null}
        <Text style={s.bold}>Origem</Text><Text>{trip.originAddress}</Text>
        <Text style={s.bold}>Destino</Text><Text>{trip.destinationAddress}</Text>
        <Text style={s.bold}>{categories[trip.category] || trip.category} · {trip.priceCents != null ? formatBRL(trip.priceCents) : "—"}</Text>
        {active ? <Pressable style={s.cancel} onPress={() => setCancel(true)}><Text style={s.bold}>Cancelar corrida</Text></Pressable>
          : <Pressable style={s.cancel} onPress={leave}><Text style={s.bold}>Voltar ao início</Text></Pressable>}
      </>}
    </View>
    <CancelSheet visible={cancel} actor="passenger" onClose={() => setCancel(false)} onConfirm={cancelTrip}/>
  </SafeAreaView>;
}
const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: "#E6E8E4" }, back: { position: "absolute", top: 12, left: 12, backgroundColor: "#FFF", borderWidth: 2, borderColor: "#111", borderRadius: 22, padding: 9 },
  sheet: { position: "absolute", left: 0, right: 0, bottom: 0, backgroundColor: "#FFF", padding: 18, gap: 5, borderTopWidth: 2, borderColor: "#111" },
  title: { fontSize: 22, fontWeight: "900", color: "#111" }, bold: { fontWeight: "800", color: "#111" },
  driver: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 8 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: "#A3CD00", backgroundColor: "#EEE", alignItems: "center", justifyContent: "center" },
  cancel: { marginTop: 8, padding: 12, alignItems: "center", borderWidth: 2, borderColor: "#111", borderRadius: 12 },
});
