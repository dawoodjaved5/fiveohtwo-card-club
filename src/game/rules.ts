import { Card, Penalty, Player, Suit } from "../types/game";
import { getCardPenalty } from "../utils/deck";

export const isHeartSeven = (c: Card) => c.rank === "7" && c.suit === "hearts";
export const isSpadeAce = (c: Card) => c.rank === "A" && c.suit === "spades";
export function isCardPlayable(
  card: Card,
  top: Card | null,
  suit: Suit,
  pending = 0,
  penalty: Penalty = pending ? "two" : null,
): boolean {
  if (penalty) return card.rank === { two: "2", ace: "A", skip: "8" }[penalty];
  if (card.rank === "J" || isHeartSeven(card)) return true;
  // After a Jack, its declared suit must be followed (another Jack remains wild).
  return (
    !top || card.suit === suit || (top.rank !== "J" && card.rank === top.rank)
  );
}
export function calculateRoundPenalties(
  players: Player[],
  winnerId: string,
  round: number,
): Player[] {
  const scored = players.map((p) => {
    if (p.eliminated) return p;
    const roundPenalty = p.hand.reduce(
      (sum, card) => sum + getCardPenalty(card),
      0,
    );
    return { ...p, roundPenalty, totalScore: p.totalScore + roundPenalty };
  });
  const remaining = scored.filter((p) => !p.eliminated);
  // The published all-cross rule is an exception to ordinary round-winner protection.
  const allCrossed =
    remaining.length > 0 && remaining.every((p) => p.totalScore >= 502);
  const tieWinner = allCrossed
    ? [...remaining].sort(
        (a, b) =>
          a.totalScore - b.totalScore ||
          Number(b.id === winnerId) - Number(a.id === winnerId),
      )[0]
    : undefined;
  return scored.map((p) => {
    if (p.eliminated) return p;
    const eliminated = tieWinner
      ? p.id !== tieWinner.id
      : p.id !== winnerId && p.totalScore >= 502;
    return {
      ...p,
      eliminated,
      ...(eliminated ? { eliminatedRound: round } : {}),
    };
  });
}
// Use round penalties, not accumulated totals. On an equal minimum prefer the round
// winner, then existing seat order; the reference does not specify exact-score ties.
export function getNextRoundStarter(
  players: Player[],
  roundWinnerId?: string,
): Player | undefined {
  return players
    .filter((p) => !p.eliminated)
    .sort(
      (a, b) =>
        a.roundPenalty - b.roundPenalty ||
        Number(b.id === roundWinnerId) - Number(a.id === roundWinnerId),
    )[0];
}

export const isMatchOver = (players: Player[]) =>
  players.filter((p) => !p.eliminated).length <= 1;
export function getPlayerStandings(
  players: Player[],
): (Player & { rank: number })[] {
  return [...players]
    .sort(
      (a, b) =>
        Number(!!a.eliminated) - Number(!!b.eliminated) ||
        (b.eliminatedRound ?? 0) - (a.eliminatedRound ?? 0) ||
        a.totalScore - b.totalScore,
    )
    .map((p, i) => ({ ...p, rank: i + 1 }));
}
