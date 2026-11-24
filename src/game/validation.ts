import { GameState } from "../types/game";
import { createDeck, SUITS } from "../utils/deck";
// Saved data is input too: reject partial, old or damaged tables before rendering.
export function isRestorableMatch(value: unknown): value is GameState {
  if (!value || typeof value !== "object") return false;
  const s = value as GameState;
  if (
    typeof s.id !== "string" ||
    !Array.isArray(s.players) ||
    s.players.length < 2 ||
    s.players.length > 6 ||
    !Array.isArray(s.deck) ||
    !Array.isArray(s.discardPile) ||
    !s.discardPile.length ||
    !Array.isArray(s.events) ||
    !Array.isArray(s.roundHistory)
  )
    return false;
  if (
    !["playing", "round_over", "game_over"].includes(s.status) ||
    !SUITS.includes(s.activeSuit) ||
    ![null, "two", "ace", "skip"].includes(s.penalty) ||
    !Number.isInteger(s.roundNumber) ||
    s.roundNumber < 1 ||
    !Number.isInteger(s.currentPlayerIndex) ||
    !s.players[s.currentPlayerIndex] ||
    !Number.isInteger(s.pendingDrawCount) ||
    s.pendingDrawCount < 0
  )
    return false;
  if (
    !s.players.every(
      (p) =>
        p &&
        typeof p.id === "string" &&
        typeof p.name === "string" &&
        typeof p.avatar === "string" &&
        typeof p.isBot === "boolean" &&
        Array.isArray(p.hand) &&
        Number.isFinite(p.totalScore) &&
        p.totalScore >= 0 &&
        Number.isFinite(p.roundPenalty) &&
        p.roundPenalty >= 0,
    )
  )
    return false;
  if (
    new Set(s.players.map((p) => p.id)).size !== s.players.length ||
    !s.events.every((e) => typeof e === "string")
  )
    return false;
  if (s.status === "playing" && s.players[s.currentPlayerIndex].eliminated)
    return false;
  if (
    s.status !== "playing" &&
    (!s.winner || !s.players.some((p) => p.id === s.winner?.id))
  )
    return false;
  const cards = [
    ...s.deck,
    ...s.discardPile,
    ...s.players.flatMap((p) => p.hand),
  ];
  const canonical = new Map(createDeck().map((c) => [c.id, c]));
  return (
    cards.length === 52 &&
    new Set(cards.map((c) => c?.id)).size === 52 &&
    cards.every(
      (c) =>
        c &&
        canonical.get(c.id)?.rank === c.rank &&
        canonical.get(c.id)?.suit === c.suit,
    )
  );
}
