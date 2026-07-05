import { useEffect, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, ScrollView, TextInput, Image,
  KeyboardAvoidingView, Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { store } from "@/src/store";

const IMAGE_PRESETS = [
  "https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=800",
  "https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=800",
  "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?w=800",
  "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
  "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800",
  "https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=800",
];

const CATEGORIES = [
  { id: "electronics", label: "Electronics" },
  { id: "mobiles", label: "Mobiles" },
  { id: "fashion", label: "Fashion" },
  { id: "home", label: "Home" },
  { id: "gadgets", label: "Gadgets" },
  { id: "furniture", label: "Furniture" },
  { id: "beauty", label: "Beauty" },
  { id: "sports", label: "Sports" },
];

export default function AddProduct() {
  const router = useRouter();
  const [retailerId, setRetailerId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [brand, setBrand] = useState("");
  const [category, setCategory] = useState("electronics");
  const [market, setMarket] = useState("");
  const [club, setClub] = useState("");
  const [image, setImage] = useState(IMAGE_PRESETS[0]);
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const u = await store.getUser();
      if (!u) return;
      const r = await api.myRetailer(u.id).catch(() => null);
      if (r?.id) setRetailerId(r.id);
    })();
  }, []);

  const submit = async () => {
    if (!name.trim() || !brand.trim() || !market || !club) {
      setError("Fill all required fields"); return;
    }
    const mp = parseFloat(market); const cp = parseFloat(club);
    if (isNaN(mp) || isNaN(cp) || cp >= mp) { setError("Club price must be less than market price"); return; }
    if (!retailerId) { setError("Retailer not found"); return; }
    setLoading(true); setError(null);
    try {
      await api.addRetailerProduct(retailerId, {
        name, brand, category, market_price: mp, club_price: cp, image, description, specs: [],
      });
      router.back();
    } catch (e: any) {
      setError(e.message || "Failed to add product");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={{ flex: 1 }}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn}>
            <Ionicons name="chevron-back" size={22} color={theme.color.onSurface} />
          </Pressable>
          <Text style={styles.hTitle}>Add product</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ padding: theme.spacing.xl, paddingBottom: 100 }} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}>Product image</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {IMAGE_PRESETS.map((u) => (
              <Pressable key={u} onPress={() => setImage(u)} style={[styles.imgChip, image === u && styles.imgChipActive]}>
                <Image source={{ uri: u }} style={styles.imgPrev} />
              </Pressable>
            ))}
          </ScrollView>

          <Text style={[styles.label, { marginTop: 16 }]}>Product name</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Apex Pro Smartwatch" placeholderTextColor={theme.color.muted} testID="add-product-name" />

          <Text style={[styles.label, { marginTop: 16 }]}>Brand</Text>
          <TextInput style={styles.input} value={brand} onChangeText={setBrand} placeholder="e.g. Apex" placeholderTextColor={theme.color.muted} testID="add-product-brand" />

          <Text style={[styles.label, { marginTop: 16 }]}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {CATEGORIES.map((c) => {
              const active = category === c.id;
              return (
                <Pressable key={c.id} style={[styles.chip, active && styles.chipActive]} onPress={() => setCategory(c.id)}>
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{c.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={{ flexDirection: "row", gap: 12, marginTop: 16 }}>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Market price (₹)</Text>
              <TextInput style={styles.input} value={market} onChangeText={setMarket} keyboardType="numeric" placeholder="24999" placeholderTextColor={theme.color.muted} testID="add-product-market" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>Club price (₹)</Text>
              <TextInput style={styles.input} value={club} onChangeText={setClub} keyboardType="numeric" placeholder="17499" placeholderTextColor={theme.color.muted} testID="add-product-club" />
            </View>
          </View>

          <Text style={[styles.label, { marginTop: 16 }]}>Description</Text>
          <TextInput
            style={[styles.input, { minHeight: 80 }]}
            value={description}
            onChangeText={setDescription}
            placeholder="Short description"
            placeholderTextColor={theme.color.muted}
            multiline
          />

          {error && <Text style={styles.error}>{error}</Text>}

          <Pressable style={[styles.cta, loading && { opacity: 0.6 }]} onPress={submit} disabled={loading} testID="add-product-submit">
            <Text style={styles.ctaText}>{loading ? "Adding..." : "Add product"}</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.color.divider,
    backgroundColor: theme.color.surfaceSecondary,
  },
  iconBtn: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: theme.color.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
  },
  hTitle: { fontSize: 16, fontWeight: "800", color: theme.color.onSurface },
  label: { fontSize: 12, fontWeight: "700", color: theme.color.muted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  input: {
    backgroundColor: theme.color.surfaceSecondary, borderRadius: 14,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 15,
    color: theme.color.onSurface, borderWidth: 1, borderColor: theme.color.border,
  },
  chipRow: { gap: 8, paddingRight: 12 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.pill,
    borderWidth: 1, borderColor: theme.color.border,
    backgroundColor: theme.color.surfaceSecondary,
    flexShrink: 0,
  },
  chipActive: { backgroundColor: theme.color.brand, borderColor: theme.color.brand },
  chipText: { color: theme.color.onSurface, fontWeight: "600", fontSize: 13 },
  chipTextActive: { color: "#fff" },
  imgChip: {
    width: 68, height: 68, borderRadius: 12,
    borderWidth: 2, borderColor: theme.color.border, overflow: "hidden",
  },
  imgChipActive: { borderColor: theme.color.brand },
  imgPrev: { width: 68, height: 68, backgroundColor: theme.color.brandTertiary },
  cta: {
    marginTop: theme.spacing.xl, backgroundColor: theme.color.brand,
    borderRadius: 16, paddingVertical: 16, alignItems: "center",
  },
  ctaText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  error: { color: theme.color.error, marginTop: theme.spacing.md, fontSize: 14 },
});
