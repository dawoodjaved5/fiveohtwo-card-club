import React, { useEffect, useRef, useState } from "react";
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Pressable,
  Platform,
  PixelRatio,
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
      shouldRasterizeIOS={Platform.OS === "ios"}
      renderToHardwareTextureAndroid={Platform.OS === "android"}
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
                Platform.OS !== "web"
                  ? "0deg"
                  : travel.kind === "play"
                    ? "-18deg"
                    : "-7deg",
                Platform.OS !== "web"
                  ? "0deg"
                  : travel.kind === "play"
                    ? "9deg"
                    : "12deg",
              ],
            }),
          },
          {
            scale: progress.interpolate({
              inputRange: [0, 0.5, 1],
              outputRange: Platform.OS === "web" ? [0.8, 1.08, 1] : [1, 1, 1],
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
    <View style={[styles.seat, player.eliminated && { opacity: 0.55 }]}>
      <View style={styles.seatIdentity}>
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
        {!self && (
          <View style={styles.seatStats}>
            <Text
              style={[
                styles.cardCount,
                player.hand.length === 1 && { color: "#FFE197" },
              ]}
            >
              {player.eliminated ? "OUT" : `${player.hand.length}`}
            </Text>
            {!player.eliminated && (
              <Text style={styles.cardsCaption}>
                {player.hand.length === 1 ? "LAST CARD" : "CARDS"}
              </Text>
            )}
            <Text style={styles.seatScore}>{player.totalScore} pts</Text>
          </View>
        )}
      </View>
      <Text
        numberOfLines={1}
        style={[styles.seatName, active && { color: "#FFE197" }]}
      >
        {self ? "You" : player.name}
      </Text>
      {self && (
        <Text style={styles.seatScore}>
          {player.eliminated ? "OUT" : `${player.totalScore} pts`}
        </Text>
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
  const arenaHeight = Math.min(400, Math.max(260, screenHeight * 0.38));
  const opponents = tableSeats(state.players, meId);
  const positions = seatPositions(opponents.length);
  const me = state.players.find((p) => p.id === meId) ?? state.players[0];
  const hand = sortHand(me.hand);
  const [travels, setTravels] = useState<Flight[]>([]);
  const [reduced, setReduced] = useState(false);
  const previous = useRef<GameState | null>(null);
  const scrollX = useRef(0);
  const handAnchorY = useRef<number | null>(null);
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
  // Keep a readable portion of every card; scroll instead of squeezing a large hand.
  const mobile = screenWidth < 600 || Platform.OS !== "web";
  const fanStep = mobile ? 64 : 56;
  const handWidth = 78 + Math.max(0, hand.length - 1) * fanStep;
  const fanWidth = Math.max(width, handWidth + 28);
  const startX = handWidth + 28 > width ? 14 : (width - handWidth) / 2;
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
      if (id === meId)
        return { x: width / 2, y: handAnchorY.current ?? arenaHeight + 200 };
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
        const step = screenWidth < 600 || Platform.OS !== "web" ? 64 : 56;
        const span = 78 + Math.max(0, oldHand.length - 1) * step;
        const left = span + 28 > width ? 14 : (width - span) / 2;
        if (i >= 0)
          start = {
            x: Math.max(
              38,
              Math.min(width - 38, left + i * step + 39 - scrollX.current),
            ),
            y: handAnchorY.current ?? arenaHeight + 200,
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
  }, [state, meId, width, arenaHeight, screenWidth]);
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
          {arenaHeight >= 285 && (
            <Text style={styles.tableMark}>FIVE O H TWO</Text>
          )}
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
            left: PixelRatio.roundToNearestPixel(deck.x - 31),
            top: PixelRatio.roundToNearestPixel(deck.y - 46),
            alignItems: "center",
          }}
        >
          <View
            style={[
              styles.deckUnder,
              {
                transform: [
                  { rotate: Platform.OS === "web" ? "-12deg" : "0deg" },
                  { translateX: -3 },
                  { translateY: 3 },
                ],
              },
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              state.penalty === "skip"
                ? "Accept skip"
                : "Draw cards and end your turn"
            }
            disabled={!myTurn}
            onPress={onDraw}
            style={{
              transform: [{ rotate: Platform.OS === "web" ? "-7deg" : "0deg" }],
            }}
          >
            <CardComponent isFaceDown size="md" />
          </Pressable>
          <Text style={styles.pileLabel}>{state.deck.length} LEFT</Text>
        </View>
        <View
          style={{
            position: "absolute",
            left: PixelRatio.roundToNearestPixel(discard.x - 31),
            top: PixelRatio.roundToNearestPixel(discard.y - 46),
            transform: [{ rotate: Platform.OS === "web" ? "9deg" : "0deg" }],
          }}
        >
          {state.discardPile.length > 1 && (
            <View
              style={{
                position: "absolute",
                transform: [
                  { rotate: Platform.OS === "web" ? "-13deg" : "0deg" },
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
      <View style={[styles.turnPrompt, myTurn && styles.yourTurnPrompt]}>
        <Text style={[styles.promptHeading, myTurn && { color: "#FFE197" }]}>
          {myTurn ? "YOUR TURN" : "AT THE TABLE"}
        </Text>
        <Text
          accessibilityLiveRegion="polite"
          style={[styles.promptText, myTurn && { color: "#FFF8E5" }]}
        >
          {status}
        </Text>
      </View>
      <View style={styles.handHeading}>
        <Text style={styles.handLabel}>
          YOUR HAND{" "}
          <Text style={{ color: "#FFF4D4" }}> · {hand.length} cards</Text>
        </Text>
        <Text style={[styles.handLabel, { fontSize: 17, letterSpacing: 0 }]}>
          <Text
            style={{ color: me.totalScore >= 400 ? C.danger : C.accentGold }}
          >
            {me.totalScore}
          </Text>
          <Text style={{ color: "#C7D5CB", fontSize: 12 }}> / 502 pts</Text>
        </Text>
      </View>
      <ScrollView
        horizontal
        onLayout={(e) => {
          handAnchorY.current = e.nativeEvent.layout.y + 86;
        }}
        showsHorizontalScrollIndicator={fanWidth > width}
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
                top: 28 + (mobile ? 0 : Math.abs(relative) * 5),
                zIndex: selected?.id === card.id ? 50 : i,
                opacity: travels.some(
                  (t) =>
                    t.playerId === meId &&
                    t.cardId === card.id &&
                    t.kind !== "play",
                )
                  ? 0
                  : 1,
                transform: [{ rotate: `${mobile ? 0 : relative * 3}deg` }],
              }}
            >
              <CardComponent
                card={card}
                size="lg"
                isSelected={selected?.id === card.id}
                isPlayable={myTurn && legal(card)}
                isMuted={myTurn && !legal(card)}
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
          : myTurn
            ? `${hand.filter(legal).length} playable · gold cards marked PLAY${fanWidth > width ? " · swipe for more →" : ""}`
            : `Your hand is safe.${fanWidth > width ? " Swipe to see more cards →" : ""}`}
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
    width: 30,
    height: 30,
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
    fontSize: 12,
    fontWeight: "700",
    marginTop: 3,
    maxWidth: 82,
  },
  seatScore: {
    color: "#D2DCCF",
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
  },
  seatIdentity: { flexDirection: "row", alignItems: "center", gap: 5 },
  seatStats: { minWidth: 38, alignItems: "flex-start", paddingVertical: 3 },
  cardCount: {
    fontSize: 18,
    lineHeight: 20,
    fontWeight: "800",
    color: "#FFF5D9",
  },
  cardsCaption: {
    fontSize: 7,
    letterSpacing: 0.4,
    fontWeight: "800",
    color: "#D2DCCF",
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
    minHeight: 66,
    marginTop: 14,
    marginBottom: 10,
    gap: 4,
    justifyContent: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    backgroundColor: "#162D26",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3D584C",
  },
  yourTurnPrompt: {
    backgroundColor: "#34402A",
    borderColor: "#EAC36A",
    borderLeftWidth: 4,
  },
  promptHeading: {
    fontSize: 10,
    letterSpacing: 1.4,
    fontWeight: "800",
    color: "#BACBBE",
  },
  promptText: {
    color: "#E1EBDC",
    fontSize: 15,
    fontWeight: "600",
    lineHeight: 21,
  },
  handHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 7,
    paddingTop: 6,
  },
  handLabel: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 0.6,
    color: "#D3C9B2",
  },
  handHint: {
    fontSize: 12,
    color: "#C7D5CB",
    textAlign: "center",
    lineHeight: 16,
    marginTop: -2,
  },
});
