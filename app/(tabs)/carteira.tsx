import React from "react";
import { View, Text, StyleSheet, ScrollView, RefreshControl } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { walletApi } from "../../src/services/endpoints";
import { formatBRL, formatDate } from "../../src/services/format";
import { colors, font, spacing } from "../../src/theme/tokens";
import { Card, EmptyState } from "../../src/components/UI";
import { ArrowDownLeft, ArrowUpRight, CreditCard } from "lucide-react-native";

export default function Carteira() {
  const walletQ = useQuery({ queryKey: ["wallet"], queryFn: walletApi.get });
  const txQ = useQuery({ queryKey: ["wallet-tx"], queryFn: walletApi.transactions });

  const balance = walletQ.data?.balanceCents ?? 0;
  const txs = txQ.data?.items ?? [];

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ padding: 20, paddingTop: 64 }}
      refreshControl={<RefreshControl refreshing={walletQ.isFetching} onRefresh={() => { walletQ.refetch(); txQ.refetch(); }} />}>
      <Text style={styles.title}>Carteira</Text>
      <Text style={styles.subtitle}>Saldo e movimentações</Text>

      <View style={styles.balanceCard}>
        <Text style={styles.balanceLabel}>Saldo disponível</Text>
        <Text style={styles.balanceValue}>{formatBRL(balance)}</Text>
        <Text style={styles.balanceHint}>Ultra Driver • BRL</Text>
      </View>

      <Text style={styles.section}>Métodos de pagamento</Text>
      <Card style={styles.cardGap}>
        <View style={styles.methodRow}>
          <View style={styles.methodIcon}><CreditCard size={18} color={colors.black} /></View>
          <View style={{ flex: 1 }}>
            <Text style={styles.methodTitle}>Pagamento no app</Text>
            <Text style={styles.methodSub}>Cartão / Pix / Carteira (estrutura preparada)</Text>
          </View>
        </View>
        <Text style={styles.note}>Nenhuma cobrança real é realizada neste ambiente. Integração com provedor de pagamentos pendente.</Text>
      </Card>

      <Text style={styles.section}>Histórico de movimentações</Text>
      {walletQ.isLoading ? <Text style={styles.muted}>Carregando...</Text> : null}
      {walletQ.isError ? <Text style={styles.error}>Não foi possível carregar a carteira. Verifique sua conexão e a API.</Text> : null}
      {!walletQ.isLoading && txs.length === 0 ? <EmptyState title="Sem movimentações" subtitle="Quando você usar a Ultra Driver, seus créditos e débitos aparecerão aqui." /> : null}
      {txs.map((tx) => {
        const isCredit = tx.type === "credit" || tx.type === "refund";
        return (
          <View key={tx.id} style={styles.txRow}>
            <View style={[styles.txIcon, { backgroundColor: isCredit ? "#ECFDF3" : "#FFF5F2" }]}>
              {isCredit ? <ArrowDownLeft size={18} color="#067647" /> : <ArrowUpRight size={18} color="#C4320A" />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.txTitle}>{tx.description}</Text>
              <Text style={styles.txDate}>{formatDate(tx.createdAt)}</Text>
            </View>
            <Text style={[styles.txValue, { color: isCredit ? "#067647" : colors.text }]}>{isCredit ? "+" : "-"} {formatBRL(Math.abs(tx.amountCents))}</Text>
          </View>
        );
      })}
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  cardGap: { marginBottom: 12 },
  container: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 30, fontFamily: font.bold, color: colors.black },
  subtitle: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 4, marginBottom: 18 },
  balanceCard: { backgroundColor: colors.lime, borderRadius: 24, padding: 22, marginBottom: 18 },
  balanceLabel: { fontFamily: font.medium, color: "#2A2A2A", fontSize: 14 },
  balanceValue: { fontFamily: font.bold, color: colors.black, fontSize: 36, marginTop: 8 },
  balanceHint: { fontFamily: font.regular, color: "#2A2A2A", fontSize: 12, marginTop: 8 },
  section: { fontFamily: font.semibold, fontSize: 16, color: colors.text, marginBottom: 10, marginTop: 6 },
  methodRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  methodIcon: { width: 40, height: 40, borderRadius: 12, backgroundColor: "#F3F6EE", alignItems: "center", justifyContent: "center" },
  methodTitle: { fontFamily: font.semibold, color: colors.text, fontSize: 14 },
  methodSub: { fontFamily: font.regular, color: colors.muted, fontSize: 12, marginTop: 2 },
  note: { fontFamily: font.regular, color: colors.muted, fontSize: 12, marginTop: 12, lineHeight: 18 },
  txRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  txIcon: { width: 40, height: 40, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  txTitle: { fontFamily: font.medium, color: colors.text, fontSize: 14 },
  txDate: { fontFamily: font.regular, color: colors.muted, fontSize: 12, marginTop: 2 },
  txValue: { fontFamily: font.semibold, fontSize: 14 },
  muted: { fontFamily: font.regular, color: colors.muted },
  error: { fontFamily: font.regular, color: colors.danger, marginVertical: 8 },
});


