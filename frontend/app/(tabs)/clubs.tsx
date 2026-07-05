import { useState, useCallback } from "react";
import { View, Text, StyleSheet, ScrollView, Pressable, Image, ActivityIndicator } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api, Club } from "@/src/api";
import { store } from "@/src/store";

export default function ClubsScreen() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"my" | "all">("all");

  const load = useCallback(async () => {
    const u = await store.getUser();
    setUser(u);
    const c = await api.clubs();
    setClubs(c);
    setLoading(false);
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const myClubs = user ? clubs.filter((c) => c.members?.some((m) => m.user_id === user.id)) : [];
  const displayed = tab === "my" ? myClubs : clubs;

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Buying Clubs</Text>
        <View style={styles.tabs}>
          <Pressable
            style={[styles.tab, tab === "all" && styles.tabActive]}
            onPress={() => setTab("all")}
            testID="clubs-tab-all"
          >
            <Text style={[styles.tabText, tab === "all" && styles.tabTextActive]}>Discover</Text>
          </Pressable>
          <Pressable
            style={[styles.tab, tab === "my" && styles.tabActive]}
            onPress={() => setTab("my")}
            testID="clubs-tab-my"
          >
            <Text style={[styles.tabText, tab === "my" && styles.tabTextActive]}>My Clubs ({myClubs.length})</Text>
          </Pressable>
        </View>
      </View>

      {loading ? (
        <View style={styles.center}><ActivityIndicator color={theme.color.brand} /></View>
      ) : displayed.length === 0 ? (
        <View style={styles.center}>
          <Ionicons name="people-outline" size={56} color={theme.color.border} />
          <Text style={styles.emptyTitle}>No clubs yet</Text>
          <Text style={styles.emptySub}>Join a buying club from Home to unlock group discounts.</Text>
          <Pressable style={styles.emptyBtn} onPress={() => router.push("/(tabs)/home")}>
            <Text style={styles.emptyBtnText}>Browse Clubs</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 120, paddingHorizontal: theme.spacing.xl, gap: 12 }}>
          {displayed.map((c) => {
            const p = c.product!;
            const pct = Math.min(100, (c.buyers_joined / c.required_buyers) * 100);
            const hours = Math.max(0, Math.floor((new Date(c.expires_at).getTime() - Date.now()) / 3600000));
            return (
              <Pressable key={c.id} style={styles.card} onPress={() => router.push(`/club/${c.id}`)} testID={`clubs-item-${c.id}`}>
                <Image source={{ uri: p.image }} style={styles.img} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.brand}>{p.brand}</Text>
                  <Text style={styles.name} numberOfLines={1}>{p.name}</Text>
                  <View style={styles.priceRow}>
                    <Text style={styles.price}>₹{p.club_price.toLocaleString()}</Text>
                    <View style={styles.discBadge}>
                      <Text style={styles.discText}>-{c.target_discount}%</Text>
                    </View>
                  </View>
                  <View style={styles.bar}>
                    <View style={[styles.barFill, { width: `${pct}%` }]} />
                  </View>
                  <View style={styles.metaRow}>
                    <Text style={styles.meta}>{c.buyers_joined}/{c.required_buyers} joined</Text>
                    <Text style={[styles.meta, { color: hours < 12 ? theme.color.error : theme.color.muted }]}>⏱ {hours}h left</Text>
                  </View>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center", padding: theme.spacing.xl },
  header: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.md },
  title: { fontSize: 26, fontWeight: "800", color: theme.color.onSurface, letterSpacing: -0.4 },
  tabs: {
    flexDirection: "row", backgroundColor: theme.color.surfaceTertiary,
    borderRadius: theme.radius.pill, padding: 4, marginTop: theme.spacing.md,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: theme.radius.pill, alignItems: "center" },
  tabActive: { backgroundColor: theme.color.brand },
  tabText: { fontSize: 13, fontWeight: "700", color: theme.color.muted },
  tabTextActive: { color: "#fff" },
  card: {
    flexDirection: "row", gap: 12, padding: 12,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.color.border,
    ...theme.shadow.soft,
  },
  img: { width: 88, height: 88, borderRadius: 12, backgroundColor: theme.color.surfaceTertiary },
  brand: { fontSize: 10, fontWeight: "800", color: theme.color.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  name: { fontSize: 14, fontWeight: "700", color: theme.color.onSurface, marginTop: 2 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  price: { fontSize: 15, fontWeight: "800", color: theme.color.brand },
  discBadge: { backgroundColor: theme.color.brandTertiary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  discText: { fontSize: 10, fontWeight: "800", color: theme.color.brand },
  bar: { height: 5, backgroundColor: theme.color.surfaceTertiary, borderRadius: 3, marginTop: 8, overflow: "hidden" },
  barFill: { height: "100%", backgroundColor: theme.color.brand },
  metaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  meta: { fontSize: 11, color: theme.color.muted, fontWeight: "600" },
  emptyTitle: { fontSize: 18, fontWeight: "800", color: theme.color.onSurface, marginTop: 16 },
  emptySub: { fontSize: 13, color: theme.color.muted, marginTop: 6, textAlign: "center" },
  emptyBtn: {
    marginTop: 20, paddingHorizontal: 24, paddingVertical: 12,
    backgroundColor: theme.color.brand, borderRadius: theme.radius.pill,
  },
  emptyBtnText: { color: "#fff", fontWeight: "700" },
});
