import { Card, Player, Rank, Suit } from '../types/game';
import { getCardPenalty, SUITS } from '../utils/deck';
import { isCardPlayable, isValidMultiDrop } from './rules';

export interface BotDecision {
  action: 'play' | 'draw' | 'pass';
  cardsToPlay?: Card[];
  declaredSuit?: Suit;
}

/**
 * Chooses the best suit to declare when playing a Jack
 * Strategy: Choose the suit the bot holds the most cards of in remaining hand
 */
export function chooseBestSuitForBot(hand: Card[], excludedCardIds: string[]): Suit {
  const remainingHand = hand.filter((c) => !excludedCardIds.includes(c.id));
  const counts: Record<Suit, number> = {
    hearts: 0,
    diamonds: 0,
    clubs: 0,
    spades: 0,
  };

  for (const card of remainingHand) {
    counts[card.suit]++;
  }

  // Find suit with maximum count
  let bestSuit: Suit = 'hearts';
  let maxCount = -1;
  for (const suit of SUITS) {
    if (counts[suit] > maxCount) {
      maxCount = counts[suit];
      bestSuit = suit;
    }
  }

  return bestSuit;
}

/**
 * Generates an intelligent bot move
 */
export function decideBotMove(
  bot: Player,
  topCard: Card | null,
  activeSuit: Suit,
  pendingDrawCount: number,
  hasDrawnThisTurn: boolean
): BotDecision {
  const hand = bot.hand;

  // 1. Defend against Draw Two stack
  if (pendingDrawCount > 0) {
    const availableTwos = hand.filter((c) => c.rank === '2');
    if (availableTwos.length > 0) {
      // Play all 2s bot has to maximize counter-attack
      return {
        action: 'play',
        cardsToPlay: availableTwos,
      };
    }
    // Cannot defend, must draw penalty
    return { action: 'draw' };
  }

  // 2. Normal turn: find all legally playable single cards
  const playableCards = hand.filter((c) =>
    isCardPlayable(c, topCard, activeSuit, pendingDrawCount)
  );

  // If no playable cards:
  if (playableCards.length === 0) {
    if (!hasDrawnThisTurn) {
      return { action: 'draw' };
    } else {
      return { action: 'pass' };
    }
  }

  // 3. Check for multi-card drop opportunities
  // Group hand by rank
  const rankGroups: Record<Rank, Card[]> = {} as Record<Rank, Card[]>;
  for (const card of hand) {
    if (!rankGroups[card.rank]) {
      rankGroups[card.rank] = [];
    }
    rankGroups[card.rank].push(card);
  }

  // Find any multi-card group that is legally playable
  let bestMultiDrop: Card[] | null = null;
  for (const rank in rankGroups) {
    const group = rankGroups[rank as Rank];
    if (group.length > 1) {
      const validation = isValidMultiDrop(group, topCard, activeSuit, pendingDrawCount);
      if (validation.valid) {
        if (!bestMultiDrop || group.length > bestMultiDrop.length) {
          bestMultiDrop = group;
        }
      }
    }
  }

  if (bestMultiDrop && bestMultiDrop.length > 1) {
    const isJack = bestMultiDrop[0].rank === 'J';
    return {
      action: 'play',
      cardsToPlay: bestMultiDrop,
      declaredSuit: isJack
        ? chooseBestSuitForBot(
            hand,
            bestMultiDrop.map((c) => c.id)
          )
        : undefined,
    };
  }

  // 4. Single card play prioritization:
  // Separate non-Jack playable cards from Jacks (preserve Jacks for when necessary)
  const nonJacks = playableCards.filter((c) => c.rank !== 'J');

  let chosenCard: Card;

  if (nonJacks.length > 0) {
    // Sort non-Jacks: highest penalty points first to shed risky cards!
    nonJacks.sort((a, b) => getCardPenalty(b.rank) - getCardPenalty(a.rank));
    chosenCard = nonJacks[0];
  } else {
    // Only Jacks playable
    chosenCard = playableCards[0];
  }

  const isJack = chosenCard.rank === 'J';
  return {
    action: 'play',
    cardsToPlay: [chosenCard],
    declaredSuit: isJack ? chooseBestSuitForBot(hand, [chosenCard.id]) : undefined,
  };
}
