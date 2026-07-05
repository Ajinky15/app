import { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, Image, ActivityIndicator, Dimensions,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api, Product, Club } from "@/src/api";
import { store } from "@/src/store";

const { width } = Dimensions.get("window");

export default function ProductDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [club, setClub] = useState<Club | null>(null);
  const [retailers, setRetailers] = useState<any[]>([]);
  const [aiSummary, setAiSummary] = useState<any>(null);
  const [aiScore, setAiScore] = useState<any>(null);
  const [aiPricePred, setAiPricePred] = useState<any>(null);
  const [joining, setJoining] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!id) return;
    const res = await api.product(id);
    setProduct(res.product); setClub(res.club); setRetailers(res.retailers || []);
    setLoading(false);
    // AI in background
    api.aiSummary(res.product.name).then(setAiSummary).catch(() => {});
    if (res.club) {
      api.aiDealScore(res.product.name, res.product.market_price, res.product.club_price, res.club.buyers_joined, res.club.required_buyers)
        .then(setAiScore).catch(() => {});
    }
    api.aiPricePred(res.product.name, res.product.club_price, res.product.market_price).then(setAiPricePred).catch(() => {});
  }, [id]);

  useEffect(() => { load(); }, [load]);

  const joinClub = async () => {
    if (!club) return;
    const user = await store.getUser();
    if (!user) { router.push("/login"); return; }
    setJoining(true);
    try {
      await api.joinClub(club.id, user.id);
      router.push(`/club/${club.id}`);
    } finally { setJoining(false); }
  };

  if (loading || !product) {
    return <SafeAreaView style={styles.root}><View style={styles.center}><ActivityIndicator color={theme.color.brand} /></View></SafeAreaView>;
  }

  const savings = product.market_price - product.club_price;
  const savingsPct = Math.round((savings / product.market_price) * 100);
  const pct = club ? Math.min(100, (club.buyers_joined / club.required_buyers) * 100) : 0;
  const hours = club ? Math.max(0, Math.floor((new Date(club.expires_at).getTime() - Date.now()) / 3600000)) : 0;

  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.heroWrap}>
          <Image source={{ uri: product.image }} style={styles.heroImg} />
          <LinearGradient colors={["rgba(0,0,0,0.15)", "transparent"]} style={styles.heroGradient} />
          <SafeAreaView edges={["top"]} style={styles.heroSafe}>
            <View style={styles.heroBar}>
              <Pressable style={styles.iconBtn} onPress={() => router.back()} testID="product-back">
                <Ionicons name="chevron-back" size={22} color={theme.color.onSurface} />
              </Pressable>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <Pressable style={styles.iconBtn}><Ionicons name="heart-outline" size={20} color={theme.color.onSurface} /></Pressable>
                <Pressable style={styles.iconBtn}><Ionicons name="share-outline" size={20} color={theme.color.onSurface} /></Pressable>
              </View>
            </View>
          </SafeAreaView>
          {aiScore && (
            <View style={styles.scoreBadge}>
              <View style={styles.scoreCircle}>
                <Text style={styles.scoreNum}>{aiScore.score}</Text>
              </View>
              <View>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Ionicons name="sparkles" size={10} color="#fff" />
                  <Text style={styles.scoreLabelTop}>AI DEAL SCORE</Text>
                </View>
                <Text style={styles.scoreLabel}>{aiScore.label}</Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.body}>
          <Text style={styles.brand}>{product.brand}</Text>
          <Text style={styles.name}>{product.name}</Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={14} color={theme.color.warning} />
            <Text style={styles.rating}>{product.rating}</Text>
            <Text style={styles.reviews}>({product.reviews_count.toLocaleString()} reviews)</Text>
          </View>

          {/* Price block */}
          <View style={styles.priceCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.priceLabel}>Club Price</Text>
              <Text style={styles.priceBig}>₹{product.club_price.toLocaleString()}</Text>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                <Text style={styles.priceMarket}>₹{product.market_price.toLocaleString()}</Text>
                <View style={styles.savePill}>
                  <Text style={styles.saveTxt}>You save ₹{savings.toLocaleString()} ({savingsPct}%)</Text>
                </View>
              </View>
            </View>
          </View>

          {/* Club Progress */}
          {club && (
            <View style={styles.clubBlock}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                <Text style={styles.blockTitle}>Buying Club Progress</Text>
                <View style={styles.timerPill}>
                  <Ionicons name="time" size={12} color={theme.color.error} />
                  <Text style={styles.timerText}>{hours}h left</Text>
                </View>
              </View>
              <View style={styles.progressBig}>
                <View style={[styles.progressBigFill, { width: `${pct}%` }]} />
              </View>
              <View style={{ flexDirection: "row", justifyContent: "space-between", marginTop: 10 }}>
                <Text style={styles.progressText}><Text style={{ fontWeight: "800", color: theme.color.brand }}>{club.buyers_joined}</Text> of {club.required_buyers} buyers joined</Text>
                <Text style={styles.progressRemain}>Need {club.required_buyers - club.buyers_joined} more</Text>
              </View>
              {/* Avatars */}
              <View style={{ flexDirection: "row", marginTop: 12 }}>
                {club.members.slice(0, 6).map((m, i) => (
                  <Image
                    key={m.user_id}
                    source={{ uri: m.avatar }}
                    style={[styles.memberAv, { marginLeft: i === 0 ? 0 : -10, zIndex: 10 - i }]}
                  />
                ))}
                {club.members.length > 6 && (
                  <View style={[styles.memberAv, styles.memberMore]}>
                    <Text style={styles.memberMoreText}>+{club.members.length - 6}</Text>
                  </View>
                )}
              </View>
            </View>
          )}

          {/* AI Summary */}
          {aiSummary && (
            <View style={styles.aiCard}>
              <View style={styles.aiHeader}>
                <View style={styles.aiIcon}><Ionicons name="sparkles" size={14} color="#fff" /></View>
                <Text style={styles.aiTitle}>AI Review Summary</Text>
                <View style={styles.sentBadge}><Text style={styles.sentText}>{aiSummary.sentiment}% Positive</Text></View>
              </View>
              <View style={styles.prosConsRow}>
                <View style={styles.prosCol}>
                  <Text style={styles.prosHead}>Pros</Text>
                  {aiSummary.pros?.map((p: string, i: number) => (
                    <View key={i} style={styles.pcRow}>
                      <Ionicons name="checkmark-circle" size={14} color={theme.color.success} />
                      <Text style={styles.pcText}>{p}</Text>
                    </View>
                  ))}
                </View>
                <View style={styles.consCol}>
                  <Text style={styles.consHead}>Cons</Text>
                  {aiSummary.cons?.map((p: string, i: number) => (
                    <View key={i} style={styles.pcRow}>
                      <Ionicons name="close-circle" size={14} color={theme.color.error} />
                      <Text style={styles.pcText}>{p}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* AI Price Prediction */}
          {aiPricePred && (
            <View style={styles.predCard}>
              <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                <Ionicons name="trending-down" size={16} color={theme.color.brand} />
                <Text style={styles.predTitle}>AI Price Forecast</Text>
              </View>
              <Text style={styles.predText}>{aiPricePred.prediction}</Text>
            </View>
          )}

          {/* Specs */}
          <Text style={styles.sectionTitle}>Specifications</Text>
          <View style={styles.specGrid}>
            {product.specs.map((s, i) => (
              <View key={i} style={styles.specRow}>
                <Ionicons name="checkmark" size={14} color={theme.color.brand} />
                <Text style={styles.specText}>{s}</Text>
              </View>
            ))}
          </View>

          {/* Retailers */}
          <Text style={styles.sectionTitle}>Nearby Retailers</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingRight: 16 }}>
            {retailers.slice(0, 5).map((r) => (
              <View key={r.id} style={styles.retCard}>
                <Image source={{ uri: r.image }} style={styles.retImg} />
                <Text style={styles.retName} numberOfLines={1}>{r.name}</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 2 }}>
                  <Ionicons name="star" size={11} color={theme.color.warning} />
                  <Text style={styles.retMeta}>{r.rating} · {r.distance_km}km</Text>
                </View>
              </View>
            ))}
          </ScrollView>

          <Text style={styles.sectionTitle}>Description</Text>
          <Text style={styles.desc}>{product.description}</Text>
        </View>
      </ScrollView>

      {/* Sticky CTA */}
      <SafeAreaView edges={["bottom"]} style={styles.stickyWrap}>
        <View style={styles.sticky}>
          <View style={{ flex: 1 }}>
            <Text style={styles.stickyLabel}>Club Price</Text>
            <Text style={styles.stickyPrice}>₹{product.club_price.toLocaleString()}</Text>
          </View>
          <Pressable
            style={[styles.joinBtn, joining && { opacity: 0.6 }]}
            onPress={joinClub}
            disabled={joining || !club}
            testID="product-join-club"
          >
            <Ionicons name="people" size={18} color="#fff" />
            <Text style={styles.joinText}>{joining ? "Joining..." : "Join Club"}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  heroWrap: { width, height: 360, backgroundColor: theme.color.surfaceTertiary },
  heroImg: { width: "100%", height: "100%" },
  heroGradient: { position: "absolute", top: 0, left: 0, right: 0, height: 140 },
  heroSafe: { position: "absolute", top: 0, left: 0, right: 0 },
  heroBar: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    padding: theme.spacing.lg,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center", justifyContent: "center",
    ...theme.shadow.soft,
  },
  scoreBadge: {
    position: "absolute", right: 16, bottom: 16,
    flexDirection: "row", alignItems: "center", gap: 10,
    backgroundColor: "rgba(4,120,87,0.95)",
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 16,
    ...theme.shadow.card,
  },
  scoreCircle: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "#fff",
    alignItems: "center", justifyContent: "center",
  },
  scoreNum: { fontSize: 18, fontWeight: "800", color: theme.color.brand },
  scoreLabelTop: { fontSize: 9, color: "#D1FAE5", fontWeight: "800", letterSpacing: 0.5 },
  scoreLabel: { fontSize: 13, color: "#fff", fontWeight: "700" },
  body: { padding: theme.spacing.xl },
  brand: { fontSize: 11, color: theme.color.muted, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.6 },
  name: { fontSize: 24, fontWeight: "800", color: theme.color.onSurface, marginTop: 4, letterSpacing: -0.4 },
  ratingRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 6 },
  rating: { fontSize: 13, fontWeight: "700", color: theme.color.onSurface },
  reviews: { fontSize: 12, color: theme.color.muted },
  priceCard: {
    marginTop: theme.spacing.lg, padding: 16,
    backgroundColor: theme.color.brandTertiary, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: "#A7F3D0",
  },
  priceLabel: { fontSize: 11, color: theme.color.brand, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  priceBig: { fontSize: 32, fontWeight: "800", color: theme.color.brand, marginTop: 4, letterSpacing: -0.6 },
  priceMarket: { fontSize: 13, color: theme.color.muted, textDecorationLine: "line-through", marginTop: 2 },
  savePill: { backgroundColor: theme.color.brand, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  saveTxt: { color: "#fff", fontSize: 11, fontWeight: "800" },
  clubBlock: {
    marginTop: theme.spacing.lg, padding: 16,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.color.border,
  },
  blockTitle: { fontSize: 15, fontWeight: "800", color: theme.color.onSurface },
  timerPill: {
    flexDirection: "row", alignItems: "center", gap: 4,
    backgroundColor: "#FEE2E2", paddingHorizontal: 8, paddingVertical: 4, borderRadius: theme.radius.pill,
  },
  timerText: { fontSize: 11, fontWeight: "800", color: theme.color.error },
  progressBig: { height: 10, backgroundColor: theme.color.surfaceTertiary, borderRadius: 5, overflow: "hidden" },
  progressBigFill: { height: "100%", backgroundColor: theme.color.brand },
  progressText: { fontSize: 12, color: theme.color.onSurfaceSecondary },
  progressRemain: { fontSize: 12, color: theme.color.error, fontWeight: "700" },
  memberAv: { width: 36, height: 36, borderRadius: 18, borderWidth: 2, borderColor: "#fff", backgroundColor: theme.color.surfaceTertiary },
  memberMore: {
    backgroundColor: theme.color.brand, alignItems: "center", justifyContent: "center", marginLeft: -10,
  },
  memberMoreText: { color: "#fff", fontSize: 11, fontWeight: "800" },
  aiCard: {
    marginTop: theme.spacing.lg, padding: 16, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
  },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 12 },
  aiIcon: {
    width: 24, height: 24, borderRadius: 8,
    backgroundColor: theme.color.brand,
    alignItems: "center", justifyContent: "center",
  },
  aiTitle: { fontSize: 14, fontWeight: "800", color: theme.color.onSurface, flex: 1 },
  sentBadge: { backgroundColor: theme.color.brandTertiary, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  sentText: { fontSize: 10, fontWeight: "800", color: theme.color.brand },
  prosConsRow: { flexDirection: "row", gap: 12 },
  prosCol: { flex: 1 },
  consCol: { flex: 1 },
  prosHead: { fontSize: 11, fontWeight: "800", color: theme.color.success, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6 },
  consHead: { fontSize: 11, fontWeight: "800", color: theme.color.error, textTransform: "uppercase", letterSpacing: 0.4, marginBottom: 6 },
  pcRow: { flexDirection: "row", gap: 6, alignItems: "center", marginBottom: 4 },
  pcText: { fontSize: 12, color: theme.color.onSurfaceSecondary, flex: 1 },
  predCard: {
    marginTop: theme.spacing.lg, padding: 14, borderRadius: theme.radius.md,
    backgroundColor: theme.color.brandTertiary, borderWidth: 1, borderColor: "#A7F3D0",
  },
  predTitle: { fontSize: 13, fontWeight: "800", color: theme.color.brand },
  predText: { fontSize: 13, color: theme.color.onBrandTertiary, marginTop: 6, lineHeight: 18 },
  sectionTitle: {
    fontSize: 14, fontWeight: "800", color: theme.color.onSurface,
    marginTop: theme.spacing.xl, marginBottom: theme.spacing.md,
    textTransform: "uppercase", letterSpacing: 0.5,
  },
  specGrid: { gap: 8 },
  specRow: { flexDirection: "row", gap: 8, alignItems: "center" },
  specText: { fontSize: 13, color: theme.color.onSurfaceSecondary, flex: 1 },
  retCard: {
    width: 140, backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md, padding: 8,
    borderWidth: 1, borderColor: theme.color.border,
  },
  retImg: { width: "100%", height: 80, borderRadius: 8, backgroundColor: theme.color.surfaceTertiary },
  retName: { fontSize: 12, fontWeight: "700", color: theme.color.onSurface, marginTop: 6 },
  retMeta: { fontSize: 10, color: theme.color.muted, fontWeight: "600" },
  desc: { fontSize: 13, color: theme.color.onSurfaceSecondary, lineHeight: 20 },
  stickyWrap: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    backgroundColor: theme.color.surfaceSecondary,
    borderTopWidth: 1, borderTopColor: theme.color.border,
  },
  sticky: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.md,
  },
  stickyLabel: { fontSize: 11, color: theme.color.muted, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5 },
  stickyPrice: { fontSize: 22, fontWeight: "800", color: theme.color.brand },
  joinBtn: {
    flexDirection: "row", gap: 8, alignItems: "center",
    backgroundColor: theme.color.brand,
    paddingHorizontal: 24, paddingVertical: 14, borderRadius: 16,
    ...theme.shadow.card,
  },
  joinText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
