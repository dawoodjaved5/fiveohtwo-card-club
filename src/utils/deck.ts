import { Card, Rank, Suit } from "../types/game";

export const SUITS: Suit[] = ["hearts", "diamonds", "clubs", "spades"];

export const RANKS: Rank[] = [
  "2",
  "3",
  "4",
  "5",
  "6",
  "7",
  "8",
  "9",
  "10",
  "J",
  "Q",
  "K",
  "A",
];

/**
 * Returns the penalty points for a given card rank
 */
export function getCardPenalty(card: Card): number {
  if (
    (card.rank === "7" && card.suit === "hearts") ||
    (card.rank === "A" && card.suit === "spades")
  )
    return 100;
  if (["2", "8", "J"].includes(card.rank)) return 30;
  if (card.rank === "A") return 20;
  if (["10", "Q", "K"].includes(card.rank)) return 10;
  return 5;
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
 * Fisher-Yates shuffle algorithm for casual-game randomness (not a cryptographic shuffle)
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
    case "hearts":
      return "♥";
    case "diamonds":
      return "♦";
    case "clubs":
      return "♣";
    case "spades":
      return "♠";
  }
}

/**
 * Display name for suit
 */
export function getSuitName(suit: Suit): string {
  switch (suit) {
    case "hearts":
      return "Hearts";
    case "diamonds":
      return "Diamonds";
    case "clubs":
      return "Clubs";
    case "spades":
      return "Spades";
  }
}
