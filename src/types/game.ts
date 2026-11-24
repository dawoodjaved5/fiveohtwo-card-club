export type Suit = "hearts" | "diamonds" | "clubs" | "spades";
export type Rank =
  "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "J" | "Q" | "K" | "A";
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
  totalScore: number;
  roundPenalty: number;
  avatar: string;
  eliminated?: boolean;
  eliminatedRound?: number;
}
export type GameStatus = "playing" | "round_over" | "game_over";
export type Penalty = "two" | "ace" | "skip" | null;
export interface GameState {
  id: string;
  players: Player[];
  currentPlayerIndex: number;
  deck: Card[];
  discardPile: Card[];
  activeSuit: Suit;
  pendingDrawCount: number;
  penalty: Penalty;
  status: GameStatus;
  roundNumber: number;
  completedAt: string | null;
  winner: Player | null;
  statusMessage: string;
  events: string[];
  roundHistory: {
    round: number;
    winnerId: string;
    scores: { id: string; points: number; total: number }[];
  }[];
}
export interface MatchRecord {
  id: string;
  date: string;
  roundsPlayed: number;
  winner: { name: string; score: number };
  players: {
    name: string;
    isBot: boolean;
    score: number;
    rank: number;
    isYou?: boolean;
  }[];
  synced?: boolean;
}
export type GameAction =
  | { type: "play"; cardId: string; suit?: Suit }
  | { type: "draw" }
  | { type: "next" }
  | { type: "restart" };
