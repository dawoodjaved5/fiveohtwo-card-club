import { Card, GameState, Suit } from "../types/game";
import { getCardPenalty, SUITS } from "../utils/deck";
import { isCardPlayable, isHeartSeven } from "./rules";
export function chooseBestSuitForBot(hand: Card[], excluded: string[]): Suit {
  const rest = hand.filter((c) => !excluded.includes(c.id));
  return [...SUITS].sort(
    (a, b) =>
      rest.filter((c) => c.suit === b).length -
      rest.filter((c) => c.suit === a).length,
  )[0];
}
export function decideBotMove(state: GameState) {
  const bot = state.players[state.currentPlayerIndex];
  const legal = bot.hand.filter((c) =>
    isCardPlayable(
      c,
      state.discardPile.at(-1)!,
      state.activeSuit,
      state.pendingDrawCount,
      state.penalty,
    ),
  );
  legal.sort(
    (a, b) =>
      Number(isHeartSeven(b)) - Number(isHeartSeven(a)) ||
      getCardPenalty(b) - getCardPenalty(a),
  );
  const card = legal[0];
  return card
    ? {
        type: "play" as const,
        cardId: card.id,
        ...(card.rank === "J"
          ? { suit: chooseBestSuitForBot(bot.hand, [card.id]) }
          : {}),
      }
    : { type: "draw" as const };
}
