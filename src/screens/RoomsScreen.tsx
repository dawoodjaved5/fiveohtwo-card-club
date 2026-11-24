import React, { useEffect, useRef, useState } from "react";
import {
  Pressable,
  Platform,
  Share,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useLocalSearchParams } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { Page, Heading, Button, Sheet, ui } from "../components/ui";
import { getUserId } from "../services/firebase";
import {
  createRoom,
  joinRoom,
  leaveRoom,
  onlineRoomsEnabled,
  roomAction,
  roomStorageKey,
  roomError,
  RoomView,
  setRoomReady,
  startRoom,
  watchRoom,
} from "../services/rooms";
import { COLORS as C } from "../constants/theme";
const ROOM_KEY = roomStorageKey;
function LobbyTable({ room, code }: { room: RoomView | null; code: string }) {
  const { width } = useWindowDimensions();
  const w = Math.min(520, width - 48);
  const h = 300;
  const seats = [
    { x: 0.5, y: 0.1 },
    { x: 0.86, y: 0.32 },
    { x: 0.86, y: 0.75 },
    { x: 0.5, y: 0.95 },
    { x: 0.14, y: 0.75 },
    { x: 0.14, y: 0.32 },
  ];
  return (
    <View
      style={{
        height: h + 30,
        width: w,
        alignSelf: "center",
        marginBottom: 20,
      }}
    >
      <LinearGradient
        colors={["#6F533C", "#352A21"]}
        style={{
          position: "absolute",
          left: w * 0.14,
          right: w * 0.14,
          top: 42,
          bottom: 28,
          borderRadius: 150,
          padding: 7,
        }}
      >
        <LinearGradient
          colors={["#245B4F", "#103A30"]}
          style={{
            flex: 1,
            borderRadius: 150,
            alignItems: "center",
            justifyContent: "center",
            gap: 10,
            borderWidth: 1,
            borderColor: "#C8BB922A",
          }}
        >
          <Text style={s.kicker}>YOUR PRIVATE TABLE</Text>
          <Text selectable style={s.roomCode}>
            {code}
          </Text>
          <Text style={s.tableNote}>
            {room?.members.length ?? 0} / 6 seats taken
          </Text>
        </LinearGradient>
      </LinearGradient>
      {seats.map((p, i) => {
        const member = room?.members[i];
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              left: p.x * w - 42,
              top: p.y * h - 22,
              width: 84,
              alignItems: "center",
            }}
          >
            <View
              style={[
                s.lobbyAvatar,
                !member && s.emptyAvatar,
                member?.ready && { borderColor: C.accentGold },
              ]}
            >
              <Text
                style={{
                  color: member ? "#E8D6A5" : "#688075",
                  fontWeight: "700",
                  fontSize: 13,
                }}
              >
                {member ? member.name.slice(0, 2).toUpperCase() : "+"}
              </Text>
            </View>
            <Text numberOfLines={1} style={s.memberName}>
              {member?.name ?? "Open seat"}
            </Text>
            {member && (
              <Text
                style={{
                  fontSize: 8,
                  letterSpacing: 0.4,
                  color: member.ready ? C.accentGold : C.textMuted,
                }}
              >
                {member.id === room?.hostId ? "HOST · " : ""}
                {member.ready ? "READY" : "GETTING READY"}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}
export function RoomsScreen() {
  const params = useLocalSearchParams<{ name?: string }>();
  const [name, setName] = useState(params.name || "You");
  const [code, setCode] = useState("");
  const [joined, setJoined] = useState("");
  const [view, setView] = useState<RoomView | null>(null);
  const [uid, setUid] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmLeave, setConfirmLeave] = useState(false);
  const wasWaiting = useRef(false);
  useEffect(() => {
    if (!onlineRoomsEnabled) return;
    void AsyncStorage.getItem(ROOM_KEY)
      .then((c) => {
        if (c) setJoined(c);
      })
      .catch(() => {});
  }, []);
  useEffect(() => {
    if (!joined || !onlineRoomsEnabled) return;
    let live = true;
    let unsubscribe: (() => void) | undefined;
    void getUserId()
      .then((id) => {
        if (live) setUid(id);
        return watchRoom(
          joined,
          (v) => {
            if (!live) return;
            setView(v);
            if (v && !v.fromCache) setError("");
            if (!v || v.closed) {
              setError(
                "This table has closed. There’s always room at a new one.",
              );
              setJoined("");
              wasWaiting.current = false;
              void AsyncStorage.removeItem(ROOM_KEY).catch(() => {});
              return;
            }
            if (v.state && wasWaiting.current) {
              wasWaiting.current = false;
              router.replace({ pathname: "/game", params: { room: joined } });
            } else if (!v.state) wasWaiting.current = true;
          },
          (e) => {
            if (live) setError(roomError(e));
          },
        );
      })
      .then((fn) => {
        if (live) unsubscribe = fn;
        else fn();
      })
      .catch((e) => {
        if (live) setError(roomError(e));
      });
    return () => {
      live = false;
      unsubscribe?.();
    };
  }, [joined]);
  const run = async (work: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(roomError(e));
    } finally {
      setBusy(false);
    }
  };
  const enter = async (create: boolean) => {
    const r = await (create
      ? createRoom(name)
      : joinRoom(code.trim().toUpperCase(), name));
    setView(null);
    setJoined(r.code);
    void AsyncStorage.setItem(ROOM_KEY, r.code).catch(() => {});
  };
  const me = view?.members.find((m) => m.id === uid);
  const connected = !!view && !view.fromCache;
  const allReady =
    !!view && view.members.length >= 2 && view.members.every((m) => m.ready);
  const isHost = view?.hostId === uid;
  return (
    <Page>
      <Heading
        title={joined ? "Your table." : "Bring your people."}
        subtitle={
          joined
            ? "A good hand starts with good company."
            : "A private game of 502. Just you and your friends."
        }
        onBack={() => router.replace("/")}
      />
      {!onlineRoomsEnabled ? (
        <View style={ui.panel}>
          <Text style={[ui.title, { fontSize: 27 }]}>
            The lounge is taking a break.
          </Text>
          <Text style={ui.body}>
            Private tables are unavailable right now. Solo games are ready
            whenever you are.
          </Text>
          <Button
            title="Play a solo hand"
            onPress={() => router.replace("/")}
          />
        </View>
      ) : joined ? (
        <>
          <LobbyTable room={view} code={joined} />
          <View
            style={[ui.row, { justifyContent: "center", marginBottom: 18 }]}
          >
            <View
              style={{
                height: 5,
                width: 5,
                borderRadius: 3,
                backgroundColor: connected ? C.success : C.warning,
              }}
            />
            <Text style={{ color: C.textSecondary, fontSize: 11 }}>
              {connected ? "Table connected" : "Reconnecting to your seat…"}
            </Text>
          </View>
          <Button
            secondary
            title="Share the table code ↗"
            onPress={() =>
              void Share.share({
                message: `Take a seat at my fiveohtwo table. Room code: ${joined}`,
              }).catch(() => {})
            }
          />
          <View style={{ gap: 12, marginTop: 14 }}>
            {!view?.state ? (
              <>
                <Text style={[ui.body, { fontSize: 13, textAlign: "center" }]}>
                  {allReady
                    ? "Everyone is ready. Time to deal."
                    : "Each player taps Ready before the host deals."}
                </Text>
                <Button
                  disabled={busy || !connected || !me}
                  secondary={!!me?.ready}
                  title={
                    me?.ready ? "✓ You’re ready · tap to change" : "I’m ready"
                  }
                  onPress={() =>
                    void run(() => setRoomReady(joined, !me?.ready))
                  }
                />
                {isHost ? (
                  <Button
                    disabled={busy || !connected || !allReady}
                    title={busy ? "Dealing…" : "Deal the first hand →"}
                    onPress={() => void run(() => startRoom(joined))}
                  />
                ) : (
                  <Text style={[s.tableNote, { textAlign: "center" }]}>
                    The host will deal when everyone is ready.
                  </Text>
                )}
              </>
            ) : (
              <>
                <Text style={[ui.body, { textAlign: "center", fontSize: 13 }]}>
                  {view.state.status === "game_over"
                    ? "The match is complete. Stay for another hand."
                    : "Your hand and scores are waiting at the table."}
                </Text>
                <Button
                  disabled={busy || !connected}
                  title={
                    view.state.status === "game_over"
                      ? "See the result →"
                      : "Return to your seat →"
                  }
                  onPress={() =>
                    router.replace({
                      pathname: "/game",
                      params: { room: joined },
                    })
                  }
                />
                {isHost && view.state.status === "game_over" && (
                  <Button
                    secondary
                    disabled={busy || !connected || view.members.length < 2}
                    title="Deal a rematch"
                    onPress={() =>
                      void run(async () => {
                        await roomAction(joined, view.version, {
                          type: "restart",
                        });
                        router.replace({
                          pathname: "/game",
                          params: { room: joined },
                        });
                      })
                    }
                  />
                )}
              </>
            )}
          </View>
          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => setConfirmLeave(true)}
            style={{ padding: 20, alignItems: "center" }}
          >
            <Text style={{ color: C.textMuted, fontSize: 12 }}>
              Leave this table
            </Text>
          </Pressable>
        </>
      ) : (
        <>
          <View style={s.nameRow}>
            <Text style={s.kicker}>YOUR TABLE NAME</Text>
            <TextInput
              accessibilityLabel="Online player name"
              value={name}
              onChangeText={setName}
              maxLength={18}
              style={s.nameInput}
            />
          </View>
          <View style={[ui.panel, { marginTop: 20 }]}>
            <Text style={[ui.title, { fontSize: 27 }]}>
              Make room for friends.
            </Text>
            <Text style={ui.body}>
              Open a table, send the code, and deal when everyone has taken a
              seat.
            </Text>
            <Button
              disabled={busy || !name.trim()}
              title={busy ? "Pulling up a chair…" : "Create a private table"}
              onPress={() => void run(() => enter(true))}
            />
          </View>
          <View style={{ alignItems: "center", marginVertical: 22 }}>
            <Text style={s.kicker}>OR TAKE A SEAT</Text>
          </View>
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
            style={s.codeInput}
          />
          <Button
            secondary
            disabled={busy || code.length !== 6 || !name.trim()}
            title="Join the table →"
            onPress={() => void run(() => enter(false))}
          />
        </>
      )}
      {!!error && (
        <Text
          accessibilityRole="alert"
          style={{ color: C.danger, lineHeight: 21, marginTop: 18 }}
        >
          {error}
        </Text>
      )}
      <Sheet
        visible={confirmLeave}
        onClose={() => setConfirmLeave(false)}
        title="Leave your seat?"
      >
        <Text style={ui.body}>
          {view?.state?.status === "playing"
            ? "Leaving forfeits your place in this match. The other players can carry on."
            : "You can join a new table whenever you like."}
          {isHost ? " Hosting passes to another seated player." : ""}
        </Text>
        <Button
          title="Stay at the table"
          onPress={() => setConfirmLeave(false)}
        />
        <Button
          secondary
          disabled={busy}
          title="Leave table"
          onPress={() =>
            void run(async () => {
              await leaveRoom(joined);
              await AsyncStorage.removeItem(ROOM_KEY);
              setConfirmLeave(false);
              setJoined("");
              setView(null);
              wasWaiting.current = false;
            })
          }
        />
      </Sheet>
    </Page>
  );
}
const s = StyleSheet.create({
  kicker: {
    color: C.accentGold,
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  roomCode: {
    fontFamily: Platform.select({
      ios: "Georgia",
      android: "serif",
      default: "Georgia",
    }),
    fontSize: 27,
    letterSpacing: 3,
    color: "#F2E8CC",
  },
  tableNote: { fontSize: 11, color: C.textSecondary },
  lobbyAvatar: {
    width: 37,
    height: 37,
    borderRadius: 22,
    borderWidth: 1.5,
    borderColor: C.surfaceBorder,
    backgroundColor: "#182F27",
    alignItems: "center",
    justifyContent: "center",
  },
  emptyAvatar: { borderStyle: "dashed", backgroundColor: C.background },
  memberName: {
    color: C.textPrimary,
    fontSize: 11,
    marginTop: 4,
    marginBottom: 2,
    maxWidth: 80,
  },
  nameRow: {
    borderBottomWidth: 1,
    borderColor: C.surfaceBorder,
    paddingBottom: 12,
    gap: 8,
  },
  nameInput: { fontSize: 19, color: C.textPrimary, paddingVertical: 8 },
  codeInput: {
    backgroundColor: C.surface,
    color: C.accentGold,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    borderRadius: 12,
    fontSize: 23,
    letterSpacing: 5,
    padding: 18,
    textAlign: "center",
    marginBottom: 12,
  },
});
