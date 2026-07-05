import { useEffect, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, Pressable, ScrollView, Image, ActivityIndicator, Dimensions,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { store } from "@/src/store";

const { width } = Dimensions.get("window");
const MAP_H = 460;
const RADIUS_OPTS = [1, 3, 5, 10, 20];

type Entity =
  | { type: "buyer"; id: string; name: string; avatar: string; lat: number; lng: number; distance_km: number; looking_for: string }
  | { type: "retailer"; id: string; name: string; rating: number; distance_km: number; lat: number; lng: number; category: string; image: string }
  | { type: "club"; id: string; product: any; buyers_joined: number; required_buyers: number; lat?: number; lng?: number };

export default function MapScreen() {
  const router = useRouter();
  const [loc, setLoc] = useState<any>(null);
  const [radius, setRadius] = useState(5);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Entity | null>(null);

  const load = useCallback(async (rad?: number) => {
    setLoading(true);
    const l = await store.getLocation();
    setLoc(l);
    const useRadius = rad ?? l?.radius_km ?? 5;
    setRadius(useRadius);
    const res = await api.mapEntities(l?.lat || 12.9716, l?.lng || 77.5946, useRadius);
    setData(res);
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const projectMarker = (lat: number, lng: number) => {
    if (!data) return { x: width / 2, y: MAP_H / 2 };
    const cx = data.center.lat; const cy = data.center.lng;
    const scale = Math.min(width, MAP_H) * 0.42 / Math.max(radius, 1); // pixels per km; spread markers across ~84% of canvas
    const dx = (lng - cy) * 111 * Math.cos((cx * Math.PI) / 180) * scale;
    const dy = -(lat - cx) * 111 * scale;
    return { x: width / 2 + dx - 16, y: MAP_H / 2 + dy - 16 };
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <View style={styles.header}>
        <Text style={styles.title}>Community Map</Text>
        <Text style={styles.subtitle}>{loc?.address || "Bengaluru"} · {radius === 999 ? "City" : `${radius} km`}</Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: 240 }}>
        {/* Simulated map canvas */}
        <View style={styles.mapCanvas}>
          <LinearGradient
            colors={["#ECFDF5", "#D1FAE5", "#F9FAFB"]}
            style={StyleSheet.absoluteFill}
          />
          {/* Grid lines */}
          {[...Array(8)].map((_, i) => (
            <View key={`h${i}`} style={[styles.gridLine, { top: (MAP_H / 8) * i, width: width }]} />
          ))}
          {[...Array(6)].map((_, i) => (
            <View key={`v${i}`} style={[styles.gridLineV, { left: (width / 6) * i, height: MAP_H }]} />
          ))}
          {/* Radius rings */}
          {[3, 2, 1].map((m) => (
            <View
              key={m}
              style={[
                styles.mapRing,
                {
                  width: 90 + m * 90,
                  height: 90 + m * 90,
                  top: MAP_H / 2 - (90 + m * 90) / 2,
                  left: width / 2 - (90 + m * 90) / 2,
                  opacity: 0.08 + (3 - m) * 0.05,
                },
              ]}
            />
          ))}
          {/* Center pin */}
          <View style={[styles.centerPin, { top: MAP_H / 2 - 22, left: width / 2 - 22 }]}>
            <View style={styles.pulseOuter} />
            <View style={styles.centerPinInner}>
              <Ionicons name="location" size={20} color="#fff" />
            </View>
          </View>

          {/* Retailer markers */}
          {data?.retailers?.map((r: any) => {
            const pos = projectMarker(r.lat, r.lng);
            return (
              <Pressable
                key={r.id}
                onPress={() => setSelected({ ...r, type: "retailer" })}
                style={[styles.markerRetailer, { top: pos.y, left: pos.x }]}
                testID={`map-retailer-${r.id}`}
              >
                <Ionicons name="storefront" size={14} color="#fff" />
              </Pressable>
            );
          })}
          {/* Buyer markers */}
          {data?.buyers?.map((b: any) => {
            const pos = projectMarker(b.lat, b.lng);
            return (
              <Pressable
                key={b.id}
                onPress={() => setSelected({ ...b, type: "buyer" })}
                style={[styles.markerBuyer, { top: pos.y, left: pos.x }]}
                testID={`map-buyer-${b.id}`}
              >
                <Image source={{ uri: b.avatar }} style={styles.markerAvatar} />
              </Pressable>
            );
          })}
        </View>

        {/* Radius selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.radiusRow}>
          {RADIUS_OPTS.map((r) => {
            const active = r === radius;
            return (
              <Pressable
                key={r}
                style={[styles.radiusChip, active && styles.radiusChipActive]}
                onPress={() => load(r)}
                testID={`map-radius-${r}`}
              >
                <Text style={[styles.radiusText, active && styles.radiusTextActive]}>{r} km</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard icon="people" label="Nearby buyers" value={data?.buyers?.length || 0} color={theme.color.brand} />
          <StatCard icon="storefront" label="Retailers" value={data?.retailers?.length || 0} color="#F59E0B" />
          <StatCard icon="pricetag" label="Active Clubs" value={data?.clubs?.length || 0} color="#10B981" />
        </View>

        {/* Active Clubs list */}
        <Text style={styles.sectionTitle}>Active Clubs in Area</Text>
        <View style={{ paddingHorizontal: theme.spacing.xl, gap: 10 }}>
          {data?.clubs?.slice(0, 4).map((c: any) => (
            <Pressable key={c.id} style={styles.clubItem} onPress={() => router.push(`/club/${c.id}`)}>
              <Image source={{ uri: c.product?.image }} style={styles.clubItemImg} />
              <View style={{ flex: 1 }}>
                <Text style={styles.clubItemName} numberOfLines={1}>{c.product?.name}</Text>
                <Text style={styles.clubItemMeta}>{c.buyers_joined}/{c.required_buyers} joined · -{c.target_discount}%</Text>
              </View>
              <View style={styles.joinPill}>
                <Text style={styles.joinPillText}>View</Text>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      {/* Bottom sheet for selected marker */}
      {selected && (
        <View style={styles.sheet}>
          <Pressable style={styles.sheetClose} onPress={() => setSelected(null)}>
            <Ionicons name="close" size={18} color={theme.color.muted} />
          </Pressable>
          {selected.type === "buyer" && (
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <Image source={{ uri: selected.avatar }} style={styles.sheetAvatar} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetName}>{selected.name}</Text>
                <Text style={styles.sheetSub}>{selected.distance_km} km away</Text>
                <Text style={styles.sheetSub}>Looking for: {selected.looking_for}</Text>
              </View>
            </View>
          )}
          {selected.type === "retailer" && (
            <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
              <Image source={{ uri: (selected as any).image }} style={styles.sheetAvatar} />
              <View style={{ flex: 1 }}>
                <Text style={styles.sheetName}>{selected.name}</Text>
                <View style={{ flexDirection: "row", gap: 6, marginTop: 2 }}>
                  <Ionicons name="star" size={12} color={theme.color.warning} />
                  <Text style={styles.sheetSub}>{(selected as any).rating} · {selected.distance_km} km</Text>
                </View>
              </View>
            </View>
          )}
        </View>
      )}

      {loading && (
        <View style={styles.loadingOverlay}><ActivityIndicator color={theme.color.brand} /></View>
      )}
    </SafeAreaView>
  );
}

function StatCard({ icon, label, value, color }: any) {
  return (
    <View style={styles.stat}>
      <View style={[styles.statIcon, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon} size={16} color={color} />
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: { paddingHorizontal: theme.spacing.xl, paddingBottom: theme.spacing.md },
  title: { fontSize: 26, fontWeight: "800", color: theme.color.onSurface, letterSpacing: -0.4 },
  subtitle: { fontSize: 13, color: theme.color.muted, marginTop: 2 },
  mapCanvas: {
    height: MAP_H, marginHorizontal: 0, overflow: "hidden",
    backgroundColor: theme.color.brandTertiary,
    borderTopWidth: 1, borderBottomWidth: 1, borderColor: theme.color.border,
  },
  gridLine: { position: "absolute", height: 1, backgroundColor: "rgba(4,120,87,0.05)" },
  gridLineV: { position: "absolute", width: 1, backgroundColor: "rgba(4,120,87,0.05)" },
  mapRing: { position: "absolute", borderRadius: 999, backgroundColor: theme.color.brand },
  centerPin: { position: "absolute", width: 44, height: 44, alignItems: "center", justifyContent: "center" },
  pulseOuter: {
    position: "absolute", width: 60, height: 60, borderRadius: 30,
    backgroundColor: theme.color.brand, opacity: 0.2,
  },
  centerPinInner: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: theme.color.brand,
    alignItems: "center", justifyContent: "center", borderWidth: 3, borderColor: "#fff",
    ...theme.shadow.card,
  },
  markerRetailer: {
    position: "absolute", width: 32, height: 32, borderRadius: 16,
    backgroundColor: "#F59E0B", alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#fff", ...theme.shadow.soft,
  },
  markerBuyer: {
    position: "absolute", width: 32, height: 32, borderRadius: 16,
    borderWidth: 2, borderColor: "#fff", overflow: "hidden", ...theme.shadow.soft,
  },
  markerAvatar: { width: 28, height: 28 },
  radiusRow: {
    gap: 8, paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.lg,
  },
  radiusChip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: theme.radius.pill,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border, flexShrink: 0,
  },
  radiusChipActive: { backgroundColor: theme.color.brand, borderColor: theme.color.brand },
  radiusText: { fontSize: 13, fontWeight: "700", color: theme.color.onSurface },
  radiusTextActive: { color: "#fff" },
  statsRow: {
    flexDirection: "row", gap: 10,
    paddingHorizontal: theme.spacing.xl, marginBottom: theme.spacing.xl,
  },
  stat: {
    flex: 1, backgroundColor: theme.color.surfaceSecondary,
    padding: 12, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.color.border,
  },
  statIcon: {
    width: 32, height: 32, borderRadius: 10,
    alignItems: "center", justifyContent: "center", marginBottom: 6,
  },
  statValue: { fontSize: 20, fontWeight: "800", color: theme.color.onSurface },
  statLabel: { fontSize: 11, color: theme.color.muted, fontWeight: "600" },
  sectionTitle: {
    fontSize: 16, fontWeight: "800", color: theme.color.onSurface,
    paddingHorizontal: theme.spacing.xl, marginBottom: 10,
  },
  clubItem: {
    flexDirection: "row", alignItems: "center", gap: 12,
    padding: 10, borderRadius: theme.radius.md,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
  },
  clubItemImg: { width: 52, height: 52, borderRadius: 10, backgroundColor: theme.color.surfaceTertiary },
  clubItemName: { fontSize: 14, fontWeight: "700", color: theme.color.onSurface },
  clubItemMeta: { fontSize: 11, color: theme.color.muted, marginTop: 2 },
  joinPill: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: theme.radius.pill,
    backgroundColor: theme.color.brandTertiary,
  },
  joinPillText: { fontSize: 12, fontWeight: "700", color: theme.color.brand },
  sheet: {
    position: "absolute", bottom: 90, left: theme.spacing.xl, right: theme.spacing.xl,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.lg, padding: 16,
    borderWidth: 1, borderColor: theme.color.border,
    ...theme.shadow.card,
  },
  sheetClose: { position: "absolute", top: 10, right: 10, zIndex: 2 },
  sheetAvatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: theme.color.surfaceTertiary },
  sheetName: { fontSize: 15, fontWeight: "800", color: theme.color.onSurface },
  sheetSub: { fontSize: 12, color: theme.color.muted, marginTop: 2 },
  loadingOverlay: {
    position: "absolute", top: 100, left: 0, right: 0, alignItems: "center",
  },
});
