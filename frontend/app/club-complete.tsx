import { useEffect, useState } from "react";
import { View, Text, StyleSheet, Pressable, Image } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api } from "@/src/api";

export default function ClubComplete() {
  const { clubId } = useLocalSearchParams<{ clubId: string }>();
  const router = useRouter();
  const [club, setClub] = useState<any>(null);
  const [mode, setMode] = useState<"pickup" | "delivery">("delivery");

  useEffect(() => {
    if (clubId) api.club(clubId).then(setClub).catch(() => {});
  }, [clubId]);

  if (!club) return <SafeAreaView style={styles.root} />;
  const p = club.product;
  const savings = p.market_price - p.club_price;

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <LinearGradient colors={["#047857", "#059669", "#10B981"]} style={styles.hero}>
        <View style={styles.confetti}>
          {[...Array(8)].map((_, i) => (
            <View
              key={i}
              style={[
                styles.confettiDot,
                {
                  top: 20 + (i * 30) % 200,
                  left: 20 + (i * 47) % 300,
                  backgroundColor: ["#FBBF24", "#F472B6", "#FFFFFF"][i % 3],
                },
              ]}
            />
          ))}
        </View>
        <View style={styles.checkCircle}>
          <Ionicons name="checkmark" size={44} color={theme.color.brand} />
        </View>
        <Text style={styles.congrats}>Club Unlocked!</Text>
        <Text style={styles.congratsSub}>You saved ₹{savings.toLocaleString()} with {club.buyers_joined} buyers</Text>
      </LinearGradient>

      <View style={styles.body}>
        <View style={styles.productRow}>
          <Image source={{ uri: p.image }} style={styles.pImg} />
          <View style={{ flex: 1 }}>
            <Text style={styles.pBrand}>{p.brand}</Text>
            <Text style={styles.pName} numberOfLines={2}>{p.name}</Text>
          </View>
        </View>

        <View style={styles.discountCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.dcLabel}>Final Discount</Text>
            <Text style={styles.dcValue}>-{club.target_discount}%</Text>
          </View>
          <View style={styles.dcDivider} />
          <View style={{ flex: 1, alignItems: "flex-end" }}>
            <Text style={styles.dcLabel}>Your Price</Text>
            <Text style={styles.dcValue}>₹{p.club_price.toLocaleString()}</Text>
          </View>
        </View>

        <View style={styles.acceptCard}>
          <Ionicons name="storefront" size={16} color={theme.color.brand} />
          <Text style={styles.acceptText}>Retailer accepted the club offer. Confirm your delivery below.</Text>
        </View>

        <Text style={styles.sectionTitle}>Fulfillment</Text>
        <View style={styles.modeRow}>
          <Pressable
            style={[styles.modeCard, mode === "delivery" && styles.modeCardActive]}
            onPress={() => setMode("delivery")}
            testID="complete-mode-delivery"
          >
            <Ionicons name="cube" size={22} color={mode === "delivery" ? theme.color.brand : theme.color.muted} />
            <Text style={[styles.modeLabel, mode === "delivery" && { color: theme.color.brand }]}>Home Delivery</Text>
            <Text style={styles.modeSub}>2-3 business days</Text>
          </Pressable>
          <Pressable
            style={[styles.modeCard, mode === "pickup" && styles.modeCardActive]}
            onPress={() => setMode("pickup")}
            testID="complete-mode-pickup"
          >
            <Ionicons name="location" size={22} color={mode === "pickup" ? theme.color.brand : theme.color.muted} />
            <Text style={[styles.modeLabel, mode === "pickup" && { color: theme.color.brand }]}>Store Pickup</Text>
            <Text style={styles.modeSub}>Ready in 24h</Text>
          </Pressable>
        </View>

        <View style={styles.deadlineCard}>
          <Ionicons name="alarm" size={16} color={theme.color.warning} />
          <Text style={styles.deadlineText}>Payment deadline: 24 hours from now</Text>
        </View>
      </View>

      <View style={styles.footer}>
        <Pressable style={styles.cta} onPress={() => router.replace("/(tabs)/home")} testID="complete-checkout">
          <Text style={styles.ctaText}>Proceed to Checkout</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  hero: { alignItems: "center", justifyContent: "center", padding: theme.spacing.xxl, overflow: "hidden" },
  confetti: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  confettiDot: { position: "absolute", width: 8, height: 8, borderRadius: 4, opacity: 0.7 },
  checkCircle: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
    ...theme.shadow.card,
  },
  congrats: { fontSize: 26, fontWeight: "800", color: "#fff", marginTop: 16, letterSpacing: -0.4 },
  congratsSub: { fontSize: 14, color: "#D1FAE5", marginTop: 6 },
  body: { flex: 1, padding: theme.spacing.xl },
  productRow: {
    flexDirection: "row", gap: 12, alignItems: "center",
    padding: 12, backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md, borderWidth: 1, borderColor: theme.color.border,
  },
  pImg: { width: 60, height: 60, borderRadius: 10, backgroundColor: theme.color.surfaceTertiary },
  pBrand: { fontSize: 10, color: theme.color.muted, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  pName: { fontSize: 14, fontWeight: "700", color: theme.color.onSurface, marginTop: 2 },
  discountCard: {
    flexDirection: "row", alignItems: "center", padding: 16,
    marginTop: theme.spacing.lg, borderRadius: theme.radius.md,
    backgroundColor: theme.color.brandTertiary,
  },
  dcLabel: { fontSize: 11, color: theme.color.brand, fontWeight: "800", textTransform: "uppercase", letterSpacing: 0.5 },
  dcValue: { fontSize: 22, fontWeight: "800", color: theme.color.brand, marginTop: 2 },
  dcDivider: { width: 1, height: 40, backgroundColor: "#A7F3D0", marginHorizontal: 12 },
  acceptCard: {
    flexDirection: "row", gap: 8, alignItems: "center",
    marginTop: theme.spacing.md, padding: 10,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.color.border,
  },
  acceptText: { fontSize: 12, color: theme.color.onSurfaceSecondary, flex: 1 },
  sectionTitle: {
    fontSize: 12, fontWeight: "800", color: theme.color.muted,
    textTransform: "uppercase", letterSpacing: 0.5,
    marginTop: theme.spacing.xl, marginBottom: 8,
  },
  modeRow: { flexDirection: "row", gap: 10 },
  modeCard: {
    flex: 1, padding: 14, borderRadius: theme.radius.md,
    borderWidth: 2, borderColor: theme.color.border,
    backgroundColor: theme.color.surfaceSecondary,
  },
  modeCardActive: { borderColor: theme.color.brand, backgroundColor: theme.color.brandTertiary },
  modeLabel: { fontSize: 14, fontWeight: "800", color: theme.color.onSurface, marginTop: 6 },
  modeSub: { fontSize: 11, color: theme.color.muted, marginTop: 2 },
  deadlineCard: {
    flexDirection: "row", gap: 8, alignItems: "center",
    marginTop: theme.spacing.lg, padding: 10,
    backgroundColor: "#FEF3C7", borderRadius: theme.radius.md,
  },
  deadlineText: { fontSize: 12, color: "#92400E", fontWeight: "700", flex: 1 },
  footer: { padding: theme.spacing.xl, borderTopWidth: 1, borderTopColor: theme.color.border, backgroundColor: theme.color.surfaceSecondary },
  cta: {
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.color.brand, padding: 16, borderRadius: 16,
  },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "800" },
});
