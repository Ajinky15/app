import { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, ScrollView, TextInput,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { theme } from "@/src/theme";
import { store } from "@/src/store";
import { api } from "@/src/api";

const RADIUS_OPTIONS = [1, 3, 5, 10, 20, 999];
const CITY_LABEL = "Entire City";

const PRESET_LOCATIONS = [
  { label: "Bengaluru, IN", lat: 12.9716, lng: 77.5946 },
  { label: "Mumbai, IN", lat: 19.076, lng: 72.8777 },
  { label: "Delhi, IN", lat: 28.6139, lng: 77.209 },
  { label: "Hyderabad, IN", lat: 17.385, lng: 78.4867 },
  { label: "Pune, IN", lat: 18.5204, lng: 73.8567 },
];

export default function LocationSetup() {
  const router = useRouter();
  const [address, setAddress] = useState(PRESET_LOCATIONS[0].label);
  const [coords, setCoords] = useState({ lat: PRESET_LOCATIONS[0].lat, lng: PRESET_LOCATIONS[0].lng });
  const [radius, setRadius] = useState(5);
  const [manual, setManual] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<"idle" | "loading" | "denied" | "success">("idle");

  const useMyLocation = async () => {
    setGpsStatus("loading");
    try {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        setGpsStatus("denied");
        if (!canAskAgain) {
          try { await Location.enableNetworkProviderAsync(); } catch {}
        }
        return;
      }
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const geo = await Location.reverseGeocodeAsync({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }).catch(() => []);
      const label = geo[0]
        ? [geo[0].city || geo[0].subregion, geo[0].region || geo[0].country].filter(Boolean).join(", ")
        : `${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`;
      setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      setAddress(label || "Current location");
      setGpsStatus("success");
    } catch {
      setGpsStatus("denied");
    }
  };

  const estimatedBuyers = Math.floor(radius === 999 ? 4200 : 18 + radius * 26 + Math.random() * 30);

  const finish = async () => {
    const user = await store.getUser();
    await store.setLocation({ ...coords, address, radius_km: radius });
    if (user) {
      try { await api.setLocation(user.id, coords.lat, coords.lng, address, radius); } catch {}
    }
    router.replace("/(tabs)/home");
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <View style={styles.header}>
          <Text style={styles.title}>Set your location</Text>
          <Text style={styles.subtitle}>Discover nearby buyers, clubs & retailers.</Text>
        </View>

        {/* Location card */}
        <View style={styles.card}>
          <View style={styles.row}>
            <Ionicons name="location" size={20} color={theme.color.brand} />
            <Text style={styles.rowLabel}>Current location</Text>
          </View>
          {manual ? (
            <TextInput
              style={styles.input}
              value={address}
              onChangeText={setAddress}
              placeholder="Type your address"
              placeholderTextColor={theme.color.muted}
              testID="location-manual-input"
            />
          ) : (
            <Text style={styles.address} testID="location-address">{address}</Text>
          )}
          <Pressable onPress={() => setManual((v) => !v)} testID="location-toggle-manual">
            <Text style={styles.link}>{manual ? "Use preset locations" : "Enter address manually"}</Text>
          </Pressable>

          {!manual && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.presetsRow}>
              {PRESET_LOCATIONS.map((p) => {
                const active = p.label === address;
                return (
                  <Pressable
                    key={p.label}
                    style={[styles.presetChip, active && styles.presetChipActive]}
                    onPress={() => { setAddress(p.label); setCoords({ lat: p.lat, lng: p.lng }); }}
                    testID={`location-preset-${p.label}`}
                  >
                    <Text style={[styles.presetText, active && styles.presetTextActive]}>{p.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Radius visualization */}
        <View style={styles.mapCard}>
          <LinearGradient
            colors={["#ECFDF5", "#F0FDF4", "#F9FAFB"]}
            style={StyleSheet.absoluteFill}
          />
          {[3, 2, 1].map((mult) => (
            <View
              key={mult}
              style={[
                styles.radiusRing,
                {
                  width: 60 + mult * 60,
                  height: 60 + mult * 60,
                  opacity: 0.15 + (3 - mult) * 0.1,
                },
              ]}
            />
          ))}
          <View style={styles.pin}>
            <Ionicons name="location" size={26} color="#fff" />
          </View>
          <View style={styles.mapBadge}>
            <Text style={styles.mapBadgeTitle}>{estimatedBuyers}</Text>
            <Text style={styles.mapBadgeLabel}>nearby buyers</Text>
          </View>
        </View>

        {/* Radius chips */}
        <View style={{ paddingHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg }}>
          <Text style={styles.sectionTitle}>Buying radius</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
            {RADIUS_OPTIONS.map((r) => {
              const active = radius === r;
              const label = r === 999 ? CITY_LABEL : `${r} km`;
              return (
                <Pressable
                  key={r}
                  style={[styles.chip, active && styles.chipActive]}
                  onPress={() => setRadius(r)}
                  testID={`radius-${r}`}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Pressable style={styles.cta} onPress={finish} testID="location-continue">
          <Text style={styles.ctaText}>Continue</Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: { paddingHorizontal: theme.spacing.xl, paddingTop: theme.spacing.md, marginBottom: theme.spacing.lg },
  title: { fontSize: 28, fontWeight: "800", color: theme.color.onSurface, letterSpacing: -0.5 },
  subtitle: { fontSize: 15, color: theme.color.muted, marginTop: 6 },
  card: {
    marginHorizontal: theme.spacing.xl, backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.lg, padding: theme.spacing.lg,
    borderWidth: 1, borderColor: theme.color.border,
    ...theme.shadow.soft,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  rowLabel: { fontSize: 13, color: theme.color.muted, fontWeight: "600", textTransform: "uppercase", letterSpacing: 0.4 },
  address: { fontSize: 17, fontWeight: "700", color: theme.color.onSurface },
  link: { marginTop: 8, color: theme.color.brand, fontWeight: "600", fontSize: 13 },
  gpsBtn: {
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center",
    marginTop: theme.spacing.md, paddingVertical: 10,
    borderRadius: theme.radius.pill, backgroundColor: theme.color.brand,
  },
  gpsBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },
  gpsHint: { fontSize: 11, color: theme.color.error, marginTop: 6, textAlign: "center" },
  input: {
    backgroundColor: theme.color.surfaceTertiary, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 12, fontSize: 16,
    color: theme.color.onSurface, marginTop: 4,
  },
  presetsRow: { gap: 8, paddingVertical: 12, paddingRight: 8 },
  presetChip: {
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: theme.radius.pill,
    borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.surfaceTertiary,
    flexShrink: 0,
  },
  presetChipActive: { backgroundColor: theme.color.brandTertiary, borderColor: theme.color.brand },
  presetText: { fontSize: 13, color: theme.color.muted, fontWeight: "600" },
  presetTextActive: { color: theme.color.onBrandTertiary },
  mapCard: {
    marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg,
    height: 260, borderRadius: theme.radius.lg,
    overflow: "hidden", alignItems: "center", justifyContent: "center",
    borderWidth: 1, borderColor: theme.color.border,
  },
  radiusRing: {
    position: "absolute", borderRadius: 999,
    backgroundColor: theme.color.brand, opacity: 0.15,
  },
  pin: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: theme.color.brand,
    alignItems: "center", justifyContent: "center",
    ...theme.shadow.card,
  },
  mapBadge: {
    position: "absolute", top: 16, right: 16,
    backgroundColor: "rgba(255,255,255,0.9)",
    paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12,
    ...theme.shadow.soft,
  },
  mapBadgeTitle: { fontSize: 20, fontWeight: "800", color: theme.color.brand },
  mapBadgeLabel: { fontSize: 11, color: theme.color.muted, fontWeight: "600" },
  sectionTitle: { fontSize: 13, color: theme.color.muted, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 },
  chipRow: { gap: 8, paddingRight: 8 },
  chip: {
    paddingHorizontal: 16, paddingVertical: 10, borderRadius: theme.radius.pill,
    borderWidth: 1, borderColor: theme.color.border, backgroundColor: theme.color.surfaceSecondary,
    flexShrink: 0,
  },
  chipActive: { backgroundColor: theme.color.brand, borderColor: theme.color.brand },
  chipText: { color: theme.color.onSurface, fontWeight: "600" },
  chipTextActive: { color: "#fff" },
  footer: {
    position: "absolute", left: 0, right: 0, bottom: 0,
    padding: theme.spacing.xl, backgroundColor: theme.color.surface,
    borderTopWidth: 1, borderTopColor: theme.color.border,
  },
  cta: {
    flexDirection: "row", gap: 8, backgroundColor: theme.color.brand,
    borderRadius: 16, paddingVertical: 16, alignItems: "center", justifyContent: "center",
  },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
