import React, { createContext, useContext, useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Navigation } from "lucide-react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSession } from "./auth/Session";
import { tripsApi } from "./services/endpoints";
import { RatingSheet } from "./TripFeedback";

const Context = createContext<{ activeId: string | null; setActiveId: (id: string | null) => void; completeTrip: (id: string) => void }>({ activeId: null, setActiveId: () => {}, completeTrip: () => {} });
export const useActiveTrip = () => useContext(Context);
export function ActiveTripProvider({ children }: { children: React.ReactNode }) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const { isSignedIn } = useSession();
  const [ratingId, setRatingId] = useState<string | null>(null);
  const completeTrip = React.useCallback((id: string) => { setActiveId(null); setRatingId(id); }, []);
  useEffect(() => {
    if (!isSignedIn) { setActiveId(null); return; }
    let live = true;
    void tripsApi.list().then(data => {
      const active = data.items.find(t => !["completed", "cancelled"].includes(t.status));
      if (live && active) setActiveId(active.id);
    }).catch(() => {});
    return () => { live = false; };
  }, [isSignedIn]);
  useEffect(() => {
    if (!isSignedIn || !activeId) return;
    let live = true;
    const check = async () => {
      try {
        const trip = await tripsApi.get(activeId);
        if (!live) return;
        if (trip.status === "completed") completeTrip(activeId);
        if (trip.status === "cancelled") setActiveId(null);
      } catch {}
    };
    const timer = setInterval(() => void check(), 8000);
    return () => { live = false; clearInterval(timer); };
  }, [activeId, isSignedIn, completeTrip]);
  return <Context.Provider value={{ activeId, setActiveId, completeTrip }}>{children}
    <RatingSheet visible={!!ratingId} title="Avalie o motorista" onClose={() => setRatingId(null)}
      onRate={async n => { if (ratingId) await tripsApi.rate(ratingId, n); }}/>
  </Context.Provider>;
}
export function ActiveTripButton() {
  const { activeId } = useActiveTrip();
  const path = usePathname(), router = useRouter(), insets = useSafeAreaInsets();
  if (!activeId || path.startsWith("/corrida/")) return null;
  return <View pointerEvents="box-none" style={[s.wrap, { bottom: insets.bottom + 130 }]}>
    <Pressable accessibilityRole="button" accessibilityLabel="Voltar à corrida" style={s.button} onPress={() => router.push({ pathname: "/corrida/[id]", params: { id: activeId } })}>
      <Navigation size={27} color="#111" strokeWidth={2.5}/>
    </Pressable>
  </View>;
}
const s = StyleSheet.create({
  wrap: { position: "absolute", right: 14, elevation: 9 },
  button: { width: 56, height: 56, alignItems: "center", justifyContent: "center",
    backgroundColor: "#B6FF2E", borderWidth: 2.5, borderColor: "#111", borderRadius: 28, elevation: 5 },
});
