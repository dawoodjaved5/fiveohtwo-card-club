import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  BackHandler,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { TableScene } from "../components/TableScene";
import { Celebration } from "../components/Celebration";
import { Card, GameAction, GameState, Suit } from "../types/game";
import { applyAction, initNewMatch } from "../game/gameEngine";
import { isRestorableMatch } from "../game/validation";
import { decideBotMove } from "../game/botAI";
import {
  getPlayerStandings,
  getNextRoundStarter,
  isCardPlayable,
} from "../game/rules";
import {
  triggerCardPlayHaptic,
  triggerCardSelectHaptic,
  triggerRoundOverHaptic,
} from "../utils/haptics";
import { Button, Sheet, ui } from "../components/ui";
import { SuitPickerModal } from "../components/SuitPickerModal";
import { saveMatchToFirebase, getUserId } from "../services/firebase";
import { roomAction, RoomView, watchRoom, roomError } from "../services/rooms";
import { SESSION_KEY } from "./HomeScreen";
import { COLORS as C } from "../constants/theme";

export function GameScreen() {
  const params = useLocalSearchParams<{
    count?: string;
    name?: string;
    resume?: string;
    room?: string;
  }>();
  const [state, setState] = useState<GameState | null>(null);
  const [room, setRoom] = useState<RoomView | null>(null);
  const [uid, setUid] = useState("human_player");
  const [selected, setSelected] = useState<Card | null>(null);
  const [pickSuit, setPickSuit] = useState(false);
  const [panel, setPanel] = useState<
    "scores" | "log" | "menu" | "restart" | null
  >(null);
  const [focused, setFocused] = useState(false);
  const [active, setActive] = useState(AppState.currentState === "active");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saveStatus, setSaveStatus] = useState("");
  const saved = useRef(new Set<string>());
  const storageQueue = useRef(Promise.resolve());
  const [motion, setMotion] = useState(false);
  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      return () => setFocused(false);
    }, []),
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (s) =>
      setActive(s === "active"),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    let live = true;
    let unsubscribe: (() => void) | undefined;
    if (params.room) {
      void getUserId()
        .then((id) => {
          if (live) setUid(id);
          return watchRoom(
            params.room!,
            (view) => {
              if (!live) return;
              setRoom(view);
              if (view?.state) {
                setState(view.state);
                if (!view.fromCache) setError("");
              }
              if (!view || view.closed)
                setError(
                  "This room has closed. Return to the lounge to play again.",
                );
            },
            (e) => setError(roomError(e)),
          );
        })
        .then((fn) => {
          if (live) unsubscribe = fn;
          else fn();
        })
        .catch((e) => setError(roomError(e)));
    } else {
      void (async () => {
        let initial: GameState | null = null;
        if (!params.room) {
          try {
            const raw = await AsyncStorage.getItem(SESSION_KEY);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (isRestorableMatch(parsed)) initial = parsed;
              else if (live)
                setError(
                  "The saved table could not be restored. A fresh table is ready.",
                );
            }
          } catch {
            if (live)
              setError(
                "The saved table could not be restored. A new table is ready.",
              );
          }
        }
        if (!initial)
          initial = initNewMatch(
            Math.min(6, Math.max(2, Math.round(Number(params.count)) || 3)),
            params.name || "You",
          );
        if (live) setState(initial);
      })();
    }
    return () => {
      live = false;
      unsubscribe?.();
    };
  }, [params.room, params.resume, params.count, params.name]);
  useEffect(() => {
    if (!state || params.room) return;
    storageQueue.current = storageQueue.current
      .then(() => AsyncStorage.setItem(SESSION_KEY, JSON.stringify(state)))
      .catch(() =>
        setError(
          "Device storage is unavailable. Keep this table open to finish your match.",
        ),
      );
  }, [state, params.room]);
  useEffect(() => {
    if (
      !state ||
      params.room ||
      !focused ||
      !active ||
      panel ||
      motion ||
      state.status !== "playing" ||
      !state.players[state.currentPlayerIndex].isBot
    )
      return;
    const timer = setTimeout(
      () =>
        setState((prev) =>
          prev?.status === "playing"
            ? applyAction(prev, prev.currentPlayerIndex, decideBotMove(prev))
            : prev,
        ),
      900,
    );
    return () => clearTimeout(timer);
  }, [state, params.room, focused, active, panel, motion]);
  useEffect(() => {
    if (!state || state.status !== "game_over" || saved.current.has(state.id))
      return;
    saved.current.add(state.id);
    const standings = getPlayerStandings(state.players);
    const winner = standings[0];
    triggerRoundOverHaptic(winner.id === uid);
    // Save locally first; Cloudflare also keeps receipts for absent online players.
    void saveMatchToFirebase({
      id: state.id,
      date: state.completedAt ?? new Date().toISOString(),
      roundsPlayed: state.roundNumber,
      winner: { name: winner.name, score: winner.totalScore },
      players: standings.map((p) => ({
        name: p.name,
        isBot: p.isBot,
        isYou: p.id === uid,
        score: p.totalScore,
        rank: p.rank,
      })),
    })
      .then((ok) =>
        setSaveStatus(
          ok
            ? "Saved on device and synced to Firebase."
            : "Saved on this device.",
        ),
      )
      .catch(() => {
        saved.current.delete(state.id);
        setSaveStatus(
          "Could not save the result. Please keep this screen open and try again.",
        );
      });
  }, [state, params.room, uid]);
  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener("hardwareBackPress", () => {
        setPanel("menu");
        return true;
      });
      return () => sub.remove();
    }, []),
  );
  const act = async (action: GameAction) => {
    if (!state || busy) return;
    setError("");
    setSelected(null);
    triggerCardPlayHaptic();
    if (params.room) {
      setBusy(true);
      try {
        await roomAction(params.room, room?.version ?? 0, action);
      } catch (e) {
        setError(roomError(e));
      } finally {
        setBusy(false);
      }
    } else if (action.type === "restart") {
      setState(initNewMatch(state.players.length, state.players[0].name));
      setSaveStatus("");
    } else
      setState((prev) =>
        prev
          ? applyAction(
              prev,
              prev.players.findIndex((p) => p.id === uid),
              action,
            )
          : prev,
      );
  };
  if (!state)
    return (
      <SafeAreaView
        style={[ui.safe, { padding: 24, justifyContent: "center", gap: 20 }]}
      >
        <ActivityIndicator color={C.primary} />
        <Text style={ui.body}>{error || "Setting your table…"}</Text>
        {!!error && (
          <Button
            title="Back to the lounge"
            onPress={() => router.replace("/rooms")}
          />
        )}
      </SafeAreaView>
    );
  const me = state.players.find((p) => p.id === uid) ?? state.players[0];
  const myTurn =
    state.players[state.currentPlayerIndex].id === uid &&
    state.status === "playing" &&
    !room?.closed &&
    !(params.room && room?.fromCache) &&
    !motion &&
    !busy;
  const legal = (c: Card) =>
    isCardPlayable(
      c,
      state.discardPile.at(-1)!,
      state.activeSuit,
      state.pendingDrawCount,
      state.penalty,
    );
  const playable = me.hand.filter(legal).length;
  const status =
    params.room && room?.fromCache
      ? "Reconnecting… Your hand is safe."
      : motion
        ? "Cards on the table…"
        : params.room &&
            room?.members.find(
              (m) => m.id === state.players[state.currentPlayerIndex].id,
            )?.connected === false
          ? `${state.players[state.currentPlayerIndex].name} is reconnecting. Their seat is held.`
          : me.eliminated
            ? "You’re out this match. Stay to watch the final showdown."
            : myTurn
              ? state.penalty === "two"
                ? `Stack a 2 or draw ${state.pendingDrawCount}.`
                : state.penalty === "ace"
                  ? "Pass with an Ace or draw 5."
                  : state.penalty === "skip"
                    ? "Answer with an 8 or accept the skip."
                    : playable
                      ? "Your move. Pick a highlighted card."
                      : "No match? Draw one to end your turn."
              : `${state.players[state.currentPlayerIndex].name} ${params.room ? "is choosing a move" : "is thinking"}…`;
  const play = () => {
    if (!selected || !myTurn || !legal(selected)) return;
    if (selected.rank === "J") setPickSuit(true);
    else void act({ type: "play", cardId: selected.id });
  };
  const over = state.status !== "playing" && !motion;
  return (
    <SafeAreaView style={ui.safe}>
      <ScrollView
        contentContainerStyle={s.page}
        keyboardShouldPersistTaps="handled"
      >
        <View style={ui.row}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open table menu"
            onPress={() => setPanel("menu")}
            style={s.iconButton}
          >
            <Text style={s.icon}>☰</Text>
          </Pressable>
          <View style={{ alignItems: "center", gap: 4 }}>
            <Text style={ui.eyebrow}>
              {params.room ? `ROOM ${params.room}` : "THE SOLO TABLE"}
            </Text>
            <Text style={s.round}>
              Round {state.roundNumber.toString().padStart(2, "0")}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Show scoreboard"
            onPress={() => setPanel("scores")}
            style={s.iconButton}
          >
            <Text style={s.icon}>≡</Text>
          </Pressable>
        </View>
        <TableScene
          state={state}
          meId={uid}
          selected={selected}
          myTurn={myTurn}
          status={status}
          legal={legal}
          onSelect={(card) => {
            triggerCardSelectHaptic();
            setSelected(selected?.id === card.id ? null : card);
          }}
          onDraw={() => void act({ type: "draw" })}
          onMotion={setMotion}
        />
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{ color: C.danger, paddingVertical: 8 }}
          >
            {error}
          </Text>
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show move history"
          onPress={() => setPanel("log")}
          style={{ paddingVertical: 9 }}
        >
          <Text
            numberOfLines={1}
            style={{ fontSize: 10, color: C.textMuted, textAlign: "center" }}
          >
            {state.statusMessage} ↗
          </Text>
        </Pressable>
      </ScrollView>
      <View style={[ui.row, s.actionBar]}>
        <View style={{ flex: 1 }}>
          <Button
            secondary
            subtitle={
              state.penalty === "skip" ? "No cards drawn" : "Ends your turn"
            }
            disabled={!myTurn}
            title={
              state.penalty === "skip"
                ? "Accept skip"
                : `Draw ${state.pendingDrawCount || 1}`
            }
            onPress={() => void act({ type: "draw" })}
          />
        </View>
        <View style={{ flex: 1.4 }}>
          <Button
            disabled={!myTurn || !selected}
            subtitle={
              busy
                ? "Confirming your move"
                : !myTurn
                  ? "Wait for your turn"
                  : selected?.rank === "J"
                    ? "Choose the next suit"
                    : selected
                      ? "Send to the table"
                      : "Select a gold PLAY card"
            }
            title={
              busy
                ? "Sending…"
                : selected
                  ? "Play this card  ↑"
                  : "Choose a card"
            }
            onPress={play}
          />
        </View>
      </View>
      <SuitPickerModal
        visible={pickSuit}
        onCancel={() => setPickSuit(false)}
        onSelectSuit={(suit: Suit) => {
          setPickSuit(false);
          if (selected) void act({ type: "play", cardId: selected.id, suit });
        }}
      />
      <Sheet
        visible={!!panel}
        onClose={() => setPanel(null)}
        title={
          panel === "scores"
            ? "The standings"
            : panel === "log"
              ? "At the table"
              : panel === "restart"
                ? "A fresh deal?"
                : "Your table"
        }
      >
        {panel === "scores" && (
          <>
            <Text style={ui.body}>
              Lower is better. At 502 points you’re out, except the round
              winner. If everyone reaches 502 together, the lowest total wins.
            </Text>
            {getPlayerStandings(state.players).map((p) => (
              <View key={p.id} style={ui.panel}>
                <View style={ui.row}>
                  <Text style={{ color: C.textPrimary, fontWeight: "700" }}>
                    {p.rank}. {p.name}
                  </Text>
                  <Text
                    style={{
                      color: p.eliminated ? C.danger : C.accentGold,
                      fontWeight: "800",
                    }}
                  >
                    {p.totalScore} pts
                  </Text>
                </View>
                <View style={s.progress}>
                  <View
                    style={{
                      height: 4,
                      width: `${Math.min(100, (p.totalScore / 502) * 100)}%`,
                      backgroundColor: p.eliminated ? C.danger : C.primary,
                    }}
                  />
                </View>
                <Text style={s.seatDetail}>
                  {p.eliminated
                    ? "ELIMINATED"
                    : `${p.hand.length} cards${state.roundHistory.length ? ` · +${state.roundHistory.at(-1)?.scores.find((score) => score.id === p.id)?.points ?? 0} last round` : ""}`}
                </Text>
              </View>
            ))}
            {!!state.roundHistory.length && (
              <>
                <Text style={ui.eyebrow}>ROUND BY ROUND</Text>
                <ScrollView horizontal>
                  <View style={{ gap: 10 }}>
                    {state.roundHistory.map((round) => (
                      <View
                        key={round.round}
                        style={[ui.row, { justifyContent: "flex-start" }]}
                      >
                        <Text style={[ui.eyebrow, { width: 40 }]}>
                          R{round.round}
                        </Text>
                        {round.scores.map((score) => (
                          <View key={score.id} style={{ width: 76, gap: 3 }}>
                            <Text numberOfLines={1} style={s.seatDetail}>
                              {
                                state.players.find((p) => p.id === score.id)
                                  ?.name
                              }
                            </Text>
                            <Text
                              style={{
                                color:
                                  score.id === round.winnerId
                                    ? C.primary
                                    : C.textPrimary,
                                fontWeight: "700",
                              }}
                            >
                              +{score.points}
                            </Text>
                          </View>
                        ))}
                      </View>
                    ))}
                  </View>
                </ScrollView>
              </>
            )}
          </>
        )}
        {panel === "log" &&
          [...state.events].reverse().map((e, i) => (
            <Text key={i} style={ui.body}>
              {e}
            </Text>
          ))}
        {panel === "menu" && (
          <>
            <Text style={ui.body}>
              {params.room
                ? "Your online table continues while you’re away."
                : "Your solo table is saved. Take a breather and return whenever you like."}
            </Text>
            <Button title="Keep playing" onPress={() => setPanel(null)} />
            <Button
              secondary
              title="How to play"
              onPress={() => {
                setPanel(null);
                router.push("/rules");
              }}
            />
            {!params.room && (
              <Button
                secondary
                title="Restart match"
                onPress={() => setPanel("restart")}
              />
            )}
            <Button
              secondary
              title="Return to the lounge"
              onPress={() => router.replace(params.room ? "/rooms" : "/")}
            />
          </>
        )}
        {panel === "restart" && (
          <>
            <Text style={ui.body}>
              This replaces your current solo match and resets every score to
              zero.
            </Text>
            <Button
              title="Shuffle & restart"
              onPress={() => {
                setPanel(null);
                void act({ type: "restart" });
              }}
            />
            <Button
              secondary
              title="Keep this match"
              onPress={() => setPanel(null)}
            />
          </>
        )}
        {(panel === "scores" || panel === "log") && (
          <Button
            secondary
            title="Back to play"
            onPress={() => setPanel(null)}
          />
        )}
      </Sheet>
      {over && (
        <Sheet
          visible={!panel}
          onClose={() => {}}
          title={
            state.status === "game_over"
              ? `${state.winner?.name} takes the crown.`
              : `${state.winner?.name} wins round ${state.roundNumber}.`
          }
        >
          {state.status === "game_over" && <Celebration />}
          <Text style={ui.body}>{state.statusMessage}</Text>
          {getPlayerStandings(state.players).map((p) => (
            <View key={p.id} style={ui.row}>
              <Text
                style={[
                  ui.body,
                  {
                    flex: 1,
                    color:
                      p.id === state.winner?.id ? C.primary : C.textSecondary,
                  },
                ]}
              >
                {p.name}
                {p.eliminated ? " · OUT" : ""}
              </Text>
              <Text style={{ color: C.textSecondary, fontSize: 12 }}>
                +{p.roundPenalty}
              </Text>
              <Text
                style={{
                  color: C.accentGold,
                  fontWeight: "800",
                  minWidth: 58,
                  textAlign: "right",
                }}
              >
                {p.totalScore} pts
              </Text>
            </View>
          ))}
          {state.status === "round_over" && (
            <Text style={ui.body}>
              {getNextRoundStarter(state.players, state.winner?.id)?.name} leads
              next — fewest points this round (
              {
                getNextRoundStarter(state.players, state.winner?.id)
                  ?.roundPenalty
              }
              ).
            </Text>
          )}
          {state.status === "round_over" ? (
            <Button
              disabled={busy || (!!params.room && room?.hostId !== uid)}
              title={
                params.room && room?.hostId !== uid
                  ? "Waiting for the host…"
                  : me.eliminated
                    ? "Watch the next round →"
                    : "Next round  →"
              }
              onPress={() => void act({ type: "next" })}
            />
          ) : (
            <>
              <Text style={[ui.body, { fontSize: 12 }]}>
                {saveStatus || "Saving your result…"}
              </Text>
              {(!params.room || room?.hostId === uid) && (
                <Button
                  disabled={
                    !!params.room && ((room?.members.length ?? 0) < 2 || busy)
                  }
                  title={
                    params.room && (room?.members.length ?? 0) < 2
                      ? "Two players needed for a rematch"
                      : "Deal a rematch  ↻"
                  }
                  onPress={() => void act({ type: "restart" })}
                />
              )}
            </>
          )}
          <Button
            secondary
            title="Back to the lounge"
            onPress={() => router.replace(params.room ? "/rooms" : "/")}
          />
        </Sheet>
      )}
    </SafeAreaView>
  );
}
const s = StyleSheet.create({
  actionBar: {
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#334C3D",
    backgroundColor: C.background,
  },
  page: {
    padding: 14,
    paddingBottom: 28,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    flexGrow: 1,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: "#152B25",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  icon: { fontSize: 23, color: C.textSecondary },
  round: { fontSize: 20, color: C.textPrimary, fontWeight: "800" },
  seatDetail: { fontSize: 10, color: C.textSecondary },
  progress: {
    height: 4,
    borderRadius: 4,
    backgroundColor: C.background,
    overflow: "hidden",
  },
});
