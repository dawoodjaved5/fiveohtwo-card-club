import React, { useCallback, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  Platform,
  StyleSheet,
  useWindowDimensions,
} from "react-native";
import { router, useFocusEffect } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { LinearGradient } from "expo-linear-gradient";
import { CardComponent } from "../components/CardComponent";
import { Page, Button, ui } from "../components/ui";
import { COLORS as C } from "../constants/theme";
export const SESSION_KEY = "502.session.v2";
export function HomeScreen() {
  const { width } = useWindowDimensions();
  const [name, setName] = useState("");
  const [count, setCount] = useState(3);
  const [resume, setResume] = useState(false);
  const [mode, setMode] = useState<"solo" | "friends">("solo");
  const [busy, setBusy] = useState(false);
  useFocusEffect(
    useCallback(() => {
      void AsyncStorage.multiGet([SESSION_KEY, "502.name"])
        .then((v) => {
          setResume(!!v[0][1]);
          if (v[1][1]) setName(v[1][1]);
        })
        .catch(() => {});
    }, []),
  );
  const start = async () => {
    setBusy(true);
    try {
      await AsyncStorage.setItem("502.name", name.trim() || "You");
      await AsyncStorage.removeItem(SESSION_KEY);
      router.push({
        pathname: "/game",
        params: { count, name: name.trim() || "You" },
      });
    } catch {
      // Storage must not stop a new game from starting. The table reports save failures.
      router.push({
        pathname: "/game",
        params: { count, name: name.trim() || "You" },
      });
    } finally {
      setBusy(false);
    }
  };
  return (
    <Page>
      <View style={[ui.row, { flexWrap: "wrap" }]}>
        <Text style={ui.eyebrow}>THE CARD CLUB</Text>
        <View style={s.badge}>
          <Text style={s.badgeText}>♠ 502 ORIGINAL RULES</Text>
        </View>
      </View>
      <LinearGradient colors={["#1D4C3B", "#0D2C24"]} style={s.hero}>
        <Text style={s.heroKicker}>THE 502 CARD CLUB</Text>
        <Text style={[s.logo, width < 360 && { fontSize: 45 }]}>
          five<Text style={{ color: C.accentGold }}>oh</Text>two
          <Text style={{ color: C.primary }}>.</Text>
        </Text>
        <Text style={s.tagline}>Seven cards. One last player standing.</Text>
        <View style={s.cards}>
          <View
            style={{ transform: [{ rotate: "-18deg" }, { translateY: 12 }] }}
          >
            <CardComponent
              card={{ id: "a", rank: "A", suit: "spades" }}
              size="lg"
            />
          </View>
          <View
            style={{
              marginLeft: -14,
              zIndex: 2,
              transform: [{ rotate: "-2deg" }],
            }}
          >
            <CardComponent
              card={{ id: "j", rank: "J", suit: "clubs" }}
              size="lg"
            />
          </View>
          <View
            style={{
              marginLeft: -14,
              transform: [{ rotate: "17deg" }, { translateY: 12 }],
            }}
          >
            <CardComponent
              card={{ id: "7", rank: "7", suit: "hearts" }}
              size="lg"
            />
          </View>
        </View>
        <View style={s.heroFooter}>
          <Text style={s.heroFootText}>MATCH · DRAW · SURVIVE</Text>
          <Text style={s.heroFootText}>2—6 PLAYERS</Text>
        </View>
      </LinearGradient>
      <View style={[ui.row, { marginVertical: 22 }]}>
        <View>
          <Text style={[ui.title, { fontSize: 25 }]}>Your next hand</Text>
          <Text style={[ui.body, { fontSize: 13 }]}>
            Solo practice or a table with friends.
          </Text>
        </View>
        <Text style={{ fontSize: 26, color: C.accentGold }}>♔</Text>
      </View>
      <View style={s.tabs}>
        {(["solo", "friends"] as const).map((m) => (
          <Pressable
            key={m}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m }}
            onPress={() => setMode(m)}
            style={[s.tab, mode === m && s.activeTab]}
          >
            <Text
              style={{
                color: mode === m ? C.textPrimary : C.textSecondary,
                fontWeight: "700",
              }}
            >
              {m === "solo" ? "✦  Solo table" : "♧  With friends"}
            </Text>
          </Pressable>
        ))}
      </View>
      <View style={[ui.panel, { marginTop: 14 }]}>
        <Text style={ui.eyebrow}>YOUR TABLE NAME</Text>
        <TextInput
          accessibilityLabel="Your player name"
          value={name}
          onChangeText={setName}
          maxLength={18}
          placeholder="What should we call you?"
          placeholderTextColor={C.textMuted}
          style={s.input}
          returnKeyType="done"
        />
        {mode === "solo" ? (
          <>
            <View style={ui.row}>
              <Text style={[ui.body, { fontSize: 14 }]}>
                Players at the table
              </Text>
              <Text style={{ color: C.accentGold, fontSize: 12 }}>
                You + {count - 1} bots
              </Text>
            </View>
            <View style={s.counts}>
              {[2, 3, 4, 5, 6].map((n) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${n} players`}
                  accessibilityState={{ selected: count === n }}
                  key={n}
                  onPress={() => setCount(n)}
                  style={[s.count, count === n && s.countActive]}
                >
                  <Text
                    style={{
                      color: count === n ? C.textDark : C.textSecondary,
                      fontWeight: "800",
                      fontSize: 18,
                    }}
                  >
                    {n}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Button
              title="Deal me in  →"
              onPress={() => void start()}
              disabled={busy}
            />
            <Text style={s.note}>
              No connection needed. Your table saves automatically.
            </Text>
          </>
        ) : (
          <>
            <Text style={ui.body}>
              Your friends. Your private table. Create a room or join with a
              six-letter code.
            </Text>
            <Button
              title="Enter the lounge  →"
              onPress={() =>
                router.push({
                  pathname: "/rooms",
                  params: { name: name.trim() || "You" },
                })
              }
            />
          </>
        )}
      </View>
      {resume && (
        <View style={{ marginTop: 14 }}>
          <Button
            secondary
            title="↳  Return to your saved table"
            onPress={() =>
              router.push({ pathname: "/game", params: { resume: "1" } })
            }
          />
        </View>
      )}
      <View style={[ui.row, { marginTop: 24 }]}>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/rules")}
          style={s.footerLink}
        >
          <Text style={s.link}>How to play ↗</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/history")}
          style={s.footerLink}
        >
          <Text style={s.link}>Your match history ↗</Text>
        </Pressable>
      </View>
      <Text style={[s.note, { marginTop: 22 }]}>
        MATCH SUITS. MAKE MOVES. STAY BELOW 502.
      </Text>
    </Page>
  );
}
const s = StyleSheet.create({
  badge: {
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    borderRadius: 20,
    padding: 8,
  },
  badgeText: {
    fontSize: 9,
    color: C.textSecondary,
    fontWeight: "700",
    letterSpacing: 1,
  },
  hero: {
    marginTop: 26,
    padding: 23,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: "#315B46",
    overflow: "hidden",
  },
  heroKicker: {
    color: C.textSecondary,
    fontSize: 9,
    letterSpacing: 1.5,
    fontWeight: "700",
  },
  logo: {
    fontSize: 56,
    fontFamily: Platform.select({
      ios: "Georgia",
      android: "serif",
      default: "Georgia",
    }),
    fontWeight: "500",
    letterSpacing: -3,
    color: C.textPrimary,
    marginTop: 8,
  },
  tagline: { color: C.textSecondary, fontSize: 14, marginTop: 4 },
  cards: {
    flexDirection: "row",
    justifyContent: "center",
    marginVertical: 28,
    height: 129,
  },
  heroFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 1,
    borderColor: "#FFFFFF18",
    paddingTop: 15,
  },
  heroFootText: {
    color: C.accentGold,
    fontSize: 9,
    letterSpacing: 1.4,
    fontWeight: "700",
  },
  tabs: {
    backgroundColor: "#041510",
    padding: 5,
    borderRadius: 15,
    flexDirection: "row",
  },
  tab: { flex: 1, padding: 13, alignItems: "center", borderRadius: 11 },
  activeTab: { backgroundColor: C.surfaceLight },
  input: {
    color: C.textPrimary,
    fontSize: 16,
    backgroundColor: C.background,
    padding: 15,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  counts: { flexDirection: "row", gap: 8 },
  count: {
    flex: 1,
    minHeight: 46,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: C.surfaceLight,
  },
  countActive: { backgroundColor: C.primary },
  note: {
    fontSize: 10,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 16,
  },
  footerLink: { paddingVertical: 12 },
  link: { color: C.textSecondary, fontSize: 13, fontWeight: "600" },
});
