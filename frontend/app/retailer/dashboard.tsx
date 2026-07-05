import { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, ScrollView, Image, ActivityIndicator,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { store } from "@/src/store";

export default function RetailerDashboard() {
  const router = useRouter();
  const [tab, setTab] = useState<"overview" | "products" | "demand">("overview");
  const [retailer, setRetailer] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const user = await store.getUser();
    if (!user) { router.replace("/login"); return; }
    const r = await api.myRetailer(user.id).catch(() => null);
    if (!r || !r.id) { router.replace("/retailer/onboard"); return; }
    setRetailer(r);
    const [ps, ana] = await Promise.all([
      api.retailerProducts(r.id),
      api.retailerAnalytics(r.id),
    ]);
    setProducts(ps); setAnalytics(ana);
    setLoading(false);
  }, [router]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const logout = async () => {
    await store.clearUser();
    router.replace("/login");
  };

  if (loading || !retailer) {
    return <SafeAreaView style={styles.root}><View style={styles.center}><ActivityIndicator color={theme.color.brand} /></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
        {/* Header */}
        <LinearGradient colors={["#047857", "#059669"]} style={styles.header}>
          <View style={styles.hRow}>
            <View style={styles.storeIcon}>
              <Ionicons name="storefront" size={22} color="#fff" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.storeName}>{retailer.name}</Text>
              <Text style={styles.storeSub}>{retailer.category} · {retailer.address}</Text>
            </View>
            <Pressable style={styles.logoutBtn} onPress={logout} testID="retailer-logout">
              <Ionicons name="log-out-outline" size={20} color="#fff" />
            </Pressable>
          </View>

          <View style={styles.metrics}>
            <Metric label="Products" value={analytics?.total_products ?? 0} />
            <Metric label="Active Clubs" value={analytics?.active_clubs ?? 0} />
            <Metric label="Interested" value={analytics?.total_interested_buyers ?? 0} />
          </View>
        </LinearGradient>

        {/* Tabs */}
        <View style={styles.tabs}>
          <TabPill label="Overview" active={tab === "overview"} onPress={() => setTab("overview")} testID="retailer-tab-overview" />
          <TabPill label="Products" active={tab === "products"} onPress={() => setTab("products")} testID="retailer-tab-products" />
          <TabPill label="Demand" active={tab === "demand"} onPress={() => setTab("demand")} testID="retailer-tab-demand" />
        </View>

        {tab === "overview" && (
          <View style={styles.section}>
            <View style={styles.revCard}>
              <Text style={styles.revLabel}>Estimated Revenue Potential</Text>
              <Text style={styles.revValue}>₹{(analytics?.estimated_revenue || 0).toLocaleString()}</Text>
              <Text style={styles.revSub}>Based on {analytics?.total_interested_buyers ?? 0} nearby interested buyers.</Text>
            </View>

            <Text style={styles.sTitle}>Quick actions</Text>
            <View style={styles.quickRow}>
              <QuickAction icon="add-circle" label="Add product" onPress={() => router.push("/retailer/add-product")} />
              <QuickAction icon="analytics" label="View demand" onPress={() => setTab("demand")} />
              <QuickAction icon="pricetag" label="Manage products" onPress={() => setTab("products")} />
            </View>

            <View style={styles.tipCard}>
              <Ionicons name="sparkles" size={16} color={theme.color.brand} />
              <Text style={styles.tipText}>Buyers in your area are actively looking for {analytics?.top_categories?.[0]?.category || "electronics"}. Consider adding matching products.</Text>
            </View>
          </View>
        )}

        {tab === "products" && (
          <View style={styles.section}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={styles.sTitle}>Your products ({products.length})</Text>
              <Pressable style={styles.addBtn} onPress={() => router.push("/retailer/add-product")} testID="retailer-add-product">
                <Ionicons name="add" size={18} color="#fff" />
                <Text style={styles.addBtnText}>Add</Text>
              </Pressable>
            </View>
            {products.length === 0 ? (
              <View style={styles.empty}>
                <Ionicons name="cube-outline" size={40} color={theme.color.border} />
                <Text style={styles.emptyTitle}>No products yet</Text>
                <Text style={styles.emptySub}>Add your first product to appear in buying clubs.</Text>
              </View>
            ) : (
              <View style={{ gap: 10, marginTop: 12 }}>
                {products.map((p) => (
                  <View key={p.id} style={styles.pCard}>
                    <Image source={{ uri: p.image }} style={styles.pImg} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pName} numberOfLines={1}>{p.name}</Text>
                      <Text style={styles.pMeta}>₹{p.club_price.toLocaleString()} · <Text style={{ textDecorationLine: "line-through", color: theme.color.muted }}>₹{p.market_price.toLocaleString()}</Text></Text>
                    </View>
                    <Pressable
                      style={styles.delBtn}
                      onPress={async () => {
                        await api.deleteRetailerProduct(retailer.id, p.id);
                        setProducts((prev) => prev.filter((x) => x.id !== p.id));
                        api.retailerAnalytics(retailer.id).then(setAnalytics).catch(() => {});
                      }}
                      testID={`retailer-delete-${p.id}`}
                    >
                      <Ionicons name="trash-outline" size={16} color={theme.color.error} />
                    </Pressable>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}

        {tab === "demand" && (
          <View style={styles.section}>
            <Text style={styles.sTitle}>Top Categories in Your Area</Text>
            <View style={{ gap: 10, marginTop: 12 }}>
              {(analytics?.top_categories || []).map((c: any, i: number) => (
                <View key={c.category} style={styles.demandRow}>
                  <View style={styles.demandRank}><Text style={styles.demandRankText}>{i + 1}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.demandName}>{c.category}</Text>
                    <View style={styles.demandBar}>
                      <View style={[styles.demandFill, { width: `${Math.min(100, (c.demand / (analytics?.top_categories?.[0]?.demand || 1)) * 100)}%` }]} />
                    </View>
                  </View>
                  <Text style={styles.demandValue}>{c.demand} buyers</Text>
                </View>
              ))}
              {(!analytics?.top_categories || analytics.top_categories.length === 0) && (
                <Text style={{ color: theme.color.muted, fontSize: 13, textAlign: "center", paddingVertical: 20 }}>No demand data yet. Check back soon.</Text>
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ label, value }: any) {
  return (
    <View style={styles.metric}>
      <Text style={styles.metricValue}>{value}</Text>
      <Text style={styles.metricLabel}>{label}</Text>
    </View>
  );
}

function TabPill({ label, active, onPress, testID }: any) {
  return (
    <Pressable style={[styles.tabPill, active && styles.tabPillActive]} onPress={onPress} testID={testID}>
      <Text style={[styles.tabPillText, active && styles.tabPillTextActive]}>{label}</Text>
    </Pressable>
  );
}

function QuickAction({ icon, label, onPress }: any) {
  return (
    <Pressable style={styles.quickCard} onPress={onPress}>
      <View style={styles.quickIcon}><Ionicons name={icon} size={18} color={theme.color.brand} /></View>
      <Text style={styles.quickLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    padding: theme.spacing.xl, paddingBottom: theme.spacing.xxl,
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  hRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  storeIcon: {
    width: 44, height: 44, borderRadius: 14,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
  },
  storeName: { fontSize: 18, fontWeight: "800", color: "#fff", letterSpacing: -0.3 },
  storeSub: { fontSize: 12, color: "#D1FAE5", marginTop: 2 },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.15)",
    alignItems: "center", justifyContent: "center",
  },
  metrics: { flexDirection: "row", gap: 10, marginTop: theme.spacing.xl },
  metric: {
    flex: 1, padding: 12, borderRadius: theme.radius.md,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.2)",
  },
  metricValue: { fontSize: 22, fontWeight: "800", color: "#fff" },
  metricLabel: { fontSize: 11, color: "#D1FAE5", fontWeight: "600", marginTop: 2 },
  tabs: {
    flexDirection: "row", gap: 8,
    paddingHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg,
  },
  tabPill: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: theme.radius.pill,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
  },
  tabPillActive: { backgroundColor: theme.color.brand, borderColor: theme.color.brand },
  tabPillText: { fontSize: 13, fontWeight: "700", color: theme.color.onSurface },
  tabPillTextActive: { color: "#fff" },
  section: { padding: theme.spacing.xl },
  revCard: {
    padding: 16, borderRadius: theme.radius.md,
    backgroundColor: theme.color.brandTertiary,
    marginBottom: theme.spacing.xl,
  },
  revLabel: { fontSize: 11, fontWeight: "800", color: theme.color.brand, textTransform: "uppercase", letterSpacing: 0.5 },
  revValue: { fontSize: 28, fontWeight: "800", color: theme.color.brand, marginTop: 4, letterSpacing: -0.5 },
  revSub: { fontSize: 12, color: theme.color.onBrandTertiary, marginTop: 4 },
  sTitle: { fontSize: 15, fontWeight: "800", color: theme.color.onSurface, marginBottom: 10 },
  quickRow: { flexDirection: "row", gap: 10 },
  quickCard: {
    flex: 1, padding: 12, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
    alignItems: "center",
  },
  quickIcon: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: theme.color.brandTertiary,
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  quickLabel: { fontSize: 11, fontWeight: "700", color: theme.color.onSurface, textAlign: "center" },
  tipCard: {
    flexDirection: "row", gap: 8, alignItems: "flex-start",
    marginTop: theme.spacing.xl, padding: 12, borderRadius: theme.radius.md,
    backgroundColor: theme.color.brandTertiary,
  },
  tipText: { fontSize: 12, color: theme.color.onBrandTertiary, flex: 1, lineHeight: 17 },
  addBtn: {
    flexDirection: "row", gap: 4, alignItems: "center",
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.pill,
    backgroundColor: theme.color.brand,
  },
  addBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  empty: { alignItems: "center", padding: theme.spacing.xxl },
  emptyTitle: { fontSize: 16, fontWeight: "800", color: theme.color.onSurface, marginTop: 12 },
  emptySub: { fontSize: 12, color: theme.color.muted, marginTop: 4, textAlign: "center" },
  pCard: {
    flexDirection: "row", gap: 10, alignItems: "center",
    padding: 10, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
  },
  pImg: { width: 56, height: 56, borderRadius: 10, backgroundColor: theme.color.surfaceTertiary },
  pName: { fontSize: 14, fontWeight: "700", color: theme.color.onSurface },
  pMeta: { fontSize: 12, color: theme.color.brand, fontWeight: "700", marginTop: 2 },
  delBtn: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: "#FEE2E2", alignItems: "center", justifyContent: "center",
  },
  demandRow: {
    flexDirection: "row", gap: 10, alignItems: "center",
    padding: 12, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
  },
  demandRank: {
    width: 28, height: 28, borderRadius: 8,
    backgroundColor: theme.color.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  demandRankText: { fontSize: 13, fontWeight: "800", color: theme.color.brand },
  demandName: { fontSize: 13, fontWeight: "700", color: theme.color.onSurface, textTransform: "capitalize" },
  demandBar: { height: 5, backgroundColor: theme.color.surfaceTertiary, borderRadius: 3, marginTop: 4, overflow: "hidden" },
  demandFill: { height: "100%", backgroundColor: theme.color.brand },
  demandValue: { fontSize: 11, fontWeight: "700", color: theme.color.muted },
});
