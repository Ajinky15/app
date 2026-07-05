import { useCallback, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, ScrollView, Image, Share, ActivityIndicator,
} from "react-native";
import { useFocusEffect, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { store } from "@/src/store";

export default function Referral() {
  const router = useRouter();
  const [data, setData] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const user = await store.getUser();
    if (!user) { router.replace("/login"); return; }
    const d = await api.getReferrals(user.id).catch(() => null);
    setData(d);
    setLoading(false);
  }, [router]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const copyCode = async () => {
    if (!data?.referral_code) return;
    await Clipboard.setStringAsync(data.referral_code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const shareCode = async () => {
    if (!data?.referral_code) return;
    await Share.share({
      message: `Join me on BuyHive! Use my code ${data.referral_code} to get ₹${data.bonus_per_referral} credits when you sign up. Buy together, save together, shop locally.`,
    });
  };

  if (loading) {
    return <SafeAreaView style={styles.root}><View style={styles.center}><ActivityIndicator color={theme.color.brand} /></View></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="referral-back">
          <Ionicons name="chevron-back" size={22} color={theme.color.onSurface} />
        </Pressable>
        <Text style={styles.hTitle}>Referral Program</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Hero */}
        <LinearGradient colors={["#047857", "#059669", "#10B981"]} style={styles.hero}>
          <View style={styles.giftBubble}>
            <Ionicons name="gift" size={30} color="#fff" />
          </View>
          <Text style={styles.heroTitle}>Invite & Earn</Text>
          <Text style={styles.heroSub}>Get ₹{data?.bonus_per_referral || 100} for each friend who joins BuyHive</Text>

          <View style={styles.creditsBadge}>
            <Text style={styles.creditsValue}>₹{(data?.credits || 0).toLocaleString()}</Text>
            <Text style={styles.creditsLabel}>Total earned</Text>
          </View>
        </LinearGradient>

        {/* Code card */}
        <View style={styles.codeCard}>
          <Text style={styles.codeLabel}>Your referral code</Text>
          <View style={styles.codeRow}>
            <Text style={styles.codeValue} selectable testID="referral-code">{data?.referral_code || "------"}</Text>
            <Pressable style={styles.copyBtn} onPress={copyCode} testID="referral-copy">
              <Ionicons name={copied ? "checkmark" : "copy-outline"} size={16} color={theme.color.brand} />
              <Text style={styles.copyText}>{copied ? "Copied" : "Copy"}</Text>
            </Pressable>
          </View>
          <Pressable style={styles.shareBtn} onPress={shareCode} testID="referral-share">
            <Ionicons name="share-social" size={18} color="#fff" />
            <Text style={styles.shareText}>Share your code</Text>
          </Pressable>
        </View>

        {/* How it works */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>How it works</Text>
          <Step n={1} icon="share-outline" title="Share your code" text="Send it to friends via WhatsApp, message, or any app." />
          <Step n={2} icon="person-add-outline" title="They sign up" text="Your friend enters your code on the login screen." />
          <Step n={3} icon="cash-outline" title="Both earn ₹100" text={`You both get ₹${data?.bonus_per_referral || 100} in BuyHive credits.`} />
        </View>

        {/* Referral list */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Your referrals ({data?.total_referrals || 0})</Text>
          {data?.referrals?.length ? (
            <View style={{ gap: 8 }}>
              {data.referrals.map((r: any) => (
                <View key={r.id} style={styles.refRow}>
                  <Image source={{ uri: r.avatar }} style={styles.refAvatar} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.refName}>{r.name}</Text>
                    <Text style={styles.refDate}>Joined {new Date(r.created_at).toLocaleDateString()}</Text>
                  </View>
                  <View style={styles.earnPill}>
                    <Text style={styles.earnText}>+₹{data?.bonus_per_referral || 100}</Text>
                  </View>
                </View>
              ))}
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons name="people-outline" size={36} color={theme.color.border} />
              <Text style={styles.emptyTitle}>No referrals yet</Text>
              <Text style={styles.emptySub}>Share your code to start earning credits.</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Step({ n, icon, title, text }: any) {
  return (
    <View style={styles.step}>
      <View style={styles.stepIcon}>
        <Ionicons name={icon} size={18} color={theme.color.brand} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.stepTitle}>{n}. {title}</Text>
        <Text style={styles.stepText}>{text}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: theme.color.surfaceSecondary,
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.color.border,
  },
  hTitle: { fontSize: 16, fontWeight: "800", color: theme.color.onSurface },
  hero: {
    marginHorizontal: theme.spacing.xl,
    padding: theme.spacing.xl, borderRadius: theme.radius.lg,
    alignItems: "center",
  },
  giftBubble: {
    width: 72, height: 72, borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  heroTitle: { fontSize: 24, fontWeight: "800", color: "#fff", marginTop: 12, letterSpacing: -0.4 },
  heroSub: { fontSize: 13, color: "#D1FAE5", marginTop: 6, textAlign: "center" },
  creditsBadge: {
    marginTop: theme.spacing.lg,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 20, paddingVertical: 10, borderRadius: theme.radius.md,
    alignItems: "center",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  creditsValue: { fontSize: 24, fontWeight: "800", color: "#fff" },
  creditsLabel: { fontSize: 11, color: "#D1FAE5", fontWeight: "600", marginTop: 2 },
  codeCard: {
    marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg,
    padding: 16, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
    ...theme.shadow.soft,
  },
  codeLabel: { fontSize: 11, fontWeight: "700", color: theme.color.muted, textTransform: "uppercase", letterSpacing: 0.5 },
  codeRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 6 },
  codeValue: { flex: 1, fontSize: 28, fontWeight: "800", color: theme.color.brand, letterSpacing: 3 },
  copyBtn: {
    flexDirection: "row", gap: 4, alignItems: "center",
    backgroundColor: theme.color.brandTertiary,
    paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radius.pill,
  },
  copyText: { fontSize: 12, fontWeight: "700", color: theme.color.brand },
  shareBtn: {
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center",
    marginTop: theme.spacing.md,
    paddingVertical: 12, borderRadius: theme.radius.pill,
    backgroundColor: theme.color.brand,
  },
  shareText: { color: "#fff", fontSize: 14, fontWeight: "800" },
  section: { padding: theme.spacing.xl },
  sectionTitle: { fontSize: 15, fontWeight: "800", color: theme.color.onSurface, marginBottom: 12 },
  step: { flexDirection: "row", gap: 12, alignItems: "flex-start", marginBottom: 12 },
  stepIcon: {
    width: 36, height: 36, borderRadius: 12,
    backgroundColor: theme.color.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  stepTitle: { fontSize: 13, fontWeight: "800", color: theme.color.onSurface },
  stepText: { fontSize: 12, color: theme.color.muted, marginTop: 2, lineHeight: 17 },
  refRow: {
    flexDirection: "row", gap: 10, alignItems: "center",
    padding: 10, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
  },
  refAvatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: theme.color.surfaceTertiary },
  refName: { fontSize: 13, fontWeight: "700", color: theme.color.onSurface },
  refDate: { fontSize: 11, color: theme.color.muted, marginTop: 2 },
  earnPill: {
    paddingHorizontal: 10, paddingVertical: 4, borderRadius: theme.radius.pill,
    backgroundColor: theme.color.brandTertiary,
  },
  earnText: { fontSize: 12, fontWeight: "800", color: theme.color.brand },
  emptyBox: {
    alignItems: "center", padding: theme.spacing.xxl,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.color.border,
  },
  emptyTitle: { fontSize: 14, fontWeight: "800", color: theme.color.onSurface, marginTop: 10 },
  emptySub: { fontSize: 12, color: theme.color.muted, marginTop: 4, textAlign: "center" },
});
