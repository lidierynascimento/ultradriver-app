import React from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl, Pressable } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { tripsApi } from "../../src/services/endpoints";
import { formatBRL, formatDate, formatTime, shortAddress, statusLabel } from "../../src/services/format";
import { colors, font, spacing } from "../../src/theme/tokens";
import { Card, EmptyState } from "../../src/components/UI";
import { MapPin, Navigation, ChevronRight } from "lucide-react-native";
import type { Trip } from "../../src/types";

const statusColor: Record<string, { bg: string; fg: string }> = {
  completed: { bg: "#ECFDF3", fg: "#067647" },
  cancelled: { bg: "#FEF3F2", fg: "#B42318" },
  in_progress: { bg: "#EEF4FF", fg: "#3538CD" },
  driver_en_route: { bg: "#EEF4FF", fg: "#3538CD" },
  driver_found: { bg: "#F4F3FF", fg: "#5925DC" },
  searching_driver: { bg: "#FFFAEB", fg: "#B54708" },
  requested: { bg: "#FFFAEB", fg: "#B54708" },
};

function TripCard({ trip }: { trip: Trip }) {
  const sc = statusColor[trip.status] || { bg: "#F2F4F7", fg: colors.muted };
  return (
    <Card style={styles.cardGap}>
      <View style={styles.rowBetween}>
        <View>
          <Text style={styles.date}>{formatDate(trip.requestedAt)} · {formatTime(trip.requestedAt)}</Text>
          {trip.isDemo ? <Text style={styles.demo}>DEMO</Text> : null}
        </View>
        <View style={[styles.badge, { backgroundColor: sc.bg }]}>
          <Text style={[styles.badgeText, { color: sc.fg }]}>{statusLabel[trip.status] || trip.status}</Text>
        </View>
      </View>
      <View style={styles.route}>
        <View style={styles.routeIcons}>
          <View style={styles.dotOrigin} />
          <View style={styles.routeLine} />
          <MapPin size={14} color={colors.black} />
        </View>
        <View style={{ flex: 1, gap: 10 }}>
          <Text style={styles.addr} numberOfLines={1}>{shortAddress(trip.originAddress)}</Text>
          <Text style={styles.addr} numberOfLines={1}>{shortAddress(trip.destinationAddress)}</Text>
        </View>
      </View>
      <View style={styles.footer}>
        <Text style={styles.meta}>{trip.category === "comfort" ? "Ultra Comfort" : "Ultra"}{trip.distanceMeters ? ` · ${(trip.distanceMeters / 1000).toFixed(1)} km` : ""}</Text>
        <Text style={styles.price}>{trip.priceCents != null ? formatBRL(trip.priceCents) : "—"}</Text>
      </View>
      {trip.driverName ? <Text style={styles.driver}>Motorista: {trip.driverName}{trip.driverVehicle ? ` · ${trip.driverVehicle}` : ""}{trip.driverPlate ? ` (${trip.driverPlate})` : ""}</Text> : null}
    </Card>
  );
}

export default function Atividades() {
  const q = useQuery({ queryKey: ["trips"], queryFn: () => tripsApi.list() });
  const items = q.data?.items ?? [];
  const active = items.filter((t) => !["completed", "cancelled"].includes(t.status));
  const past = items.filter((t) => ["completed", "cancelled"].includes(t.status));

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingTop: 64 }}
      refreshControl={<RefreshControl refreshing={q.isFetching} onRefresh={() => { void q.refetch(); }} />}>
      <Text style={styles.title}>Atividades</Text>
      <Text style={styles.subtitle}>Suas corridas e histórico</Text>

      {q.isLoading ? <Text style={styles.muted}>Carregando atividades...</Text> : null}
      {q.isError ? <Card><Text style={styles.error}>Não foi possível carregar suas atividades. Verifique sua conexão e tente novamente.</Text></Card> : null}

      {!q.isLoading && !q.isError && items.length === 0 ? (
        <EmptyState title="Nenhuma atividade ainda" subtitle="Quando você solicitar uma corrida, ela aparecerá aqui com status e detalhes." />
      ) : null}

      {active.length > 0 ? <Text style={styles.section}>Em andamento</Text> : null}
      {active.map((t) => <TripCard key={t.id} trip={t} />)}

      {past.length > 0 ? <Text style={styles.section}>Histórico</Text> : null}
      {past.map((t) => <TripCard key={t.id} trip={t} />)}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  cardGap: { marginBottom: 12 },
  container: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 30, fontFamily: font.bold, color: colors.black },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 4, marginBottom: 18 },
  section: { fontFamily: font.semibold, fontSize: 16, color: colors.text, marginBottom: 10, marginTop: 8 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: 12 },
  date: { fontFamily: font.medium, fontSize: 13, color: colors.muted },
  demo: { marginTop: 4, alignSelf: "flex-start", fontFamily: font.semibold, fontSize: 10, color: "#92400E", backgroundColor: "#FEF3C7", paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, overflow: "hidden" },
  badge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999 },
  badgeText: { fontFamily: font.semibold, fontSize: 11 },
  route: { flexDirection: "row", gap: 10, marginTop: 14, alignItems: "flex-start" },
  routeIcons: { width: 16, alignItems: "center", paddingTop: 3 },
  dotOrigin: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.limeDark },
  routeLine: { width: 2, height: 18, backgroundColor: colors.line, marginVertical: 3 },
  addr: { fontFamily: font.regular, fontSize: 14, color: colors.text },
  footer: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: colors.line },
  meta: { fontFamily: font.regular, fontSize: 12, color: colors.muted },
  price: { fontFamily: font.bold, fontSize: 16, color: colors.black },
  driver: { marginTop: 10, fontFamily: font.regular, fontSize: 12, color: colors.muted },
  muted: { fontFamily: font.regular, color: colors.muted, marginVertical: 8 },
  error: { fontFamily: font.regular, color: colors.danger, lineHeight: 20 },
});


