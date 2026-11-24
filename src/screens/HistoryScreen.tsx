import { syncRoomHistory } from "../services/rooms";
import React, { useCallback, useState } from "react";
import { Text, View, ActivityIndicator } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { Page, Heading, Button, ui } from "../components/ui";
import { cloudConfigured, fetchMatchHistory } from "../services/firebase";
import { MatchRecord } from "../types/game";
import { goBack } from "../utils/navigation";
import { COLORS as C } from "../constants/theme";
export function HistoryScreen() {
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setHistory(await fetchMatchHistory());
      // Recover receipts from matches that finished while this device was away.
      void syncRoomHistory()
        .then(async () => setHistory(await fetchMatchHistory()))
        .catch(() => {});
    } catch {
      setError("Could not read saved results. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  const wins = history.filter((m) =>
    m.players.some((p) => (p.isYou ?? !p.isBot) && p.rank === 1),
  ).length;
  return (
    <Page>
      <Heading
        title="The scorebook."
        subtitle="Every match has a story. Here’s yours."
        onBack={goBack}
      />
      <View style={[ui.panel, ui.row, { marginBottom: 18 }]}>
        <View>
          <Text style={ui.eyebrow}>MATCHES</Text>
          <Text style={ui.title}>{history.length}</Text>
        </View>
        <View>
          <Text style={ui.eyebrow}>WINS</Text>
          <Text style={ui.title}>{wins}</Text>
        </View>
        <View>
          <Text style={ui.eyebrow}>WIN RATE</Text>
          <Text style={ui.title}>
            {history.length ? Math.round((wins / history.length) * 100) : 0}%
          </Text>
        </View>
      </View>
      <Text style={[ui.body, { fontSize: 12, marginBottom: 20 }]}>
        {cloudConfigured
          ? "Saved on your device. Cloud status is shown for each match. Pull up this screen again to retry pending syncs."
          : "Saved on this device, including after closing the app."}
      </Text>
      {loading && (
        <ActivityIndicator color={C.primary} style={{ margin: 24 }} />
      )}
      {!!error && <Text style={ui.body}>{error}</Text>}
      {!loading && !history.length && (
        <View
          style={[
            ui.panel,
            { alignItems: "center", padding: 30, marginBottom: 20 },
          ]}
        >
          <Text style={{ fontSize: 48, color: C.accentGold }}>♧</Text>
          <Text style={[ui.title, { fontSize: 23 }]}>A fresh scorebook</Text>
          <Text style={[ui.body, { textAlign: "center" }]}>
            Finish your first match and the results will be waiting here.
          </Text>
          <Button title="Find your table" onPress={() => router.replace("/")} />
        </View>
      )}
      {history.map((match) => (
        <View key={match.id} style={[ui.panel, { marginBottom: 14 }]}>
          <Text style={ui.eyebrow}>
            {new Date(match.date).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}{" "}
            · {match.roundsPlayed} ROUNDS
          </Text>
          <Text style={[ui.title, { fontSize: 23 }]}>
            ♔ {match.winner.name} takes the crown
          </Text>
          {match.players.map((p, i) => (
            <View key={i} style={ui.row}>
              <Text
                style={[
                  ui.body,
                  { flex: 1, color: i === 0 ? C.primary : C.textSecondary },
                ]}
              >
                {p.rank}. {p.name}
              </Text>
              <Text style={{ color: C.textPrimary, fontWeight: "700" }}>
                {p.score} pts
              </Text>
            </View>
          ))}
          <Text
            style={[
              ui.eyebrow,
              { fontSize: 9, color: match.synced ? C.success : C.textMuted },
            ]}
          >
            {match.synced
              ? "✓ SYNCED TO FIREBASE"
              : cloudConfigured
                ? "DEVICE SAVED · CLOUD SYNC PENDING"
                : "✓ SAVED ON DEVICE"}
          </Text>
        </View>
      ))}
      <Button
        secondary
        title="Refresh results"
        disabled={loading}
        onPress={() => void load()}
      />
    </Page>
  );
}
