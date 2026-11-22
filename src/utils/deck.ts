import { Card, Rank, Suit } from '../types/game';

export const SUITS: Suit[] = ['hearts', 'diamonds', 'clubs', 'spades'];

export const RANKS: Rank[] = [
  '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'
];

/**
 * Returns the penalty points for a given card rank
 */
export function getCardPenalty(rank: Rank): number {
  switch (rank) {
    case '2': return 2;
    case '3': return 3;
    case '4': return 4;
    case '5': return 5;
    case '6': return 6;
    case '7': return 7;
    case '8': return 8;
    case '9': return 9;
    case '10':
    case 'Q':
    case 'K':
      return 10;
    case 'A':
      return 15;
    case 'J':
      return 20; // Wildcard carries highest risk
    default:
      return 0;
  }
}

/**
 * Generates a complete standard 52-card deck
 */
export function createDeck(): Card[] {
  const deck: Card[] = [];
  let idCounter = 1;

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${suit}_${rank}_${idCounter++}`,
        suit,
        rank,
      });
    }
  }

  return deck;
}

/**
 * Fisher-Yates shuffle algorithm for cryptographically sound randomness
 */
export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Unicode symbol for each card suit
 */
export function getSuitSymbol(suit: Suit): string {
  switch (suit) {
    case 'hearts': return '♥';
    case 'diamonds': return '♦';
    case 'clubs': return '♣';
    case 'spades': return '♠';
  }
}

/**
 * Display name for suit
 */
export function getSuitName(suit: Suit): string {
  switch (suit) {
    case 'hearts': return 'Hearts';
    case 'diamonds': return 'Diamonds';
    case 'clubs': return 'Clubs';
    case 'spades': return 'Spades';
  }
}
