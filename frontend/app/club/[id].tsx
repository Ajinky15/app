import { useEffect, useRef, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, ScrollView, Pressable, TextInput, Image,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { theme } from "@/src/theme";
import { api, Club } from "@/src/api";
import { store } from "@/src/store";

export default function ClubRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [club, setClub] = useState<Club | null>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const scrollRef = useRef<ScrollView>(null);

  const load = useCallback(async () => {
    if (!id) return;
    const [c, m, u] = await Promise.all([api.club(id), api.messages(id), store.getUser()]);
    setClub(c); setMessages(m); setUser(u);
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    // Auto-refresh messages every 5s (lightweight polling)
    if (!id) return;
    const t = setInterval(async () => {
      const m = await api.messages(id).catch(() => null);
      if (m) setMessages(m);
    }, 5000);
    return () => clearInterval(t);
  }, [id]);

  const send = async () => {
    if (!text.trim() || !user || !id) return;
    const t = text; setText("");
    try {
      const msg = await api.postMessage(id, user.id, t);
      setMessages((prev) => [...prev, msg]);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 50);
    } catch { setText(t); }
  };

  const join = async () => {
    if (!user || !club) return;
    setJoining(true);
    try {
      const res = await api.joinClub(club.id, user.id);
      if (res.club) setClub(res.club);
      // if club now full, redirect to completion
      if (res.club && res.club.buyers_joined >= res.club.required_buyers) {
        router.replace(`/club-complete?clubId=${club.id}`);
      }
    } finally { setJoining(false); }
  };

  if (loading || !club) {
    return <SafeAreaView style={styles.root}><View style={styles.center}><ActivityIndicator color={theme.color.brand} /></View></SafeAreaView>;
  }

  const p = club.product!;
  const pct = Math.min(100, (club.buyers_joined / club.required_buyers) * 100);
  const hours = Math.max(0, Math.floor((new Date(club.expires_at).getTime() - Date.now()) / 3600000));
  const already = user && club.members.some((m) => m.user_id === user.id);

  return (
    <SafeAreaView style={styles.root} edges={["top", "bottom"]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.iconBtn} testID="club-back">
            <Ionicons name="chevron-back" size={22} color={theme.color.onSurface} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.hName} numberOfLines={1}>{p.name}</Text>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <View style={styles.dot} />
              <Text style={styles.hSub}>{club.buyers_joined}/{club.required_buyers} joined · ⏱ {hours}h left</Text>
            </View>
          </View>
          <Pressable style={styles.iconBtn} testID="club-invite">
            <Ionicons name="share-social-outline" size={20} color={theme.color.brand} />
          </Pressable>
        </View>

        {/* Progress */}
        <View style={styles.progressBlock}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${pct}%` }]} />
          </View>
          <View style={styles.progRow}>
            <Text style={styles.progTxt}>Target: <Text style={{ color: theme.color.brand, fontWeight: "800" }}>-{club.target_discount}%</Text> at ₹{p.club_price.toLocaleString()}</Text>
            <Text style={styles.progRem}>{club.required_buyers - club.buyers_joined} more needed</Text>
          </View>
          {/* AI suggestion */}
          <View style={styles.aiSug}>
            <Ionicons name="sparkles" size={12} color={theme.color.brand} />
            <Text style={styles.aiSugText}>Invite {Math.min(3, club.required_buyers - club.buyers_joined)} friends to unlock ₹{(p.market_price - p.club_price).toLocaleString()} savings for everyone!</Text>
          </View>
        </View>

        {/* Chat */}
        <ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          contentContainerStyle={{ padding: theme.spacing.lg, gap: 8 }}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: false })}
        >
          {messages.map((m) => {
            const mine = user && m.user_id === user.id;
            return (
              <View
                key={m.id || `${m.user_id}-${m.created_at}`}
                style={[styles.msgRow, mine && { flexDirection: "row-reverse" }]}
              >
                <Image source={{ uri: m.avatar }} style={styles.msgAv} />
                <View style={[styles.msgBubble, mine && styles.msgBubbleMine]}>
                  {!mine && <Text style={styles.msgName}>{m.name}</Text>}
                  <Text style={[styles.msgText, mine && { color: "#fff" }]}>{m.text}</Text>
                </View>
              </View>
            );
          })}
        </ScrollView>

        {/* Join CTA or input */}
        {!already ? (
          <View style={styles.joinWrap}>
            <Pressable
              style={[styles.joinBtn, joining && { opacity: 0.6 }]}
              onPress={join}
              disabled={joining}
              testID="club-join"
            >
              <Ionicons name="people" size={18} color="#fff" />
              <Text style={styles.joinText}>{joining ? "Joining..." : `Join Club — Save ₹${(p.market_price - p.club_price).toLocaleString()}`}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.inputBar}>
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Message the club..."
              placeholderTextColor={theme.color.muted}
              style={styles.input}
              testID="club-message-input"
            />
            <Pressable style={styles.sendBtn} onPress={send} testID="club-send">
              <Ionicons name="send" size={18} color="#fff" />
            </Pressable>
          </View>
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: theme.color.surface },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    flexDirection: "row", alignItems: "center", gap: 10,
    paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md,
    borderBottomWidth: 1, borderBottomColor: theme.color.divider,
    backgroundColor: theme.color.surfaceSecondary,
  },
  iconBtn: {
    width: 38, height: 38, borderRadius: 12,
    backgroundColor: theme.color.surfaceTertiary,
    alignItems: "center", justifyContent: "center",
  },
  hName: { fontSize: 15, fontWeight: "800", color: theme.color.onSurface },
  hSub: { fontSize: 11, color: theme.color.muted, fontWeight: "600" },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: theme.color.brand },
  progressBlock: {
    padding: theme.spacing.lg,
    backgroundColor: theme.color.surfaceSecondary,
    borderBottomWidth: 1, borderBottomColor: theme.color.divider,
  },
  progressBar: { height: 8, backgroundColor: theme.color.surfaceTertiary, borderRadius: 4, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: theme.color.brand },
  progRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 10 },
  progTxt: { fontSize: 12, color: theme.color.onSurfaceSecondary },
  progRem: { fontSize: 12, color: theme.color.error, fontWeight: "700" },
  aiSug: {
    flexDirection: "row", gap: 8, alignItems: "flex-start",
    marginTop: 12, padding: 10, borderRadius: theme.radius.md,
    backgroundColor: theme.color.brandTertiary,
  },
  aiSugText: { fontSize: 12, color: theme.color.onBrandTertiary, flex: 1, lineHeight: 17 },
  msgRow: { flexDirection: "row", gap: 8, alignItems: "flex-end" },
  msgAv: { width: 28, height: 28, borderRadius: 14, backgroundColor: theme.color.surfaceTertiary },
  msgBubble: {
    maxWidth: "72%", padding: 10, borderRadius: 14,
    backgroundColor: theme.color.surfaceSecondary,
    borderWidth: 1, borderColor: theme.color.border,
  },
  msgBubbleMine: { backgroundColor: theme.color.brand, borderColor: theme.color.brand },
  msgName: { fontSize: 10, fontWeight: "800", color: theme.color.brand, marginBottom: 2, textTransform: "uppercase", letterSpacing: 0.4 },
  msgText: { fontSize: 13, color: theme.color.onSurface, lineHeight: 18 },
  inputBar: {
    flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: theme.spacing.lg, paddingVertical: theme.spacing.md,
    borderTopWidth: 1, borderTopColor: theme.color.divider,
    backgroundColor: theme.color.surfaceSecondary,
  },
  input: {
    flex: 1, backgroundColor: theme.color.surfaceTertiary,
    borderRadius: theme.radius.pill,
    paddingHorizontal: 14, paddingVertical: 10, fontSize: 14,
    color: theme.color.onSurface,
  },
  sendBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: theme.color.brand,
    alignItems: "center", justifyContent: "center",
  },
  joinWrap: {
    padding: theme.spacing.lg,
    borderTopWidth: 1, borderTopColor: theme.color.divider,
    backgroundColor: theme.color.surfaceSecondary,
  },
  joinBtn: {
    flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center",
    backgroundColor: theme.color.brand, padding: 14, borderRadius: 16,
    ...theme.shadow.card,
  },
  joinText: { color: "#fff", fontSize: 15, fontWeight: "800" },
});
