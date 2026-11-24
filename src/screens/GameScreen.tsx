import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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
import { LinearGradient } from "expo-linear-gradient";
import { Celebration } from "../components/Celebration";
import { Card, GameAction, GameState, Suit } from "../types/game";
import { applyAction, initNewMatch } from "../game/gameEngine";
import { isRestorableMatch } from "../game/validation";
import { decideBotMove } from "../game/botAI";
import { getPlayerStandings, isCardPlayable } from "../game/rules";
import { getCardPenalty, getSuitName, getSuitSymbol } from "../utils/deck";
import {
  triggerCardPlayHaptic,
  triggerCardSelectHaptic,
  triggerRoundOverHaptic,
} from "../utils/haptics";
import { CardComponent } from "../components/CardComponent";
import { Button, Sheet, ui } from "../components/ui";
import { SuitPickerModal } from "../components/SuitPickerModal";
import { saveMatchToFirebase, getUserId } from "../services/firebase";
import { roomAction, RoomView, watchRoom } from "../services/rooms";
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
  const [deal] = useState(() => new Animated.Value(1));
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
              if (view?.state) setState(view.state);
              if (!view || view.closed)
                setError(
                  "This room has closed. Return to the lounge to play again.",
                );
            },
            (e) => setError(e.message),
          );
        })
        .then((fn) => {
          if (live) unsubscribe = fn;
          else fn();
        })
        .catch((e) => setError(e.message));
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
  }, [state, params.room, focused, active, panel]);
  const topCardId = state?.discardPile.at(-1)?.id;
  useEffect(() => {
    deal.setValue(0);
    Animated.timing(deal, {
      toValue: 1,
      duration: 250,
      useNativeDriver: true,
    }).start();
  }, [topCardId, state?.roundNumber, deal]);
  useEffect(() => {
    if (!state || state.status !== "game_over" || saved.current.has(state.id))
      return;
    saved.current.add(state.id);
    const standings = getPlayerStandings(state.players);
    const winner = standings[0];
    triggerRoundOverHaptic(winner.id === uid);
    // Online matches are recorded by the room server for every participant.
    if (params.room) return;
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
        setError(
          e instanceof Error ? e.message : "Move failed. Please try again.",
        );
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
  const hand = [...me.hand].sort(
    (a, b) =>
      Number(legal(b)) - Number(legal(a)) ||
      a.suit.localeCompare(b.suit) ||
      getCardPenalty(b) - getCardPenalty(a),
  );
  const status = me.eliminated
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
  const over = state.status !== "playing";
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
        <View style={s.opponents}>
          {state.players
            .filter((p) => p.id !== uid)
            .map((p) => (
              <View
                key={p.id}
                style={[
                  s.seat,
                  state.players[state.currentPlayerIndex].id === p.id &&
                    !over &&
                    s.activeSeat,
                  p.eliminated && { opacity: 0.4 },
                ]}
              >
                <View style={s.avatar}>
                  <Text style={{ color: C.accentGold, fontSize: 22 }}>
                    {p.avatar}
                  </Text>
                </View>
                <View style={{ flex: 1, gap: 3 }}>
                  <Text numberOfLines={1} style={s.seatName}>
                    {p.name}
                  </Text>
                  <Text style={s.seatDetail}>
                    {p.eliminated ? "OUT" : `${p.hand.length} cards`} ·{" "}
                    {p.totalScore} pts
                  </Text>
                </View>
                {!p.eliminated && p.hand.length === 1 && (
                  <Text style={{ color: C.accentGold, fontSize: 10 }}>
                    LAST!
                  </Text>
                )}
              </View>
            ))}
        </View>
        <LinearGradient
          colors={["#1B5140", "#10392F", "#0D3028"]}
          style={s.table}
        >
          <View style={s.innerTable}>
            <View style={ui.row}>
              <Text style={s.tableLabel}>
                FIVE<Text style={{ color: C.accentGold }}>OHTWO</Text> · CARD
                CLUB
              </Text>
              <Text style={s.tableLabel}>↻</Text>
            </View>
            <View style={s.piles}>
              <View style={{ alignItems: "center", gap: 12 }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    state.penalty === "skip" ? "Accept skip" : "Draw cards"
                  }
                  disabled={!myTurn}
                  onPress={() => void act({ type: "draw" })}
                  style={{ transform: [{ rotate: "-7deg" }] }}
                >
                  <CardComponent isFaceDown size="lg" />
                </Pressable>
                <Text style={s.pileLabel}>{state.deck.length} IN THE DECK</Text>
              </View>
              <Text style={{ color: "#FFFFFF30", fontSize: 22 }}>→</Text>
              <Animated.View
                style={{
                  alignItems: "center",
                  gap: 12,
                  opacity: deal,
                  transform: [
                    {
                      translateY: deal.interpolate({
                        inputRange: [0, 1],
                        outputRange: [-12, 0],
                      }),
                    },
                    { rotate: "6deg" },
                  ],
                }}
              >
                <CardComponent card={state.discardPile.at(-1)} size="lg" />
                <Text style={s.pileLabel}>TOP CARD</Text>
              </Animated.View>
            </View>
            <View style={s.suitBadge}>
              <Text style={{ color: C.accentGold, fontWeight: "800" }}>
                {getSuitSymbol(state.activeSuit)}{" "}
                {getSuitName(state.activeSuit).toUpperCase()}
              </Text>
              {state.penalty && (
                <Text
                  style={{ color: C.danger, fontWeight: "800", fontSize: 12 }}
                >
                  {" "}
                  {state.penalty === "skip"
                    ? "SKIP PENDING"
                    : `+${state.pendingDrawCount} PENDING`}
                </Text>
              )}
            </View>
          </View>
        </LinearGradient>
        <View style={[s.turnBanner, myTurn && { borderColor: C.primary }]}>
          <View
            style={[
              s.dot,
              { backgroundColor: myTurn ? C.primary : C.accentGold },
            ]}
          />
          <Text
            accessibilityLiveRegion="polite"
            style={{
              color: myTurn ? C.primary : C.textSecondary,
              fontSize: 13,
              fontWeight: "600",
              flex: 1,
            }}
          >
            {status}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show move history"
          onPress={() => setPanel("log")}
          style={{ paddingVertical: 10 }}
        >
          <Text
            numberOfLines={2}
            style={[ui.body, { fontSize: 11, lineHeight: 17 }]}
          >
            {state.statusMessage} ↗
          </Text>
        </Pressable>
        {!!error && (
          <Text
            accessibilityRole="alert"
            style={{ color: C.danger, marginBottom: 10, fontSize: 13 }}
          >
            {error}
          </Text>
        )}
        <View style={[ui.row, { marginTop: 4 }]}>
          <Text style={ui.eyebrow}>
            {me.name.toUpperCase()}’S HAND{" "}
            <Text style={{ color: C.textPrimary }}>· {me.hand.length}</Text>
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setPanel("scores")}
          >
            <Text
              style={{ color: C.accentGold, fontSize: 12, fontWeight: "700" }}
            >
              {me.totalScore} / 502 pts
            </Text>
          </Pressable>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator
          contentContainerStyle={s.hand}
          style={{ flexGrow: 0 }}
        >
          {hand.map((card) => (
            <View key={card.id} style={{ marginRight: 9 }}>
              <CardComponent
                card={card}
                size="lg"
                isPlayable={myTurn && legal(card)}
                isSelected={selected?.id === card.id}
                disabled={!myTurn || !legal(card)}
                onPress={() => {
                  triggerCardSelectHaptic();
                  setSelected(selected?.id === card.id ? null : card);
                }}
              />
            </View>
          ))}
        </ScrollView>
        <Text style={s.hint}>
          {selected
            ? `${selected.rank}${getSuitSymbol(selected.suit)} · ${getCardPenalty(selected)} penalty points${selected.rank === "7" && selected.suit === "hearts" ? " · Ends the round!" : ""}`
            : me.eliminated
              ? "Your next chance is a new match."
              : "Swipe your hand to see every card · play one card per turn"}
        </Text>
        <View style={[ui.row, { marginTop: 15 }]}>
          <View style={{ flex: 1 }}>
            <Button
              secondary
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
      </ScrollView>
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
              Lower is better. At 502 points you’re out, unless you just won the
              round.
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
          <Text style={ui.body}>
            {state.status === "game_over"
              ? "The last player standing. Well played."
              : state.statusMessage}
          </Text>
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
                {params.room
                  ? "Result saved to your cloud scorebook."
                  : saveStatus || "Saving your result…"}
              </Text>
              {!params.room && (
                <Button
                  title="Play again  ↻"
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
  page: {
    padding: 18,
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
    backgroundColor: C.surface,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  icon: { fontSize: 23, color: C.textSecondary },
  round: { fontSize: 20, color: C.textPrimary, fontWeight: "800" },
  opponents: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    marginVertical: 18,
  },
  seat: {
    flexGrow: 1,
    flexBasis: "30%",
    minWidth: 95,
    flexDirection: "row",
    alignItems: "center",
    padding: 9,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    backgroundColor: C.surface,
    gap: 7,
  },
  activeSeat: { borderColor: C.accentGold, backgroundColor: "#243F2E" },
  avatar: {
    width: 30,
    height: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  seatName: { fontSize: 12, color: C.textPrimary, fontWeight: "700" },
  seatDetail: { fontSize: 10, color: C.textSecondary },
  table: {
    borderRadius: 36,
    padding: 10,
    borderWidth: 2,
    borderColor: "#315B46",
    minHeight: 270,
    justifyContent: "center",
    flex: 1,
  },
  innerTable: {
    borderWidth: 1,
    borderColor: "#8BA87835",
    borderRadius: 27,
    padding: 17,
    flex: 1,
    justifyContent: "space-between",
    gap: 22,
  },
  tableLabel: {
    fontSize: 8,
    letterSpacing: 1.6,
    fontWeight: "800",
    color: "#B8C6AB80",
  },
  piles: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 24,
    paddingTop: 8,
  },
  pileLabel: {
    color: "#B5CBB7",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1,
  },
  suitBadge: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignSelf: "center",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#06271E",
    borderRadius: 20,
    paddingVertical: 9,
    paddingHorizontal: 15,
  },
  turnBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    borderRadius: 13,
    padding: 13,
    marginTop: 15,
    backgroundColor: C.surface,
  },
  dot: { height: 6, width: 6, borderRadius: 3 },
  hand: { paddingTop: 24, paddingBottom: 12, paddingHorizontal: 3 },
  hint: {
    fontSize: 10,
    color: C.textMuted,
    textAlign: "center",
    lineHeight: 16,
  },
  progress: {
    height: 4,
    borderRadius: 4,
    backgroundColor: C.background,
    overflow: "hidden",
  },
});
