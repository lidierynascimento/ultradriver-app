import React, { useEffect, useState } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Modal, ActivityIndicator, RefreshControl } from "react-native";
import { frontendPreview } from "../src/preview/mode";
import { previewLocation } from "../src/preview/data";
import { useSession } from "../src/auth/Session";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { colors, font } from "../src/theme/tokens";
import { Card } from "../src/components/UI";
import { Input } from "../src/components/Input";
import { Button } from "../src/components/Button";
import { meApi, placesApi } from "../src/services/endpoints";
import { ArrowLeft, LogOut, User, MapPin, Shield, FileText, Trash2, Plus } from "lucide-react-native";

export default function Conta() {
  const { signOut, user } = useSession();
  const router = useRouter();
  const qc = useQueryClient();
  const meQ = useQuery({ queryKey: ["me"], queryFn: meApi.get });
  const placesQ = useQuery({ queryKey: ["saved-places"], queryFn: placesApi.list });

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [placeLabel, setPlaceLabel] = useState("");
  const [placeAddress, setPlaceAddress] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  useEffect(() => {
    if (meQ.data?.profile) {
      setName(meQ.data.profile.fullName && meQ.data.profile.fullName !== "Usuário Ultra" ? meQ.data.profile.fullName : user?.fullName || user?.firstName || "");
      setPhone(meQ.data.profile.phone || "");
    } else if (user) {
      setName(user.fullName || user.firstName || "");
    }
  }, [meQ.data, user]);

  const saveProfile = useMutation({
    mutationFn: () => meApi.patch({ fullName: name.trim(), phone: phone.trim() || null }),
    onSuccess: () => { setMsg("Perfil atualizado."); qc.invalidateQueries({ queryKey: ["me"] }); },
    onError: (e: any) => setMsg(e?.message || "Não foi possível salvar o perfil."),
  });

  const addPlace = useMutation({
    mutationFn: () => placesApi.create({ label: placeLabel.trim(), address: placeAddress.trim(), latitude: frontendPreview ? previewLocation.latitude : -23.55052, longitude: frontendPreview ? previewLocation.longitude : -46.633308 }),
    onSuccess: () => { setPlaceLabel(""); setPlaceAddress(""); qc.invalidateQueries({ queryKey: ["saved-places"] }); },
    onError: (e: any) => setMsg(e?.message || "Não foi possível salvar o local."),
  });

  const removePlace = useMutation({
    mutationFn: (id: string) => placesApi.remove(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["saved-places"] }),
  });

  const onLogout = async () => {
    if (signingOut) return;
    setSigningOut(true);
    setLogoutError("");
    try {
      await signOut();
      await qc.cancelQueries();
      qc.clear();
      setLogoutOpen(false);
      router.replace("/(auth)/login");
    } catch {
      setLogoutError("Não foi possível sair. Tente novamente.");
    } finally {
      setSigningOut(false);
    }
  };

  const places = placesQ.data?.items ?? [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingTop: 64 }}
      refreshControl={<RefreshControl refreshing={meQ.isFetching || placesQ.isFetching} onRefresh={() => { meQ.refetch(); placesQ.refetch(); }} />}>
      <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Voltar" style={{ alignSelf: "flex-start", padding: 8, marginBottom: 12 }}>
        <ArrowLeft size={24} color={colors.black} />
      </Pressable>
      <Text style={styles.title}>Conta</Text>
      <Text style={styles.subtitle}>Seu perfil e preferências</Text>

      <Card style={styles.cardGap}>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}><User size={24} color={colors.black} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>{name || "Passageiro Ultra Driver"}</Text>
            <Text style={styles.email}>{user?.primaryEmailAddress?.emailAddress || meQ.data?.user?.email || "—"}</Text>
          </View>
        </View>
      </Card>

      <Text style={styles.section}>Dados pessoais</Text>
      <Card style={styles.cardGap}>
        <Input label="Nome completo" value={name} onChangeText={setName} placeholder="Seu nome" />
        <Input label="Telefone" value={phone} onChangeText={setPhone} placeholder="(11) 99999-9999" keyboardType="phone-pad" />
        {msg ? <Text style={styles.msg}>{msg}</Text> : null}
        <Button title="Salvar alterações" onPress={() => saveProfile.mutate()} loading={saveProfile.isPending} />
      </Card>

      <Text style={styles.section}>Locais salvos</Text>
      <Card style={styles.cardGap}>
        {placesQ.isLoading ? <Text style={styles.muted}>Carregando locais...</Text> : null}
        {!placesQ.isLoading && places.length === 0 ? <Text style={styles.muted}>Nenhum local salvo. Adicione um endereço frequente.</Text> : null}
        {places.map((p: any) => (
          <View key={p.id} style={styles.placeRow}>
            <MapPin size={16} color={colors.limeDark} />
            <View style={{ flex: 1 }}>
              <Text style={styles.placeLabel}>{p.label}</Text>
              <Text style={styles.placeAddr} numberOfLines={1}>{p.address}</Text>
            </View>
            <Pressable onPress={() => removePlace.mutate(p.id)} hitSlop={10}><Trash2 size={16} color={colors.danger} /></Pressable>
          </View>
        ))}
        <View style={{ marginTop: 12, gap: 10 }}>
          <Input label="Novo local (apelido)" value={placeLabel} onChangeText={setPlaceLabel} placeholder="Ex.: Casa" />
          <Input label="Endereço" value={placeAddress} onChangeText={setPlaceAddress} placeholder="Rua, número, bairro" />
          <Button title="Adicionar local" variant="secondary" onPress={() => addPlace.mutate()} loading={addPlace.isPending} disabled={!placeLabel.trim() || !placeAddress.trim()} />
          <Text style={styles.note}>Endereços em prévia usam coordenadas de demonstração.</Text>
        </View>
      </Card>

      <Text style={styles.section}>Configurações</Text>
      <Card style={styles.cardGap}>
        <View style={styles.infoRow}><Shield size={18} color={colors.black} /><Text style={styles.infoText}>Privacidade e segurança</Text></View>
        <View style={styles.infoRow}><FileText size={18} color={colors.black} /><Text style={styles.infoText}>Termos e Política de Privacidade</Text></View>
        <Text style={styles.note}>Documentos legais: configure os links oficiais antes da publicação.</Text>
      </Card>

      <Pressable accessibilityRole="button" disabled={signingOut} style={styles.logout} onPress={() => { setLogoutError(""); setLogoutOpen(true); }}>
        <LogOut size={20} color={colors.black} />
        <Text style={styles.logoutText}>{signingOut ? "Saindo..." : "Sair da conta"}</Text>
      </Pressable>
      <Text style={styles.version}>Ultra Driver · versão base MVP</Text>
      <Modal visible={logoutOpen} transparent animationType="fade" onRequestClose={() => { if (!signingOut) setLogoutOpen(false); }}>
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.title}>Sair da conta</Text>
            <Text style={styles.subtitle}>Deseja encerrar sua sessão?</Text>
            {logoutError ? <Text accessibilityRole="alert" style={{ color: "#B42318" }}>{logoutError}</Text> : null}
            <View style={styles.modalActions}>
              <Pressable disabled={signingOut} style={styles.cancelButton} onPress={() => setLogoutOpen(false)}><Text style={styles.logoutText}>Cancelar</Text></Pressable>
              <Pressable disabled={signingOut} style={[styles.logout, { flex: 1 }]} onPress={() => void onLogout()}>
                {signingOut ? <ActivityIndicator color="#111" /> : <Text style={styles.logoutText}>Sair</Text>}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.5)", justifyContent: "center", padding: 24 },
  modalCard: { backgroundColor: colors.bg, borderWidth: 2, borderColor: "#111", borderRadius: 20, padding: 22, gap: 8 },
  modalActions: { flexDirection: "row", gap: 10, marginTop: 8 },
  cancelButton: { flex: 1, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#111", borderRadius: 12, paddingVertical: 14 },
  cardGap: { marginBottom: 12 },
  container: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 30, fontFamily: font.bold, color: colors.black },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 4, marginBottom: 18 },
  section: { fontFamily: font.semibold, fontSize: 16, color: colors.text, marginBottom: 10, marginTop: 6 },
  profileHeader: { flexDirection: "row", alignItems: "center", gap: 14 },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: "#F3F6EE", alignItems: "center", justifyContent: "center" },
  name: { fontFamily: font.semibold, fontSize: 17, color: colors.text },
  email: { fontFamily: font.regular, fontSize: 13, color: colors.muted, marginTop: 2 },
  msg: { fontFamily: font.regular, fontSize: 13, color: colors.limeDark },
  muted: { fontFamily: font.regular, fontSize: 13, color: colors.muted, lineHeight: 20 },
  placeRow: { flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: colors.line },
  placeLabel: { fontFamily: font.medium, fontSize: 14, color: colors.text },
  placeAddr: { fontFamily: font.regular, fontSize: 12, color: colors.muted, marginTop: 2 },
  note: { fontFamily: font.regular, fontSize: 12, color: colors.muted, marginTop: 10, lineHeight: 18 },
  infoRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  infoText: { fontFamily: font.medium, fontSize: 14, color: colors.text },
  logout: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 14, borderRadius: 12, borderWidth: 2, borderColor: "#111", backgroundColor: "#C7F20B" },
  logoutText: { fontFamily: font.semibold, fontSize: 16, color: colors.black },
  version: { marginTop: 16, textAlign: "center", fontFamily: font.regular, fontSize: 12, color: colors.muted },
});


