import React, { useEffect, useState } from "react";
import { Pressable, Share, Text, TextInput, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import { Page, Heading, Button, ui } from "../components/ui";
import { cloudConfigured, getUserId } from "../services/firebase";
import {
  createRoom,
  joinRoom,
  leaveRoom,
  RoomView,
  startRoom,
  watchRoom,
} from "../services/rooms";
import { COLORS as C } from "../constants/theme";
const ROOM_KEY = "502.room";
export function RoomsScreen() {
  const params = useLocalSearchParams<{ name?: string }>();
  const [name, setName] = useState(params.name || "You");
  const [code, setCode] = useState("");
  const [joined, setJoined] = useState("");
  const [view, setView] = useState<RoomView | null>(null);
  const [uid, setUid] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [connected, setConnected] = useState(false);
  useEffect(() => {
    void AsyncStorage.getItem(ROOM_KEY)
      .then((c) => {
        if (c) setJoined(c);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!joined) return;
    let live = true;
    let unsubscribe: (() => void) | undefined;
    void getUserId()
      .then((id) => {
        if (live) setUid(id);
        return watchRoom(
          joined,
          (v) => {
            if (!live) return;
            setConnected(true);
            setView(v);
            if (!v || v.closed) {
              setError(
                "This room has closed. Create a new table or join another.",
              );
              setJoined("");
              void AsyncStorage.removeItem(ROOM_KEY);
            }
          },
          (e) => {
            setConnected(false);
            setError(e.message);
          },
        );
      })
      .then((fn) => {
        if (live) unsubscribe = fn;
        else fn();
      })
      .catch((e) => setError(e.message));
    return () => {
      live = false;
      unsubscribe?.();
    };
  }, [joined]);
  const run = async (work: () => Promise<unknown>) => {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Connection failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  const enter = async (create: boolean) => {
    const result = await (create
      ? createRoom(name)
      : joinRoom(code.trim().toUpperCase(), name));
    await AsyncStorage.setItem(ROOM_KEY, result.code);
    setJoined(result.code);
  };
  return (
    <Page>
      <Heading
        title="The lounge."
        subtitle="Good company. Great hands."
        onBack={() => router.replace("/")}
      />
      {!cloudConfigured ? (
        <View style={ui.panel}>
          <Text style={[ui.title, { fontSize: 24 }]}>
            The lounge is warming up.
          </Text>
          <Text style={ui.body}>
            Private tables are currently unavailable. Your solo table is always
            open, even offline.
          </Text>
          <Text style={ui.body}>
            When the lounge opens, invite your friends with a private room code
            and take a seat together.
          </Text>
          <Button
            title="Play a solo table"
            onPress={() => router.replace("/")}
          />
        </View>
      ) : joined ? (
        <View style={ui.panel}>
          <Text style={ui.eyebrow}>YOUR PRIVATE TABLE</Text>
          <Text
            selectable
            style={[
              ui.title,
              { fontSize: 42, letterSpacing: 6, color: C.accentGold },
            ]}
          >
            {joined}
          </Text>
          <Text style={ui.body}>
            {connected
              ? "Room connected. Share this code with your friends."
              : "Connecting to your table…"}
          </Text>
          <Button
            secondary
            title="Share room code ↗"
            onPress={() =>
              void Share.share({
                message: `Join my fiveohtwo card table. Room code: ${joined}`,
              }).catch(() => {})
            }
          />
          {view?.members.map((m, i) => (
            <View key={m.id} style={ui.row}>
              <Text style={ui.body}>
                {i + 1}. {m.name}
                {m.id === uid ? " (you)" : ""}
              </Text>
              <Text style={ui.eyebrow}>
                {m.id === view.hostId ? "HOST" : "SEATED"}
              </Text>
            </View>
          ))}
          <Text style={[ui.body, { fontSize: 12 }]}>
            {view?.state
              ? "The game is underway. Rejoin with your hand and scores intact."
              : `${view?.members.length || 0} / 6 seated · At least 2 players to start.`}
          </Text>
          {view?.state ? (
            <Button
              disabled={busy || !connected}
              title="Return to the game →"
              onPress={() =>
                router.push({ pathname: "/game", params: { room: joined } })
              }
            />
          ) : (
            <Button
              disabled={
                busy ||
                !connected ||
                view?.hostId !== uid ||
                (view?.members.length ?? 0) < 2
              }
              title={
                view?.hostId === uid
                  ? "Start the match →"
                  : "Waiting for the host…"
              }
              onPress={() =>
                void run(async () => {
                  await startRoom(joined);
                  router.push({ pathname: "/game", params: { room: joined } });
                })
              }
            />
          )}
          <Button
            secondary
            disabled={busy}
            title={view?.state ? "Leave this match" : "Leave the room"}
            onPress={() =>
              void run(async () => {
                await leaveRoom(joined);
                await AsyncStorage.removeItem(ROOM_KEY);
                setJoined("");
                setView(null);
              })
            }
          />
          <Text style={[ui.body, { fontSize: 11 }]}>
            {view?.state
              ? "Leaving an active match forfeits your seat. If the host leaves, the table closes."
              : "Only the host can deal the first round."}
          </Text>
        </View>
      ) : (
        <View style={ui.panel}>
          <Text style={ui.eyebrow}>YOUR NAME</Text>
          <TextInput
            accessibilityLabel="Online player name"
            value={name}
            onChangeText={setName}
            maxLength={18}
            style={{
              backgroundColor: C.background,
              color: C.textPrimary,
              padding: 15,
              borderRadius: 12,
            }}
          />
          <Button
            disabled={busy || !name.trim()}
            title={busy ? "Connecting…" : "Create a private room"}
            onPress={() => void run(() => enter(true))}
          />
          <View
            style={{
              height: 1,
              backgroundColor: C.surfaceBorder,
              marginVertical: 8,
            }}
          />
          <Text style={ui.eyebrow}>HAVE AN INVITE?</Text>
          <TextInput
            accessibilityLabel="Six-letter room code"
            value={code}
            onChangeText={(v) =>
              setCode(v.replace(/[^A-Za-z]/g, "").toUpperCase())
            }
            placeholder="ROOM CODE"
            placeholderTextColor={C.textMuted}
            maxLength={6}
            autoCapitalize="characters"
            autoCorrect={false}
            style={{
              backgroundColor: C.background,
              color: C.accentGold,
              padding: 15,
              borderRadius: 12,
              fontSize: 21,
              letterSpacing: 5,
            }}
          />
          <Button
            secondary
            disabled={busy || code.length !== 6 || !name.trim()}
            title="Join your friends →"
            onPress={() => void run(() => enter(false))}
          />
        </View>
      )}
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ color: C.danger, marginVertical: 20, lineHeight: 22 }}
        >
          {error}
        </Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push("/rules")}
        style={{ paddingVertical: 22 }}
      >
        <Text style={ui.body}>Brush up on the rules ↗</Text>
      </Pressable>
    </Page>
  );
}
