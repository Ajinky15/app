import { useEffect } from "react";
import { View, Text, StyleSheet, ActivityIndicator } from "react-native";
import { useRouter } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { store } from "@/src/store";
import { theme } from "@/src/theme";

export default function Splash() {
  const router = useRouter();

  useEffect(() => {
    const t = setTimeout(async () => {
      const user = await store.getUser();
      const loc = await store.getLocation();
      const onboarded = await store.isOnboarded();
      if (!onboarded) return router.replace("/onboarding");
      if (!user) return router.replace("/login");
      if (user.role === "retailer") return router.replace("/retailer/dashboard");
      if (!loc) return router.replace("/location-setup");
      router.replace("/(tabs)/home");
    }, 1600);
    return () => clearTimeout(t);
  }, [router]);

  return (
    <View style={styles.container} testID="splash-screen">
      <LinearGradient
        colors={["#064E3B", "#047857", "#059669"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.logoWrap}>
        <View style={styles.hex}>
          <Ionicons name="cube" size={44} color="#fff" />
        </View>
        <Text style={styles.brand}>BuyHive</Text>
        <Text style={styles.tag}>Buy Together. Save Together. Shop Locally.</Text>
      </View>
      <View style={styles.loader}>
        <ActivityIndicator color="#D1FAE5" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: "center", justifyContent: "center" },
  logoWrap: { alignItems: "center" },
  hex: {
    width: 96, height: 96, borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.15)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.25)",
    alignItems: "center", justifyContent: "center",
    marginBottom: theme.spacing.xl,
  },
  brand: {
    fontSize: 40, fontWeight: "800", color: "#fff",
    letterSpacing: -0.5,
  },
  tag: {
    marginTop: theme.spacing.sm,
    fontSize: 14, color: "#D1FAE5",
    letterSpacing: 0.2, textAlign: "center",
    paddingHorizontal: theme.spacing.xl,
  },
  loader: { position: "absolute", bottom: 64 },
});
