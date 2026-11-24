import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Card, GameState, Player } from "../types/game";
import { CardComponent } from "./CardComponent";
import { COLORS as C } from "../constants/theme";
import { getSuitName, getSuitSymbol } from "../utils/deck";
import {
  CardTravel,
  cardTravels,
  seatPositions,
  sortHand,
  tableSeats,
} from "../game/tablePresentation";

type Point = { x: number; y: number };
type Flight = CardTravel & { from: Point; to: Point };
interface Props {
  state: GameState;
  meId: string;
  selected: Card | null;
  myTurn: boolean;
  status: string;
  legal: (c: Card) => boolean;
  onSelect: (c: Card) => void;
  onDraw: () => void;
  onMotion: (moving: boolean) => void;
}
function FlyingCard({
  travel,
  from,
  to,
  reduced,
  onDone,
}: {
  travel: CardTravel;
  from: Point;
  to: Point;
  reduced: boolean;
  onDone: () => void;
}) {
  const [progress] = useState(() => new Animated.Value(0));
  const completion = useRef(onDone);
  useEffect(() => {
    completion.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const animation = Animated.sequence([
      Animated.delay(reduced ? 0 : travel.delay),
      Animated.timing(progress, {
        toValue: 1,
        duration: reduced ? 1 : travel.kind === "play" ? 430 : 350,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== "web",
      }),
    ]);
    animation.start(({ finished }) => {
      if (finished) completion.current();
    });
    return () => animation.stop();
  }, [progress, travel, from, to, reduced]);
  return (
    <Animated.View
      pointerEvents="none"
      aria-hidden={true}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        position: "absolute",
        left: 0,
        top: 0,
        zIndex: 100,
        opacity: progress.interpolate({
          inputRange: [0, 0.03, 0.94, 1],
          outputRange: [0, 1, 1, 0],
        }),
        transform: [
          {
            translateX: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [from.x - 31, to.x - 31],
            }),
          },
          {
            translateY: progress.interpolate({
              inputRange: [0, 0.48, 1],
              outputRange: [from.y - 46, (from.y + to.y) / 2 - 44, to.y - 46],
            }),
          },
          {
            rotate: progress.interpolate({
              inputRange: [0, 1],
              outputRange: [
                travel.kind === "play" ? "-18deg" : "-7deg",
                travel.kind === "play" ? "9deg" : "12deg",
              ],
            }),
          },
          {
            scale: progress.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: [0.8, 1.08, 1],
            }),
          },
        ],
      }}
    >
      <CardComponent
        card={travel.card}
        isFaceDown={travel.kind !== "play"}
        size="md"
      />
    </Animated.View>
  );
}
function Seat({
  player,
  active,
  self = false,
}: {
  player: Player;
  active: boolean;
  self?: boolean;
}) {
  return (
    <View style={[styles.seat, player.eliminated && { opacity: 0.42 }]}>
      <View style={[styles.portraitRing, active && styles.activeRing]}>
        <View
          style={[
            styles.portrait,
            { backgroundColor: self ? "#E4D1A5" : "#263C3A" },
          ]}
        >
          <Text
            style={[styles.initial, { color: self ? "#2B3228" : "#E5DBC3" }]}
          >
            {player.name
              .split(/\s+/)
              .map((part) => part[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </Text>
        </View>
        {active && <View style={styles.turnDot} />}
      </View>
      <Text
        numberOfLines={1}
        style={[styles.seatName, active && { color: C.accentGold }]}
      >
        {self ? "You" : player.name}
      </Text>
      <Text style={styles.seatScore}>
        {player.eliminated ? "OUT" : `${player.totalScore} pts`}
      </Text>
      {!self && !player.eliminated && (
        <View style={styles.miniHand}>
          {Array.from({ length: Math.min(player.hand.length, 3) }, (_, i) => (
            <View
              key={i}
              style={[
                styles.miniCard,
                {
                  transform: [{ rotate: `${(i - 1) * 12}deg` }],
                  marginLeft: i ? -9 : 0,
                },
              ]}
            />
          ))}
          <View
            style={[
              styles.count,
              player.hand.length === 1 && { backgroundColor: "#E6C778" },
            ]}
          >
            <Text
              style={{
                fontSize: 9,
                fontWeight: "800",
                color: player.hand.length === 1 ? "#162B25" : "#E5DBC3",
              }}
            >
              {player.hand.length === 1 ? "LAST" : player.hand.length}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
export function TableScene({
  state,
  meId,
  selected,
  myTurn,
  status,
  legal,
  onSelect,
  onDraw,
  onMotion,
}: Props) {
  const { height: screenHeight, width: screenWidth } = useWindowDimensions();
  const width = Math.min(584, screenWidth - 28);
  const arenaHeight = Math.min(440, Math.max(330, screenHeight * 0.43));
  const opponents = tableSeats(state.players, meId);
  const positions = seatPositions(opponents.length);
  const me = state.players.find((p) => p.id === meId) ?? state.players[0];
  const hand = sortHand(me.hand);
  const [travels, setTravels] = useState<Flight[]>([]);
  const [reduced, setReduced] = useState(false);
  const previous = useRef<GameState | null>(null);
  const scrollX = useRef(0);
  const callbacks = useRef({ onMotion });
  useEffect(() => {
    callbacks.current = { onMotion };
  }, [onMotion]);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduced);
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduced,
    );
    return () => sub.remove();
  }, []);
  const fanStep =
    hand.length <= 9
      ? Math.min(42, (width - 80) / Math.max(1, hand.length - 1))
      : 35;
  const fanWidth = Math.max(width, 78 + (hand.length - 1) * fanStep + 24);
  const startX =
    hand.length <= 9 ? (width - (78 + (hand.length - 1) * fanStep)) / 2 : 12;
  const deck = { x: width / 2 - 43, y: arenaHeight * 0.48 };
  const discard = { x: width / 2 + 43, y: arenaHeight * 0.48 };
  useEffect(() => {
    const before = previous.current;
    previous.current = state;
    const moves = cardTravels(before, state);
    if (!moves.length) return;
    const seats = tableSeats(state.players, meId);
    const layout = seatPositions(seats.length);
    const anchor = (id: string): Point => {
      if (id === meId) return { x: width / 2, y: arenaHeight + 155 };
      const i = seats.findIndex((p) => p.id === id);
      return {
        x: (layout[i]?.x ?? 0.5) * width,
        y: (layout[i]?.y ?? 0.15) * arenaHeight + 24,
      };
    };
    const flights = moves.map((t) => {
      let start = anchor(t.playerId);
      if (t.kind === "play" && t.playerId === meId && before) {
        const oldHand = sortHand(
          before.players.find((p) => p.id === meId)?.hand ?? [],
        );
        const i = oldHand.findIndex((c) => c.id === t.card?.id);
        const step =
          oldHand.length <= 9
            ? Math.min(42, (width - 80) / Math.max(1, oldHand.length - 1))
            : 35;
        const left =
          oldHand.length <= 9
            ? (width - (78 + (oldHand.length - 1) * step)) / 2
            : 12;
        if (i >= 0)
          start = {
            x: Math.max(
              38,
              Math.min(width - 38, left + i * step + 39 - scrollX.current),
            ),
            y: arenaHeight + 155,
          };
      }
      return {
        ...t,
        from:
          t.kind === "play"
            ? start
            : { x: width / 2 - 43, y: arenaHeight * 0.48 },
        to:
          t.kind === "play"
            ? { x: width / 2 + 43, y: arenaHeight * 0.48 }
            : anchor(t.playerId),
      };
    });
    const timer = setTimeout(() => setTravels(flights), 0);
    return () => clearTimeout(timer);
  }, [state, meId, width, arenaHeight]);
  useEffect(() => {
    callbacks.current.onMotion(travels.length > 0);
  }, [travels.length]);
  useEffect(() => () => callbacks.current.onMotion(false), []);
  const selectionHint = selected
    ? selected.rank === "7" && selected.suit === "hearts"
      ? "7♥ ends the round · cards left in your hand still score"
      : selected.rank === "A" && selected.suit === "spades"
        ? "A♠ · next player draws five or passes with an Ace"
        : selected.rank === "2"
          ? `${selected.rank}${getSuitSymbol(selected.suit)} · add two to the draw attack`
          : selected.rank === "8"
            ? `${selected.rank}${getSuitSymbol(selected.suit)} · pass a skip to the next player`
            : selected.rank === "J"
              ? "Wild Jack · choose the next suit"
              : `${selected.rank}${getSuitSymbol(selected.suit)} selected · tap Play to send it`
    : null;
  const discardMoving = travels.some((t) => t.kind === "play");
  const finish = (key: string) =>
    setTravels((old) => old.filter((t) => t.key !== key));
  return (
    <View style={{ width, alignSelf: "center" }}>
      <View style={{ height: arenaHeight }}>
        <View
          pointerEvents="none"
          style={[
            styles.tableShadow,
            {
              left: width * 0.09,
              right: width * 0.09,
              top: arenaHeight * 0.15,
              bottom: 24,
            },
          ]}
        />
        <LinearGradient
          colors={["#715540", "#382C24", "#78604A"]}
          style={[
            styles.rail,
            {
              left: width * 0.085,
              right: width * 0.085,
              top: arenaHeight * 0.15,
              bottom: 25,
            },
          ]}
        >
          <LinearGradient
            colors={["#245B50", "#16463D", "#0E342F"]}
            style={styles.felt}
          >
            <View style={styles.stitch} />
            <View style={styles.feltGrain}>
              {Array.from({ length: 17 }, (_, i) => (
                <View
                  key={i}
                  style={{
                    height: 1,
                    backgroundColor: "#FFFFFF03",
                    marginTop: 15,
                  }}
                />
              ))}
            </View>
          </LinearGradient>
        </LinearGradient>
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: arenaHeight * 0.26,
            alignSelf: "center",
            alignItems: "center",
            gap: 4,
          }}
        >
          <Text style={styles.tableMark}>FIVE O H TWO</Text>
          <View
            style={{ width: 28, height: 1, backgroundColor: "#D3BD832A" }}
          />
        </View>
        {opponents.map((p, i) => (
          <View
            key={p.id}
            style={{
              position: "absolute",
              left: positions[i].x * width - 43,
              top: positions[i].y * arenaHeight - 30,
              width: 86,
              zIndex: 5,
            }}
          >
            <Seat
              player={p}
              active={
                state.status === "playing" &&
                state.players[state.currentPlayerIndex].id === p.id
              }
            />
          </View>
        ))}
        <View
          style={{
            position: "absolute",
            left: deck.x - 31,
            top: deck.y - 46,
            alignItems: "center",
          }}
        >
          <View
            style={[
              styles.deckUnder,
              {
                transform: [
                  { rotate: "-12deg" },
                  { translateX: -3 },
                  { translateY: 3 },
                ],
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              state.penalty === "skip" ? "Accept skip" : "Draw cards"
            }
            disabled={!myTurn}
            onPress={onDraw}
            style={{ transform: [{ rotate: "-7deg" }] }}
          >
            <CardComponent isFaceDown size="md" />
          </Pressable>
          <Text style={styles.pileLabel}>{state.deck.length} LEFT</Text>
        </View>
        <View
          style={{
            position: "absolute",
            left: discard.x - 31,
            top: discard.y - 46,
            transform: [{ rotate: "9deg" }],
          }}
        >
          {state.discardPile.length > 1 && (
            <View
              style={{
                position: "absolute",
                transform: [
                  { rotate: "-13deg" },
                  { translateX: -3 },
                  { translateY: 3 },
                ],
              }}
            >
              <CardComponent card={state.discardPile.at(-2)} size="md" />
            </View>
          )}
          <View style={{ opacity: discardMoving ? 0 : 1 }}>
            <CardComponent card={state.discardPile.at(-1)} size="md" />
          </View>
        </View>
        <View
          style={{
            position: "absolute",
            alignSelf: "center",
            top: arenaHeight * 0.68,
            alignItems: "center",
            gap: 5,
          }}
        >
          <Text style={styles.activeSuit}>
            {getSuitSymbol(state.activeSuit)}{" "}
            <Text style={{ fontSize: 10, letterSpacing: 1 }}>
              {getSuitName(state.activeSuit).toUpperCase()}
            </Text>
          </Text>
          {state.penalty && (
            <Text style={styles.penalty}>
              {state.penalty === "skip"
                ? "ANSWER 8 / SKIP"
                : `DRAW ${state.pendingDrawCount} / ${state.penalty === "ace" ? "PASS AN ACE" : "STACK A 2"}`}
            </Text>
          )}
        </View>
        <View
          style={{
            position: "absolute",
            left: width / 2 - 43,
            bottom: -10,
            width: 86,
            zIndex: 6,
          }}
        >
          <Seat player={me} active={myTurn} self />
        </View>
      </View>
      <View style={styles.turnPrompt}>
        <View
          style={[
            styles.promptDot,
            { backgroundColor: myTurn ? C.accentGold : "#627F73" },
          ]}
        />
        <Text accessibilityLiveRegion="polite" style={styles.promptText}>
          {status}
        </Text>
      </View>
      <View style={styles.handHeading}>
        <Text style={styles.handLabel}>
          YOUR HAND{" "}
          <Text style={{ color: C.textSecondary }}> / {hand.length}</Text>
        </Text>
        <Text style={styles.handLabel}>
          <Text
            style={{ color: me.totalScore >= 400 ? C.danger : C.accentGold }}
          >
            {me.totalScore}
          </Text>
          <Text style={{ color: C.textMuted }}> / 502</Text>
        </Text>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={hand.length > 9}
        onScroll={(e) => {
          scrollX.current = e.nativeEvent.contentOffset.x;
        }}
        scrollEventThrottle={16}
        style={{ height: 155, flexGrow: 0 }}
        contentContainerStyle={{ width: fanWidth, height: 155 }}
      >
        {hand.map((card, i) => {
          const relative =
            hand.length <= 9
              ? (i - (hand.length - 1) / 2) / Math.max(1, (hand.length - 1) / 2)
              : 0;
          return (
            <View
              key={card.id}
              style={{
                position: "absolute",
                left: startX + i * fanStep,
                top: 24 + Math.abs(relative) * 10,
                zIndex: selected?.id === card.id ? 50 : i,
                opacity: travels.some(
                  (t) =>
                    t.playerId === meId &&
                    t.cardId === card.id &&
                    t.kind !== "play",
                )
                  ? 0
                  : 1,
                transform: [{ rotate: `${relative * 10}deg` }],
              }}
            >
              <CardComponent
                card={card}
                size="lg"
                isSelected={selected?.id === card.id}
                isPlayable={myTurn && legal(card)}
                disabled={!myTurn || !legal(card)}
                onPress={() => onSelect(card)}
              />
            </View>
          );
        })}
      </ScrollView>
      <Text style={styles.handHint}>
        {selected
          ? selectionHint
          : "Choose a card, then play · swipe to explore a larger hand"}
      </Text>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {travels.map((t) => (
          <FlyingCard
            key={t.key}
            travel={t}
            from={t.from}
            to={t.to}
            reduced={reduced}
            onDone={() => finish(t.key)}
          />
        ))}
      </View>
    </View>
  );
}
const styles = StyleSheet.create({
  tableShadow: {
    position: "absolute",
    backgroundColor: "#000",
    borderRadius: 180,
    transform: [{ translateY: 12 }],
    shadowColor: "#000",
    shadowOpacity: 0.65,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 12 },
  },
  rail: {
    position: "absolute",
    borderRadius: 180,
    padding: 9,
    borderWidth: 1,
    borderColor: "#8A7051",
    shadowColor: "#000",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  felt: {
    flex: 1,
    borderRadius: 170,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#081F1B",
  },
  stitch: {
    position: "absolute",
    top: 9,
    left: 9,
    right: 9,
    bottom: 9,
    borderRadius: 160,
    borderWidth: 1,
    borderColor: "#D7D0A733",
    borderStyle: "dashed",
  },
  feltGrain: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
  },
  seat: { alignItems: "center", width: 86 },
  portraitRing: {
    padding: 3,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: "#557167",
    backgroundColor: "#122620",
  },
  activeRing: {
    borderWidth: 2,
    borderColor: "#D9BD79",
    shadowColor: "#D9BD79",
    shadowOpacity: 0.2,
    shadowRadius: 9,
  },
  portrait: {
    width: 39,
    height: 39,
    borderRadius: 23,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#C1B18E30",
  },
  initial: { fontSize: 14, fontWeight: "800", letterSpacing: 0.5 },
  turnDot: {
    position: "absolute",
    width: 7,
    height: 7,
    borderRadius: 5,
    backgroundColor: "#E7C883",
    right: 2,
    bottom: 2,
    borderWidth: 1,
    borderColor: "#142B24",
  },
  seatName: {
    color: "#ECE5D1",
    fontSize: 11,
    fontWeight: "700",
    marginTop: 3,
    maxWidth: 82,
  },
  seatScore: { color: "#92AA9D", fontSize: 9, marginTop: 2 },
  miniHand: {
    flexDirection: "row",
    height: 18,
    alignItems: "center",
    marginTop: 5,
  },
  miniCard: {
    width: 12,
    height: 18,
    borderRadius: 2,
    backgroundColor: "#2D5144",
    borderWidth: 1,
    borderColor: "#AB986B",
  },
  count: {
    backgroundColor: "#1A3028",
    borderRadius: 7,
    paddingHorizontal: 5,
    paddingVertical: 2,
    marginLeft: 3,
  },
  tableMark: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 3,
    color: "#D4C49A70",
  },
  deckUnder: {
    position: "absolute",
    width: 62,
    height: 92,
    borderRadius: 8,
    backgroundColor: "#1E3C31",
    borderWidth: 1,
    borderColor: "#B2A373",
  },
  pileLabel: {
    color: "#ABB8A3",
    fontSize: 8,
    fontWeight: "700",
    letterSpacing: 1.5,
    marginTop: 13,
  },
  activeSuit: { color: "#D7C797", fontSize: 19 },
  penalty: {
    fontSize: 8,
    color: "#F1C799",
    letterSpacing: 0.7,
    fontWeight: "800",
  },
  turnPrompt: {
    minHeight: 42,
    marginTop: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 14,
  },
  promptDot: { height: 5, width: 5, borderRadius: 3 },
  promptText: {
    color: "#E2DCC7",
    fontSize: 12,
    fontWeight: "500",
    textAlign: "center",
    flexShrink: 1,
    lineHeight: 18,
  },
  handHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 7,
    paddingTop: 6,
  },
  handLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.3,
    color: "#D3C9B2",
  },
  handHint: {
    fontSize: 10,
    color: "#789486",
    textAlign: "center",
    lineHeight: 16,
    marginTop: -2,
  },
});
