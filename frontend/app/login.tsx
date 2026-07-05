import { useState } from "react";
import {
  View, Text, StyleSheet, Pressable, TextInput,
  KeyboardAvoidingView, Platform, ScrollView,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api } from "@/src/api";
import { store } from "@/src/store";

export default function Login() {
  const router = useRouter();
  const [method, setMethod] = useState<"mobile" | "email">("mobile");
  const [role, setRole] = useState<"buyer" | "retailer">("buyer");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [refCode, setRefCode] = useState("");
  const [step, setStep] = useState<"input" | "otp">("input");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtp = async () => {
    if (!identifier.trim()) return setError("Enter a valid identifier");
    setLoading(true); setError(null);
    try {
      await api.sendOtp(identifier, method);
      setStep("otp");
    } catch (e: any) {
      setError(e.message || "Failed to send OTP");
    } finally { setLoading(false); }
  };

  const verify = async () => {
    if (code.length !== 6) return setError("Enter 6-digit code");
    setLoading(true); setError(null);
    try {
      const res = await api.verifyOtp(identifier, code);
      const user = { ...res.user, role };
      await store.setUser(user);

      // Apply referral if provided
      if (refCode.trim() && !res.user.referred_by) {
        try { await api.applyReferral(user.id, refCode.trim().toUpperCase()); } catch {}
      }

      if (role === "retailer") {
        const existing = await api.myRetailer(user.id).catch(() => null);
        if (existing && existing.id) {
          router.replace("/retailer/dashboard");
        } else {
          router.replace("/retailer/onboard");
        }
        return;
      }

      const loc = await store.getLocation();
      router.replace(loc ? "/(tabs)/home" : "/location-setup");
    } catch (e: any) {
      setError(e.message || "Invalid code");
    } finally { setLoading(false); }
  };

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <View style={styles.header}>
          {step === "otp" && (
            <Pressable onPress={() => setStep("input")} testID="login-back">
              <Ionicons name="chevron-back" size={26} color={theme.color.onSurface} />
            </Pressable>
          )}
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.logoRow}>
            <View style={styles.logoBubble}>
              <Ionicons name="cube" size={22} color="#fff" />
            </View>
            <Text style={styles.brand}>BuyHive</Text>
          </View>

          {step === "input" ? (
            <>
              <Text style={styles.title}>Welcome</Text>
              <Text style={styles.subtitle}>Sign in with OTP. No password needed.</Text>

              {/* Role toggle */}
              <View style={styles.roleRow}>
                <Pressable
                  style={[styles.roleCard, role === "buyer" && styles.roleCardActive]}
                  onPress={() => setRole("buyer")}
                  testID="login-role-buyer"
                >
                  <Ionicons name="basket" size={20} color={role === "buyer" ? theme.color.brand : theme.color.muted} />
                  <Text style={[styles.roleLabel, role === "buyer" && { color: theme.color.brand }]}>I&apos;m a Buyer</Text>
                  <Text style={styles.roleSub}>Join clubs, save more</Text>
                </Pressable>
                <Pressable
                  style={[styles.roleCard, role === "retailer" && styles.roleCardActive]}
                  onPress={() => setRole("retailer")}
                  testID="login-role-retailer"
                >
                  <Ionicons name="storefront" size={20} color={role === "retailer" ? theme.color.brand : theme.color.muted} />
                  <Text style={[styles.roleLabel, role === "retailer" && { color: theme.color.brand }]}>I&apos;m a Retailer</Text>
                  <Text style={styles.roleSub}>Sell to clubs</Text>
                </Pressable>
              </View>

              <View style={styles.tabs}>
                <Pressable
                  style={[styles.tab, method === "mobile" && styles.tabActive]}
                  onPress={() => setMethod("mobile")}
                  testID="login-tab-mobile"
                >
                  <Ionicons name="phone-portrait" size={16} color={method === "mobile" ? "#fff" : theme.color.muted} />
                  <Text style={[styles.tabText, method === "mobile" && styles.tabTextActive]}>Mobile</Text>
                </Pressable>
                <Pressable
                  style={[styles.tab, method === "email" && styles.tabActive]}
                  onPress={() => setMethod("email")}
                  testID="login-tab-email"
                >
                  <Ionicons name="mail" size={16} color={method === "email" ? "#fff" : theme.color.muted} />
                  <Text style={[styles.tabText, method === "email" && styles.tabTextActive]}>Email</Text>
                </Pressable>
              </View>

              <View style={styles.inputWrap}>
                <Text style={styles.label}>{method === "mobile" ? "Mobile number" : "Email address"}</Text>
                <TextInput
                  style={styles.input}
                  placeholder={method === "mobile" ? "+91 98765 43210" : "you@example.com"}
                  placeholderTextColor={theme.color.muted}
                  keyboardType={method === "mobile" ? "phone-pad" : "email-address"}
                  value={identifier}
                  onChangeText={setIdentifier}
                  autoCapitalize="none"
                  testID="login-identifier-input"
                />
              </View>

              <View style={styles.inputWrap}>
                <Text style={styles.label}>Referral code (optional)</Text>
                <TextInput
                  style={styles.input}
                  placeholder="Enter code to earn ₹100 credits"
                  placeholderTextColor={theme.color.muted}
                  value={refCode}
                  onChangeText={(t) => setRefCode(t.toUpperCase())}
                  autoCapitalize="characters"
                  maxLength={12}
                  testID="login-referral-input"
                />
              </View>

              {error && <Text style={styles.error}>{error}</Text>}

              <Pressable
                style={[styles.cta, loading && { opacity: 0.6 }]}
                onPress={sendOtp}
                disabled={loading}
                testID="login-send-otp"
              >
                <Text style={styles.ctaText}>{loading ? "Sending..." : "Send OTP"}</Text>
              </Pressable>

              <Text style={styles.hint}>Demo mode: any identifier works, use code 123456</Text>
            </>
          ) : (
            <>
              <Text style={styles.title}>Verify OTP</Text>
              <Text style={styles.subtitle}>Sent to {identifier}. Enter the 6-digit code.</Text>

              <View style={styles.inputWrap}>
                <Text style={styles.label}>OTP Code</Text>
                <TextInput
                  style={[styles.input, { letterSpacing: 8, fontSize: 22, textAlign: "center" }]}
                  placeholder="••••••"
                  placeholderTextColor={theme.color.border}
                  keyboardType="number-pad"
                  maxLength={6}
                  value={code}
                  onChangeText={setCode}
                  testID="login-otp-input"
                />
              </View>

              {error && <Text style={styles.error}>{error}</Text>}

              <Pressable
                style={[styles.cta, loading && { opacity: 0.6 }]}
                onPress={verify}
                disabled={loading}
                testID="login-verify"
              >
                <Text style={styles.ctaText}>{loading ? "Verifying..." : "Verify & Continue"}</Text>
              </Pressable>

              <Text style={styles.hint}>Demo code: 123456</Text>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  header: { height: 44, paddingHorizontal: theme.spacing.lg, justifyContent: "center" },
  body: { paddingHorizontal: theme.spacing.xl, paddingBottom: 40 },
  logoRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: theme.spacing.md },
  logoBubble: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: theme.color.brand,
    alignItems: "center", justifyContent: "center",
  },
  brand: { fontSize: 22, fontWeight: "800", color: theme.color.onSurface, letterSpacing: -0.4 },
  title: { fontSize: 32, fontWeight: "800", color: theme.color.onSurface, marginTop: theme.spacing.xl, letterSpacing: -0.6 },
  subtitle: { fontSize: 15, color: theme.color.muted, marginTop: theme.spacing.sm, lineHeight: 22 },
  roleRow: { flexDirection: "row", gap: 10, marginTop: theme.spacing.xl },
  roleCard: {
    flex: 1, padding: 14, borderRadius: theme.radius.md,
    borderWidth: 2, borderColor: theme.color.border,
    backgroundColor: theme.color.surfaceSecondary,
  },
  roleCardActive: { borderColor: theme.color.brand, backgroundColor: theme.color.brandTertiary },
  roleLabel: { fontSize: 14, fontWeight: "800", color: theme.color.onSurface, marginTop: 6 },
  roleSub: { fontSize: 11, color: theme.color.muted, marginTop: 2 },
  tabs: {
    flexDirection: "row", backgroundColor: theme.color.surfaceTertiary,
    borderRadius: theme.radius.pill, padding: 4, marginTop: theme.spacing.lg,
  },
  tab: {
    flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center",
    paddingVertical: 10, borderRadius: theme.radius.pill,
  },
  tabActive: { backgroundColor: theme.color.brand },
  tabText: { color: theme.color.muted, fontWeight: "600", fontSize: 14 },
  tabTextActive: { color: "#fff" },
  inputWrap: { marginTop: theme.spacing.lg },
  label: { fontSize: 13, color: theme.color.muted, fontWeight: "600", marginBottom: 8 },
  input: {
    backgroundColor: theme.color.surfaceSecondary, borderRadius: 14,
    paddingHorizontal: 16, paddingVertical: 14, fontSize: 16,
    color: theme.color.onSurface, borderWidth: 1, borderColor: theme.color.border,
  },
  cta: {
    marginTop: theme.spacing.xl, backgroundColor: theme.color.brand,
    borderRadius: 16, paddingVertical: 16, alignItems: "center",
  },
  ctaText: { color: "#fff", fontWeight: "700", fontSize: 16 },
  hint: { textAlign: "center", color: theme.color.muted, marginTop: theme.spacing.lg, fontSize: 13 },
  error: { color: theme.color.error, marginTop: theme.spacing.md, fontSize: 14 },
});
