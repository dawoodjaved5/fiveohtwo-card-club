import { Card, GameState, Player } from "../types/game";
import { RANKS, SUITS } from "../utils/deck";
export interface CardTravel {
  key: string;
  kind: "play" | "draw" | "deal";
  playerId: string;
  card?: Card;
  cardId?: string;
  delay: number;
}
export function sortHand(hand: Card[]): Card[] {
  return [...hand].sort(
    (a, b) =>
      SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit) ||
      RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank),
  );
}
export function tableSeats(players: Player[], meId: string) {
  const me = Math.max(
    0,
    players.findIndex((p) => p.id === meId),
  );
  return [...players.slice(me + 1), ...players.slice(0, me)].filter(
    (p) => p.id !== meId,
  );
}
// Coordinates are normalized so seats and card trajectories share exactly the same geometry.
export function seatPositions(count: number): { x: number; y: number }[] {
  return (
    (
      {
        1: [{ x: 0.5, y: 0.1 }],
        2: [
          { x: 0.23, y: 0.15 },
          { x: 0.77, y: 0.15 },
        ],
        3: [
          { x: 0.14, y: 0.46 },
          { x: 0.5, y: 0.1 },
          { x: 0.86, y: 0.46 },
        ],
        4: [
          { x: 0.12, y: 0.55 },
          { x: 0.29, y: 0.12 },
          { x: 0.71, y: 0.12 },
          { x: 0.88, y: 0.55 },
        ],
        5: [
          { x: 0.12, y: 0.64 },
          { x: 0.13, y: 0.29 },
          { x: 0.5, y: 0.08 },
          { x: 0.87, y: 0.29 },
          { x: 0.88, y: 0.64 },
        ],
      } as Record<number, { x: number; y: number }[]>
    )[count] ?? []
  );
}
// Derive motion from confirmed state changes, never from an optimistic/failing request.
// Masked online hands expose counts only; no hidden opponent card is inspected.
export function cardTravels(
  before: GameState | null,
  after: GameState,
): CardTravel[] {
  const prefix = `${after.id}:${after.roundNumber}:${after.events.length}:${after.discardPile.length}`;
  if (!before && (after.status !== "playing" || after.events.length > 1))
    return [];
  if (
    !before ||
    before.id !== after.id ||
    before.roundNumber !== after.roundNumber
  ) {
    return Array.from({ length: 7 }, (_, n) =>
      after.players
        .filter((p) => !p.eliminated)
        .map((p, i) => ({
          key: `${prefix}:deal:${p.id}:${n}`,
          kind: "deal" as const,
          playerId: p.id,
          cardId: p.hand[n]?.id,
          delay: (n * after.players.length + i) * 36,
        })),
    ).flat();
  }
  const result: CardTravel[] = [];
  const top = after.discardPile.at(-1)!;
  if (top.id !== before.discardPile.at(-1)?.id) {
    const actor = before.players[before.currentPlayerIndex];
    result.push({
      key: `${prefix}:play`,
      kind: "play",
      playerId: actor.id,
      card: top,
      delay: 0,
    });
  }
  for (const p of after.players) {
    const old = before.players.find((x) => x.id === p.id);
    const count = p.hand.length - (old?.hand.length ?? p.hand.length);
    const added = p.hand.filter(
      (c) => !old?.hand.some((previous) => previous.id === c.id),
    );
    for (let n = 0; n < Math.min(count, 8); n++)
      result.push({
        key: `${prefix}:draw:${p.id}:${n}`,
        kind: "draw",
        cardId: added[n]?.id,
        playerId: p.id,
        delay: n * 75 + (result.some((m) => m.kind === "play") ? 340 : 0),
      });
  }
  return result;
}
