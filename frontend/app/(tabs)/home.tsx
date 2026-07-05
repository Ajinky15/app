import { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, Image, ActivityIndicator,
  RefreshControl,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api, Category, Club, Product } from "@/src/api";
import { store } from "@/src/store";

type Recommendation = { product: Product; reason: string };

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [address, setAddress] = useState("Bengaluru, IN");
  const [radius, setRadius] = useState(5);
  const [cats, setCats] = useState<Category[]>([]);
  const [activeCat, setActiveCat] = useState<string | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [recs, setRecs] = useState<Recommendation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(async () => {
    const [u, loc] = await Promise.all([store.getUser(), store.getLocation()]);
    setUser(u);
    if (loc) { setAddress(loc.address); setRadius(loc.radius_km); }

    const [c, p, cl, r] = await Promise.all([
      api.categories(),
      api.products(),
      api.clubs(true),
      api.aiRecommend(u?.id, loc?.address),
    ]);
    setCats(c); setProducts(p); setClubs(cl); setRecs(r);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filteredProducts = activeCat
    ? products.filter((p) => p.category === activeCat)
    : products;

  const searchProducts = query
    ? filteredProducts.filter((p) => p.name.toLowerCase().includes(query.toLowerCase()))
    : filteredProducts;

  const dealsSoon = clubs.slice().sort((a, b) => a.buyers_joined / a.required_buyers - b.buyers_joined / b.required_buyers).reverse().slice(0, 4);

  if (loading) {
    return (
      <SafeAreaView style={styles.root}>
        <View style={styles.center}><ActivityIndicator color={theme.color.brand} /></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.color.brand} />}
      >
        {/* Top Header */}
        <View style={styles.topHeader}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Hi {user?.name?.split(" ")[0] || "there"} 👋</Text>
            <Pressable style={styles.locRow} onPress={() => router.push("/location-setup")} testID="home-location">
              <Ionicons name="location" size={14} color={theme.color.brand} />
              <Text style={styles.locText} numberOfLines={1}>{address}  ·  {radius === 999 ? "City" : `${radius} km`}</Text>
              <Ionicons name="chevron-down" size={14} color={theme.color.muted} />
            </Pressable>
          </View>
          <Pressable style={styles.iconBtn} testID="home-notifications">
            <Ionicons name="notifications-outline" size={20} color={theme.color.onSurface} />
            <View style={styles.notifDot} />
          </Pressable>
          <Pressable style={styles.avatarBtn} onPress={() => router.push("/(tabs)/profile")} testID="home-profile">
            {user?.avatar ? <Image source={{ uri: user.avatar }} style={styles.avatar} /> : <Ionicons name="person" size={18} color="#fff" />}
          </Pressable>
        </View>

        {/* Search */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={theme.color.muted} />
          <TextInput
            placeholder="Search products, brands, categories"
            placeholderTextColor={theme.color.muted}
            value={query}
            onChangeText={setQuery}
            style={styles.searchInput}
            testID="home-search"
          />
          <Pressable testID="home-voice">
            <Ionicons name="mic" size={18} color={theme.color.brand} />
          </Pressable>
        </View>

        {/* Hero Banner */}
        <View style={styles.hero}>
          <View style={styles.heroInner}>
            <View style={styles.heroBadge}>
              <Ionicons name="flash" size={12} color="#fff" />
              <Text style={styles.heroBadgeText}>AI Powered</Text>
            </View>
            <Text style={styles.heroTitle}>Buy Together.{"\n"}Save More.</Text>
            <Text style={styles.heroSubtitle}>Join {clubs.reduce((s, c) => s + c.buyers_joined, 0)}+ buyers nearby unlocking group discounts.</Text>
          </View>
          <View style={styles.heroOrb} />
          <View style={[styles.heroOrb, { right: -30, top: 40, width: 60, height: 60, opacity: 0.15 }]} />
        </View>

        {/* Categories */}
        <View style={{ marginTop: theme.spacing.xl }}>
          <Text style={styles.sectionTitle}>Categories</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
            {cats.map((c) => {
              const active = activeCat === c.id;
              return (
                <Pressable
                  key={c.id}
                  style={styles.catChip}
                  onPress={() => setActiveCat(active ? null : c.id)}
                  testID={`home-category-${c.id}`}
                >
                  <View style={[styles.catIcon, { backgroundColor: active ? c.color : theme.color.brandTertiary }]}>
                    <Ionicons name={c.icon as any} size={20} color={active ? "#fff" : c.color} />
                  </View>
                  <Text style={[styles.catText, active && { color: theme.color.brand, fontWeight: "700" }]}>{c.name}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* Trending Buying Clubs */}
        <SectionHeader title="Trending Buying Clubs" subtitle="Almost full — join before it closes" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
          {clubs.map((c) => (
            <ClubCard key={c.id} club={c} onPress={() => router.push(`/club/${c.id}`)} />
          ))}
        </ScrollView>

        {/* Deals ending soon */}
        <SectionHeader title="Deals Ending Soon" subtitle="Countdown active" />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.hRow}>
          {dealsSoon.map((c) => (
            <DealCard key={c.id} club={c} onPress={() => router.push(`/product/${c.product_id}`)} />
          ))}
        </ScrollView>

        {/* AI Recommendations */}
        <SectionHeader title="AI Picks for You" subtitle="Personalized by location & trends" showAI />
        <View style={styles.recGrid}>
          {recs.map((r) => (
            <Pressable
              key={r.product.id}
              style={styles.recCard}
              onPress={() => router.push(`/product/${r.product.id}`)}
              testID={`home-rec-${r.product.id}`}
            >
              <Image source={{ uri: r.product.image }} style={styles.recImg} />
              <View style={{ padding: 10 }}>
                <Text style={styles.recName} numberOfLines={1}>{r.product.name}</Text>
                <Text style={styles.recPrice}>₹{r.product.club_price.toLocaleString()}</Text>
                <Text style={styles.recReason} numberOfLines={1}>✨ {r.reason}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        {/* All Products / Search Results */}
        <SectionHeader title={activeCat ? `${cats.find(c => c.id === activeCat)?.name}` : "Popular Products"} />
        <View style={styles.productList}>
          {searchProducts.map((p) => (
            <Pressable
              key={p.id}
              style={styles.productRow}
              onPress={() => router.push(`/product/${p.id}`)}
              testID={`home-product-${p.id}`}
            >
              <Image source={{ uri: p.image }} style={styles.productImg} />
              <View style={{ flex: 1 }}>
                <Text style={styles.productBrand}>{p.brand}</Text>
                <Text style={styles.productName} numberOfLines={2}>{p.name}</Text>
                <View style={styles.priceRow}>
                  <Text style={styles.productPrice}>₹{p.club_price.toLocaleString()}</Text>
                  <Text style={styles.productMarket}>₹{p.market_price.toLocaleString()}</Text>
                  <View style={styles.saveBadge}>
                    <Text style={styles.saveText}>{Math.round(((p.market_price - p.club_price) / p.market_price) * 100)}% OFF</Text>
                  </View>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={20} color={theme.color.muted} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function SectionHeader({ title, subtitle, showAI }: { title: string; subtitle?: string; showAI?: boolean }) {
  return (
    <View style={styles.secHeader}>
      <View style={{ flex: 1 }}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Text style={styles.secTitle}>{title}</Text>
          {showAI && (
            <View style={styles.aiPill}>
              <Ionicons name="sparkles" size={10} color={theme.color.brand} />
              <Text style={styles.aiPillText}>AI</Text>
            </View>
          )}
        </View>
        {subtitle && <Text style={styles.secSub}>{subtitle}</Text>}
      </View>
    </View>
  );
}

function ClubCard({ club, onPress }: { club: Club; onPress: () => void }) {
  const p = club.product!;
  const pct = Math.min(100, (club.buyers_joined / club.required_buyers) * 100);
  return (
    <Pressable style={styles.clubCard} onPress={onPress} testID={`home-club-${club.id}`}>
      <Image source={{ uri: p.image }} style={styles.clubImg} />
      <View style={styles.clubOverlay}>
        <View style={styles.trendBadge}>
          <Ionicons name="trending-up" size={11} color="#fff" />
          <Text style={styles.trendBadgeText}>Trending</Text>
        </View>
      </View>
      <View style={{ padding: 12 }}>
        <Text style={styles.clubName} numberOfLines={1}>{p.name}</Text>
        <View style={styles.clubPriceRow}>
          <Text style={styles.clubPrice}>₹{p.club_price.toLocaleString()}</Text>
          <Text style={styles.clubMarket}>₹{p.market_price.toLocaleString()}</Text>
        </View>
        <View style={styles.progressBar}>
          <View style={[styles.progressFill, { width: `${pct}%` }]} />
        </View>
        <View style={styles.clubMetaRow}>
          <Text style={styles.clubMeta}>{club.buyers_joined}/{club.required_buyers} joined</Text>
          <Text style={[styles.clubMeta, { color: theme.color.brand, fontWeight: "700" }]}>-{club.target_discount}%</Text>
        </View>
      </View>
    </Pressable>
  );
}

function DealCard({ club, onPress }: { club: Club; onPress: () => void }) {
  const p = club.product!;
  const hours = Math.max(1, Math.floor((new Date(club.expires_at).getTime() - Date.now()) / 3600000));
  return (
    <Pressable style={styles.dealCard} onPress={onPress}>
      <Image source={{ uri: p.image }} style={styles.dealImg} />
      <View style={styles.dealBody}>
        <Text style={styles.dealName} numberOfLines={1}>{p.name}</Text>
        <View style={styles.dealTimerRow}>
          <Ionicons name="time" size={12} color={theme.color.error} />
          <Text style={styles.dealTimer}>Ends in {hours}h</Text>
        </View>
        <Text style={styles.dealPrice}>₹{p.club_price.toLocaleString()}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  topHeader: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.sm,
    paddingBottom: theme.spacing.md,
  },
  greeting: { fontSize: 22, fontWeight: "800", color: theme.color.onSurface, letterSpacing: -0.4 },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 },
  locText: { fontSize: 12, color: theme.color.muted, fontWeight: "600", maxWidth: 200 },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: theme.color.surfaceSecondary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.color.border,
  },
  notifDot: {
    position: "absolute", top: 8, right: 8, width: 8, height: 8, borderRadius: 4,
    backgroundColor: theme.color.error,
  },
  avatarBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: theme.color.brand,
    alignItems: "center", justifyContent: "center", overflow: "hidden",
  },
  avatar: { width: 40, height: 40 },
  searchWrap: {
    flexDirection: "row", alignItems: "center", gap: 8,
    marginHorizontal: theme.spacing.xl,
    paddingHorizontal: 14, paddingVertical: 12,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.pill,
    borderWidth: 1, borderColor: theme.color.border,
  },
  searchInput: { flex: 1, fontSize: 14, color: theme.color.onSurface },
  hero: {
    marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg,
    height: 160, borderRadius: 24, overflow: "hidden",
    backgroundColor: theme.color.brand,
    padding: theme.spacing.lg, justifyContent: "flex-end",
  },
  heroInner: {},
  heroBadge: {
    flexDirection: "row", alignItems: "center", gap: 4,
    alignSelf: "flex-start",
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.pill,
    borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
    marginBottom: 8,
  },
  heroBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700", letterSpacing: 0.5 },
  heroTitle: { color: "#fff", fontSize: 24, fontWeight: "800", letterSpacing: -0.4, lineHeight: 30 },
  heroSubtitle: { color: "#D1FAE5", fontSize: 12, marginTop: 4 },
  heroOrb: {
    position: "absolute", right: -40, top: -20, width: 140, height: 140, borderRadius: 70,
    backgroundColor: "rgba(255,255,255,0.1)",
  },
  sectionTitle: {
    fontSize: 12, color: theme.color.muted, fontWeight: "700",
    textTransform: "uppercase", letterSpacing: 0.6,
    paddingHorizontal: theme.spacing.xl, marginBottom: 8,
  },
  catRow: { gap: 10, paddingHorizontal: theme.spacing.xl, paddingRight: theme.spacing.xxl },
  catChip: { alignItems: "center", width: 72, flexShrink: 0 },
  catIcon: {
    width: 56, height: 56, borderRadius: 18,
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  catText: { fontSize: 11, color: theme.color.onSurfaceTertiary, textAlign: "center", fontWeight: "600" },
  secHeader: {
    flexDirection: "row", alignItems: "center",
    paddingHorizontal: theme.spacing.xl, marginTop: theme.spacing.xl, marginBottom: theme.spacing.md,
  },
  secTitle: { fontSize: 20, fontWeight: "800", color: theme.color.onSurface, letterSpacing: -0.3 },
  secSub: { fontSize: 12, color: theme.color.muted, marginTop: 2 },
  aiPill: {
    flexDirection: "row", gap: 3, alignItems: "center",
    backgroundColor: theme.color.brandTertiary,
    paddingHorizontal: 6, paddingVertical: 2, borderRadius: theme.radius.pill,
  },
  aiPillText: { fontSize: 9, fontWeight: "800", color: theme.color.brand, letterSpacing: 0.5 },
  hRow: { gap: 12, paddingHorizontal: theme.spacing.xl, paddingRight: theme.spacing.xxl },
  clubCard: {
    width: 240, borderRadius: theme.radius.lg,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
    overflow: "hidden", flexShrink: 0,
    ...theme.shadow.soft,
  },
  clubImg: { width: "100%", height: 140, backgroundColor: theme.color.surfaceTertiary },
  clubOverlay: { position: "absolute", top: 10, left: 10 },
  trendBadge: {
    flexDirection: "row", alignItems: "center", gap: 3,
    backgroundColor: theme.color.brand,
    paddingHorizontal: 8, paddingVertical: 3, borderRadius: theme.radius.pill,
  },
  trendBadgeText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  clubName: { fontSize: 15, fontWeight: "700", color: theme.color.onSurface },
  clubPriceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: 4 },
  clubPrice: { fontSize: 16, fontWeight: "800", color: theme.color.brand },
  clubMarket: { fontSize: 12, color: theme.color.muted, textDecorationLine: "line-through" },
  progressBar: {
    height: 6, backgroundColor: theme.color.surfaceTertiary,
    borderRadius: 3, marginTop: 10, overflow: "hidden",
  },
  progressFill: { height: "100%", backgroundColor: theme.color.brand, borderRadius: 3 },
  clubMetaRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  clubMeta: { fontSize: 11, color: theme.color.muted, fontWeight: "600" },
  dealCard: {
    width: 180, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
    overflow: "hidden", flexShrink: 0,
    ...theme.shadow.soft,
  },
  dealImg: { width: "100%", height: 100 },
  dealBody: { padding: 10 },
  dealName: { fontSize: 13, fontWeight: "700", color: theme.color.onSurface },
  dealTimerRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  dealTimer: { fontSize: 11, color: theme.color.error, fontWeight: "700" },
  dealPrice: { fontSize: 15, fontWeight: "800", color: theme.color.brand, marginTop: 4 },
  recGrid: {
    flexDirection: "row", flexWrap: "wrap", gap: 12,
    paddingHorizontal: theme.spacing.xl,
  },
  recCard: {
    width: "48%", borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border, overflow: "hidden",
    ...theme.shadow.soft,
  },
  recImg: { width: "100%", height: 110 },
  recName: { fontSize: 13, fontWeight: "700", color: theme.color.onSurface },
  recPrice: { fontSize: 14, fontWeight: "800", color: theme.color.brand, marginTop: 2 },
  recReason: { fontSize: 10, color: theme.color.muted, marginTop: 4 },
  productList: { paddingHorizontal: theme.spacing.xl, gap: 10 },
  productRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 12, backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.color.border,
  },
  productImg: { width: 68, height: 68, borderRadius: 12, backgroundColor: theme.color.surfaceTertiary },
  productBrand: { fontSize: 10, color: theme.color.muted, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.4 },
  productName: { fontSize: 14, fontWeight: "700", color: theme.color.onSurface, marginTop: 2 },
  priceRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 4 },
  productPrice: { fontSize: 15, fontWeight: "800", color: theme.color.brand },
  productMarket: { fontSize: 12, color: theme.color.muted, textDecorationLine: "line-through" },
  saveBadge: { backgroundColor: theme.color.brandTertiary, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  saveText: { fontSize: 10, fontWeight: "800", color: theme.color.brand },
});
