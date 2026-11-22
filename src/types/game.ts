export type Suit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  hand: Card[];
  totalScore: number;     // Cumulative penalty points (loss at >= 502)
  roundPenalty: number;   // Penalty points gained in the most recent round
  avatar: string;
}

export type TurnDirection = 1 | -1; // 1 = clockwise, -1 = counter-clockwise

export type GameStatus = 'waiting' | 'playing' | 'round_over' | 'game_over';

export interface GameState {
  players: Player[];
  currentPlayerIndex: number;
  direction: TurnDirection;
  deck: Card[];
  discardPile: Card[];
  activeSuit: Suit;                // Usually suit of top card, or chosen suit when Jack played
  pendingDrawCount: number;        // Accumulated draw penalty (e.g. from stacked 2s)
  hasDrawnThisTurn: boolean;       // Whether current player already drew this turn
  status: GameStatus;
  roundNumber: number;
  winner: Player | null;           // Round or match winner
  statusMessage: string;
  pendingSuitPick: boolean;        // Waiting for human player to pick suit after Jack
  pendingJackCardIds: string[];    // IDs of played Jack(s) waiting for suit declaration
}

export interface MatchRecord {
  id: string;
  date: string;
  roundsPlayed: number;
  winner: {
    name: string;
    score: number;
  };
  players: {
    name: string;
    isBot: boolean;
    score: number;
    rank: number;
  }[];
}
