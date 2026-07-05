import { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, ScrollView, TextInput,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { store } from "@/src/store";

const CATEGORIES = [
  { id: "electronics", label: "Electronics" },
  { id: "mobiles", label: "Mobiles" },
  { id: "fashion", label: "Fashion" },
  { id: "home", label: "Home" },
  { id: "gadgets", label: "Gadgets" },
  { id: "furniture", label: "Furniture" },
  { id: "beauty", label: "Beauty" },
  { id: "grocery", label: "Grocery" },
  { id: "sports", label: "Sports" },
];

export default function RetailerOnboard() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [category, setCategory] = useState("electronics");
  const [address, setAddress] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!name.trim() || !address.trim()) { setError("Store name and address are required"); return; }
    setLoading(true); setError(null);
    try {
      const user = await store.getUser();
      if (!user) { router.replace("/login"); return; }
      const r = await api.registerRetailer({
        user_id: user.id, name, category, address,
      });
      await store.setUser({ ...user, role: "retailer", retailer_id: r.id });
      router.replace("/retailer/dashboard");
    } catch (e: any) {
      setError(e.message || "Registration failed");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <LinearGradient colors={["#047857", "#059669"]} style={styles.hero}>
            <View style={styles.iconCircle}>
              <Ionicons name="storefront" size={30} color="#fff" />
            </View>
            <Text style={styles.title}>Setup your store</Text>
            <Text style={styles.subtitle}>Reach nearby buying clubs and grow your local business.</Text>
          </LinearGradient>

          <View style={styles.form}>
            <FormField label="Store name">
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="e.g. MetroMart Electronics"
                placeholderTextColor={theme.color.muted}
                testID="retailer-name"
              />
            </FormField>

            <FormField label="Category">
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {CATEGORIES.map((c) => {
                  const active = category === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setCategory(c.id)}
                      testID={`retailer-cat-${c.id}`}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </FormField>

            <FormField label="Store address">
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                value={address}
                onChangeText={setAddress}
                placeholder="Full address including city"
                placeholderTextColor={theme.color.muted}
                multiline
                testID="retailer-address"
              />
            </FormField>

            {error && <Text style={styles.error}>{error}</Text>}

            <View style={styles.perksCard}>
              <Text style={styles.perksTitle}>What you get</Text>
              <Perk icon="analytics" text="Live demand analytics for your area" />
              <Perk icon="people" text="Bulk orders from buying clubs" />
              <Perk icon="megaphone" text="Featured placement on Community Map" />
            </View>

            <Pressable
              style={[styles.cta, loading && { opacity: 0.6 }]}
              onPress={submit}
              disabled={loading}
              testID="retailer-onboard-submit"
            >
              <Text style={styles.ctaText}>{loading ? "Setting up..." : "Create store"}</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function FormField({ label, children }: any) {
  return (
    <View style={{ marginTop: theme.spacing.lg }}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function Perk({ icon, text }: any) {
  return (
    <View style={styles.perkRow}>
      <View style={styles.perkIcon}>
        <Ionicons name={icon} size={14} color={theme.color.brand} />
      </View>
      <Text style={styles.perkText}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  hero: {
    padding: theme.spacing.xxl, alignItems: "center",
    borderBottomLeftRadius: 24, borderBottomRightRadius: 24,
  },
  iconCircle: {
    width: 68, height: 68, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.3)",
  },
  title: { fontSize: 24, fontWeight: "800", color: "#fff", marginTop: 12, letterSpacing: -0.4 },
  subtitle: { fontSize: 13, color: "#D1FAE5", marginTop: 6, textAlign: "center", paddingHorizontal: 20 },
  form: { padding: theme.spacing.xl },
  label: { fontSize: 12, color: theme.color.muted, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  input: {
    backgroundColor: theme.color.surfaceSecondary, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: theme.color.onSurface, borderWidth: 1, borderColor: theme.color.border,
  },
  chipRow: { gap: 8, paddingRight: 12 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.pill,
    borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.surfaceSecondary,
    flexShrink: 0,
  },
  chipActive: { backgroundColor: theme.color.brand, borderColor: theme.color.brand },
  chipText: { color: theme.color.onSurface, fontWeight: "600", fontSize: 13 },
  chipTextActive: { color: "#fff" },
  perksCard: {
    marginTop: theme.spacing.xl, padding: 14, borderRadius: theme.radius.md,
    backgroundColor: theme.color.brandTertiary,
  },
  perksTitle: { fontSize: 13, fontWeight: "800", color: theme.color.brand, marginBottom: 10, textTransform: "uppercase", letterSpacing: 0.5 },
  perkRow: { flexDirection: "row", gap: 8, alignItems: "center", marginTop: 8 },
  perkIcon: {
    width: 26, height: 26, borderRadius: 8,
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
  },
  perkText: { fontSize: 13, color: theme.color.onBrandTertiary, flex: 1 },
  cta: {
    marginTop: theme.spacing.xl, backgroundColor: theme.color.brand,
    borderRadius: 16, paddingVertical: 16, alignItems: "center",
  },
  ctaText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  error: { color: theme.color.error, marginTop: theme.spacing.md, fontSize: 14 },
});
