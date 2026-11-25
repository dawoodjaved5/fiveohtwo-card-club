import { Card, GameState, Player, Suit, GameAction } from "../types/game";
import { createDeck, shuffleDeck, SUITS } from "../utils/deck";
import {
  calculateRoundPenalties,
  isCardPlayable,
  isHeartSeven,
  isSpadeAce,
  isMatchOver,
  getPlayerStandings,
  getNextRoundStarter,
} from "./rules";

const NAMES = ["Nova", "Atlas", "Cleo", "Jett", "Sage"];
const AVATARS = ["✦", "◈", "☽", "ϟ", "❋"];
export function initNewMatch(count = 3, name = "You"): GameState {
  if (!Number.isInteger(count) || count < 2 || count > 6)
    throw new Error("Choose 2 to 6 players.");
  const players: Player[] = Array.from({ length: count }, (_, i) => ({
    id: i ? `bot_${i}` : "human_player",
    name: i ? NAMES[i - 1] : name.trim().slice(0, 18) || "You",
    isBot: i > 0,
    hand: [],
    totalScore: 0,
    roundPenalty: 0,
    avatar: i ? AVATARS[i - 1] : "♔",
    eliminated: false,
  }));
  return startRound(players, 1);
}
export function startRound(
  players: Player[],
  roundNumber: number,
  starterId?: string,
  matchId?: string,
  roundHistory: GameState["roundHistory"] = [],
): GameState {
  const firstId =
    roundNumber > 1 ? getNextRoundStarter(players, starterId)?.id : starterId;
  let deck: Card[];
  let updated: Player[];
  // One end is the top of the pile for dealing, opening, and drawing (pop).
  // In the rare six-seat deal with every neutral card in a hand, redeal so a
  // legal neutral opener exists instead of cycling special cards forever.
  do {
    deck = shuffleDeck(createDeck());
    updated = players.map((p) => ({
      ...p,
      hand: p.eliminated ? [] : Array.from({ length: 7 }, () => deck.pop()!),
      roundPenalty: 0,
    }));
  } while (
    !deck.some((c) => !["2", "J", "A"].includes(c.rank) && !isHeartSeven(c))
  );
  let top: Card;
  for (;;) {
    const candidate = deck.pop()!;
    if (["2", "J", "A"].includes(candidate.rank) || isHeartSeven(candidate))
      deck.unshift(candidate);
    else {
      top = candidate;
      break;
    }
  }
  const starter = updated.findIndex((p) => p.id === firstId && !p.eliminated);
  const message = `Round ${roundNumber}. ${updated[starter >= 0 ? starter : updated.findIndex((p) => !p.eliminated)].name} deals the first move.`;
  return {
    id:
      matchId ??
      `match_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    players: updated,
    currentPlayerIndex:
      starter >= 0 ? starter : updated.findIndex((p) => !p.eliminated),
    deck,
    discardPile: [top],
    activeSuit: top.suit,
    pendingDrawCount: 0,
    penalty: null,
    status: "playing",
    roundNumber,
    completedAt: null,
    winner: null,
    statusMessage: message,
    events: [message],
    roundHistory,
  };
}
export function getNextPlayerIndex(
  state: GameState,
  from = state.currentPlayerIndex,
): number {
  for (let step = 1; step <= state.players.length; step++) {
    const i = (from + step) % state.players.length;
    if (!state.players[i].eliminated) return i;
  }
  return from;
}
// Never create extra cards: keep the top discard, recycle only the other discards.
export function replenishDeckIfNeeded(deck: Card[], discardPile: Card[]) {
  if (deck.length || discardPile.length <= 1)
    return { deck: [...deck], discardPile: [...discardPile] };
  return {
    deck: shuffleDeck(discardPile.slice(0, -1)),
    discardPile: discardPile.slice(-1),
  };
}
function takeCards(state: GameState, index: number, count: number): GameState {
  let { deck, discardPile } = replenishDeckIfNeeded(
    state.deck,
    state.discardPile,
  );
  const drawn: Card[] = [];
  for (let n = 0; n < count; n++) {
    ({ deck, discardPile } = replenishDeckIfNeeded(deck, discardPile));
    const c = deck.pop();
    if (!c) break;
    drawn.push(c);
  }
  return {
    ...state,
    deck,
    discardPile,
    players: state.players.map((p, i) =>
      i === index ? { ...p, hand: [...p.hand, ...drawn] } : p,
    ),
  };
}
function announce(state: GameState, message: string): GameState {
  return {
    ...state,
    statusMessage: message,
    events: [...state.events, message].slice(-30),
  };
}
function finishRound(
  state: GameState,
  index: number,
  reason: string,
): GameState {
  const scored = calculateRoundPenalties(
    state.players,
    state.players[index].id,
    state.roundNumber,
  );
  const over = isMatchOver(scored);
  const allCrossed = state.players
    .filter((p) => !p.eliminated)
    .every((p) => scored.find((s) => s.id === p.id)!.totalScore >= 502);
  const matchWinner = over ? getPlayerStandings(scored)[0] : null;
  return announce(
    {
      ...state,
      players: scored,
      completedAt: over ? new Date().toISOString() : null,
      roundHistory: [
        ...state.roundHistory,
        {
          round: state.roundNumber,
          winnerId: state.players[index].id,
          scores: scored.map((p) => ({
            id: p.id,
            points: p.roundPenalty,
            total: p.totalScore,
          })),
        },
      ],
      status: over ? "game_over" : "round_over",
      winner: matchWinner ?? scored[index],
      penalty: null,
      pendingDrawCount: 0,
    },
    allCrossed && matchWinner
      ? `${reason} Everyone reached 502; ${matchWinner.name} wins the match with the lowest total (${matchWinner.totalScore}).`
      : reason,
  );
}
export function playTurn(
  state: GameState,
  index: number,
  cards: Card[],
  suit?: Suit,
): GameState {
  if (
    state.status !== "playing" ||
    index !== state.currentPlayerIndex ||
    cards.length !== 1
  )
    return state;
  const player = state.players[index];
  const card = player.hand.find((c) => c.id === cards[0].id);
  if (
    !card ||
    player.eliminated ||
    !isCardPlayable(
      card,
      state.discardPile.at(-1)!,
      state.activeSuit,
      state.pendingDrawCount,
      state.penalty,
    )
  )
    return state;
  if (card.rank === "J" && (!suit || !SUITS.includes(suit))) return state;
  const penalty =
    card.rank === "2"
      ? "two"
      : isSpadeAce(card) || (state.penalty === "ace" && card.rank === "A")
        ? "ace"
        : card.rank === "8"
          ? "skip"
          : null;
  const pending =
    penalty === "two" ? state.pendingDrawCount + 2 : penalty === "ace" ? 5 : 0;
  let next: GameState = {
    ...state,
    players: state.players.map((p, i) =>
      i === index ? { ...p, hand: p.hand.filter((c) => c.id !== card.id) } : p,
    ),
    discardPile: [...state.discardPile, card],
    activeSuit: card.rank === "J" ? suit! : card.suit,
    penalty,
    pendingDrawCount: pending,
  };
  const nextIndex = getNextPlayerIndex(next, index);
  const label = `${player.name} played ${card.rank}${{ hearts: "♥", diamonds: "♦", clubs: "♣", spades: "♠" }[card.suit]}`;
  if (!next.players[index].hand.length || isHeartSeven(card)) {
    if (pending) next = takeCards(next, nextIndex, pending);
    return finishRound(
      next,
      index,
      `${label} and won the round${isHeartSeven(card) ? " with the instant finish" : ""}.`,
    );
  }
  return announce(
    { ...next, currentPlayerIndex: nextIndex },
    `${label}${card.rank === "J" ? ` · ${suit} declared` : penalty === "two" ? ` · draw ${pending} or stack a 2` : penalty === "ace" ? " · draw 5 or pass with an Ace" : penalty === "skip" ? " · answer with an 8 or skip" : ""}.`,
  );
}
export function drawTurn(state: GameState, index: number): GameState {
  if (
    state.status !== "playing" ||
    state.currentPlayerIndex !== index ||
    state.players[index].eliminated
  )
    return state;
  const count = state.penalty === "skip" ? 0 : state.pendingDrawCount || 1;
  const next = takeCards(state, index, count);
  const drawn =
    next.players[index].hand.length - state.players[index].hand.length;
  const result = announce(
    {
      ...next,
      penalty: null,
      pendingDrawCount: 0,
      currentPlayerIndex: getNextPlayerIndex(next, index),
    },
    `${state.players[index].name} ${count === 0 ? "accepted the skip" : drawn ? `drew ${drawn} card${drawn === 1 ? "" : "s"}` : "passed; draw pile is empty"}.`,
  );
  return result;
}
export function applyAction(
  state: GameState,
  index: number,
  action: GameAction,
): GameState {
  if (action.type === "play") {
    const card = state.players[index]?.hand.find((c) => c.id === action.cardId);
    return card ? playTurn(state, index, [card], action.suit) : state;
  }
  if (action.type === "draw") return drawTurn(state, index);
  if (action.type === "next" && state.status === "round_over")
    return startRound(
      state.players,
      state.roundNumber + 1,
      state.winner?.id,
      state.id,
      state.roundHistory,
    );
  return state;
}
