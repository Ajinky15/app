import { useRef, useState } from "react";
import {
  View, Text, StyleSheet, Pressable, FlatList, Dimensions, Image,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { store } from "@/src/store";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    key: "1",
    title: "Join Buying Clubs",
    subtitle: "Find people near you interested in the same products.",
    image: "https://images.pexels.com/photos/6567202/pexels-photo-6567202.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    icon: "people",
  },
  {
    key: "2",
    title: "Unlock Better Prices",
    subtitle: "More buyers means bigger group discounts on every product.",
    image: "https://images.pexels.com/photos/7155936/pexels-photo-7155936.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    icon: "pricetags",
  },
  {
    key: "3",
    title: "Support Local Businesses",
    subtitle: "Discover nearby retailers and shop locally with community power.",
    image: "https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=940",
    icon: "storefront",
  },
];

export default function Onboarding() {
  const router = useRouter();
  const [idx, setIdx] = useState(0);
  const listRef = useRef<FlatList>(null);

  const next = async () => {
    if (idx < SLIDES.length - 1) {
      listRef.current?.scrollToIndex({ index: idx + 1 });
      setIdx(idx + 1);
    } else {
      await store.setOnboarded();
      router.replace("/login");
    }
  };

  const skip = async () => {
    await store.setOnboarded();
    router.replace("/login");
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <View style={styles.header}>
        <Text style={styles.brand}>BuyHive</Text>
        <Pressable onPress={skip} testID="onboarding-skip">
          <Text style={styles.skip}>Skip</Text>
        </Pressable>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(i) => i.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) =>
          setIdx(Math.round(e.nativeEvent.contentOffset.x / width))
        }
        renderItem={({ item }) => (
          <View style={{ width }}>
            <View style={styles.imageCard}>
              <Image source={{ uri: item.image }} style={styles.image} />
              <LinearGradient
                colors={["transparent", "rgba(0,0,0,0.05)", "rgba(4,120,87,0.85)"]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.iconBubble}>
                <Ionicons name={item.icon as any} size={28} color="#fff" />
              </View>
            </View>
            <View style={styles.textWrap}>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.subtitle}>{item.subtitle}</Text>
            </View>
          </View>
        )}
      />

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              i === idx && { backgroundColor: theme.color.brandPrimary, width: 24 },
            ]}
          />
        ))}
      </View>

      <View style={styles.footer}>
        <Pressable style={styles.cta} onPress={next} testID="onboarding-next">
          <Text style={styles.ctaText}>
            {idx === SLIDES.length - 1 ? "Get Started" : "Continue"}
          </Text>
          <Ionicons name="arrow-forward" size={18} color="#fff" />
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: theme.spacing.xl, paddingVertical: theme.spacing.md,
  },
  brand: { fontSize: 20, fontWeight: "800", color: theme.color.brand, letterSpacing: -0.4 },
  skip: { fontSize: 15, color: theme.color.muted, fontWeight: "600" },
  imageCard: {
    marginHorizontal: theme.spacing.xl, marginTop: theme.spacing.md,
    height: 420, borderRadius: 28, overflow: "hidden",
    backgroundColor: theme.color.surfaceTertiary,
  },
  image: { width: "100%", height: "100%" },
  iconBubble: {
    position: "absolute", bottom: 20, left: 20,
    width: 56, height: 56, borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.2)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.35)",
    alignItems: "center", justifyContent: "center",
  },
  textWrap: { paddingHorizontal: theme.spacing.xl, marginTop: theme.spacing.xl },
  title: { fontSize: 28, fontWeight: "800", color: theme.color.onSurface, letterSpacing: -0.5 },
  subtitle: {
    marginTop: theme.spacing.md, fontSize: 16, color: theme.color.muted,
    lineHeight: 24,
  },
  dots: {
    flexDirection: "row", justifyContent: "center", alignItems: "center",
    gap: 6, marginTop: theme.spacing.xl,
  },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.color.border },
  footer: { padding: theme.spacing.xl },
  cta: {
    flexDirection: "row", gap: 8,
    backgroundColor: theme.color.brand, borderRadius: 16,
    paddingVertical: 16, alignItems: "center", justifyContent: "center",
  },
  ctaText: { color: "#fff", fontSize: 16, fontWeight: "700" },
});
