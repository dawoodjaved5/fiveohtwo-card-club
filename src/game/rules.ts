import { Card, Player, Rank, Suit } from '../types/game';
import { getCardPenalty } from '../utils/deck';

/**
 * Checks if a single card is legally playable on the current discard pile and active suit
 */
export function isCardPlayable(
  card: Card,
  topCard: Card | null,
  activeSuit: Suit,
  pendingDrawCount: number
): boolean {
  // If there's an active Draw-2 attack pending, the player must either play a '2' to stack,
  // or take the penalty draw.
  if (pendingDrawCount > 0) {
    return card.rank === '2';
  }

  // Without top card (start of round), any card can be played
  if (!topCard) {
    return true;
  }

  // Jack is a wildcard and can be played on any card (when no draw penalty is pending)
  if (card.rank === 'J') {
    return true;
  }

  // Matching suit (active suit declared or top card's suit)
  if (card.suit === activeSuit) {
    return true;
  }

  // Matching rank
  if (card.rank === topCard.rank) {
    return true;
  }

  return false;
}

/**
 * Checks whether a selected group of cards can be dropped together
 * Rule: All selected cards must share the exact same rank,
 * and at least one card must be legally playable on the discard pile.
 */
export function isValidMultiDrop(
  selectedCards: Card[],
  topCard: Card | null,
  activeSuit: Suit,
  pendingDrawCount: number
): { valid: boolean; reason?: string } {
  if (selectedCards.length === 0) {
    return { valid: false, reason: 'No cards selected' };
  }

  // Single card validation
  if (selectedCards.length === 1) {
    const playable = isCardPlayable(selectedCards[0], topCard, activeSuit, pendingDrawCount);
    return {
      valid: playable,
      reason: playable ? undefined : 'Card does not match suit or rank',
    };
  }

  // Multi-card drop: All cards must share the same rank
  const targetRank = selectedCards[0].rank;
  const allSameRank = selectedCards.every((c) => c.rank === targetRank);
  if (!allSameRank) {
    return { valid: false, reason: 'All selected cards must have the same rank' };
  }

  // If there is a pending draw stack, only '2's are valid
  if (pendingDrawCount > 0 && targetRank !== '2') {
    return { valid: false, reason: 'Must play a 2 to defend against a Draw Two penalty' };
  }

  // At least one of the cards must legally match the discard pile (by suit, rank, or wildcard Jack)
  const hasPlayableCard = selectedCards.some((c) =>
    isCardPlayable(c, topCard, activeSuit, pendingDrawCount)
  );

  if (!hasPlayableCard) {
    return { valid: false, reason: 'None of the selected cards match the active suit or rank' };
  }

  return { valid: true };
}

/**
 * Calculates penalty points for each player at the end of a round
 */
export function calculateRoundPenalties(players: Player[], roundWinnerId: string): Player[] {
  return players.map((player) => {
    if (player.id === roundWinnerId) {
      return {
        ...player,
        roundPenalty: 0,
      };
    }

    const roundPenalty = player.hand.reduce((sum, card) => sum + getCardPenalty(card.rank), 0);
    return {
      ...player,
      roundPenalty,
      totalScore: player.totalScore + roundPenalty,
    };
  });
}

/**
 * Checks if the match has reached 502 penalty points
 */
export function isMatchOver(players: Player[]): boolean {
  return players.some((p) => p.totalScore >= 502);
}

/**
 * Returns player rankings (lowest score = 1st place)
 */
export function getPlayerStandings(players: Player[]): (Player & { rank: number })[] {
  const sorted = [...players].sort((a, b) => a.totalScore - b.totalScore);
  return sorted.map((p, idx) => ({
    ...p,
    rank: idx + 1,
  }));
}
