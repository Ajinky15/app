import { useState, useCallback } from "react";
import { View, Text, StyleSheet, Pressable, ScrollView, Image } from "react-native";
import { useRouter, useFocusEffect } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { store } from "@/src/store";
import { api } from "@/src/api";

const MENU: { icon: string; label: string; key: string; route?: string }[] = [
  { icon: "receipt", label: "My Orders", key: "orders" },
  { icon: "people", label: "My Clubs", key: "clubs", route: "/(tabs)/clubs" },
  { icon: "heart", label: "Wishlist", key: "wishlist" },
  { icon: "bookmark", label: "Saved Products", key: "saved" },
  { icon: "location", label: "Addresses", key: "addresses", route: "/location-setup" },
  { icon: "notifications", label: "Notifications", key: "notifs" },
  { icon: "gift", label: "Referral Program", key: "referral", route: "/referral" },
  { icon: "settings", label: "Settings", key: "settings" },
];

export default function Profile() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loc, setLoc] = useState<any>(null);
  const [clubsJoined, setClubsJoined] = useState(0);

  const load = useCallback(async () => {
    const u = await store.getUser();
    const l = await store.getLocation();
    setUser(u); setLoc(l);
    if (u) {
      const c = await api.clubs();
      setClubsJoined(c.filter((cc: any) => cc.members?.some((m: any) => m.user_id === u.id)).length);
    }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const logout = async () => {
    await store.clearUser();
    await store.clearLocation();
    router.replace("/");
  };

  return (
    <SafeAreaView style={styles.root} edges={["top"]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Header card */}
        <LinearGradient
          colors={["#047857", "#059669", "#10B981"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.headerCard}
        >
          <View style={styles.avatarWrap}>
            {user?.avatar ? (
              <Image source={{ uri: user.avatar }} style={styles.avatar} />
            ) : (
              <Ionicons name="person" size={40} color="#fff" />
            )}
          </View>
          <Text style={styles.name}>{user?.name || "Guest"}</Text>
          <Text style={styles.sub}>{user?.identifier || ""}</Text>
          <View style={styles.locBadge}>
            <Ionicons name="location" size={12} color="#fff" />
            <Text style={styles.locText}>{loc?.address || "No location set"}</Text>
          </View>
        </LinearGradient>

        {/* Stats */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{clubsJoined}</Text>
            <Text style={styles.statLabel}>Clubs Joined</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>₹0</Text>
            <Text style={styles.statLabel}>Total Saved</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>0</Text>
            <Text style={styles.statLabel}>Orders</Text>
          </View>
        </View>

        {/* Menu */}
        <View style={styles.menuCard}>
          {MENU.map((m, idx) => (
            <Pressable
              key={m.key}
              style={[styles.menuRow, idx !== MENU.length - 1 && styles.menuDivider]}
              onPress={() => m.route && router.push(m.route as any)}
              testID={`profile-menu-${m.key}`}
            >
              <View style={styles.menuIcon}>
                <Ionicons name={m.icon as any} size={18} color={theme.color.brand} />
              </View>
              <Text style={styles.menuLabel}>{m.label}</Text>
              <Ionicons name="chevron-forward" size={18} color={theme.color.muted} />
            </Pressable>
          ))}
        </View>

        <Pressable style={styles.logout} onPress={logout} testID="profile-logout">
          <Ionicons name="log-out-outline" size={18} color={theme.color.error} />
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>

        <Text style={styles.version}>BuyHive · v1.0</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  headerCard: {
    marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.md,
    padding: theme.spacing.xl, borderRadius: theme.radius.lg,
    alignItems: "center",
  },
  avatarWrap: {
    width: 88, height: 88, borderRadius: 44,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: "rgba(255,255,255,0.3)",
    overflow: "hidden",
  },
  avatar: { width: 88, height: 88 },
  name: { fontSize: 22, fontWeight: "800", color: "#fff", marginTop: 12, letterSpacing: -0.3 },
  sub: { fontSize: 13, color: "#D1FAE5", marginTop: 2 },
  locBadge: {
    flexDirection: "row", alignItems: "center", gap: 4, marginTop: 12,
    backgroundColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: theme.radius.pill,
  },
  locText: { fontSize: 11, color: "#fff", fontWeight: "600" },
  statsRow: {
    flexDirection: "row", gap: 10,
    paddingHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg,
  },
  statCard: {
    flex: 1, backgroundColor: theme.color.surfaceSecondary,
    padding: 14, borderRadius: theme.radius.md, alignItems: "center",
    borderWidth: 1, borderColor: theme.color.border,
  },
  statValue: { fontSize: 20, fontWeight: "800", color: theme.color.brand },
  statLabel: { fontSize: 11, color: theme.color.muted, fontWeight: "600", marginTop: 2 },
  menuCard: {
    marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg,
    backgroundColor: theme.color.surfaceSecondary,
    borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.color.border,
    overflow: "hidden",
  },
  menuRow: {
    flexDirection: "row", alignItems: "center", gap: 12,
    paddingHorizontal: 14, paddingVertical: 14,
  },
  menuDivider: { borderBottomWidth: 1, borderBottomColor: theme.color.divider },
  menuIcon: {
    width: 32, height: 32, borderRadius: 10,
    backgroundColor: theme.color.brandTertiary,
    alignItems: "center", justifyContent: "center",
  },
  menuLabel: { flex: 1, fontSize: 14, fontWeight: "600", color: theme.color.onSurface },
  logout: {
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center",
    marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.lg,
    padding: 14, borderRadius: theme.radius.md,
    borderWidth: 1, borderColor: theme.color.border,
    backgroundColor: theme.color.surfaceSecondary,
  },
  logoutText: { fontSize: 14, fontWeight: "700", color: theme.color.error },
  version: {
    textAlign: "center", color: theme.color.muted, fontSize: 11,
    marginTop: theme.spacing.lg,
  },
});
