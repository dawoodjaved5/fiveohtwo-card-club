import { Card, GameState, Player, Suit } from '../types/game';
import { createDeck, shuffleDeck } from '../utils/deck';
import { calculateRoundPenalties, isMatchOver, isValidMultiDrop } from './rules';

const BOT_NAMES = ['Nova Bot', 'Cyber Ace', 'Viper 502', 'Shadow Bot'];
const BOT_AVATARS = ['🤖', '⚡', '🐉', '🔮'];

/**
 * Initializes a brand new match (Round 1, 0 penalty points)
 */
export function initNewMatch(playerCount: number = 3, humanName: string = 'You'): GameState {
  const players: Player[] = [
    {
      id: 'human_player',
      name: humanName,
      isBot: false,
      hand: [],
      totalScore: 0,
      roundPenalty: 0,
      avatar: '👑',
    },
  ];

  for (let i = 1; i < playerCount; i++) {
    players.push({
      id: `bot_${i}`,
      name: BOT_NAMES[i - 1] || `Bot ${i}`,
      isBot: true,
      hand: [],
      totalScore: 0,
      roundPenalty: 0,
      avatar: BOT_AVATARS[i - 1] || '🤖',
    });
  }

  return startRound(players, 1);
}

/**
 * Starts a new round, dealing 7 fresh cards to each player
 */
export function startRound(players: Player[], roundNumber: number): GameState {
  let deck = shuffleDeck(createDeck());

  // Deal 7 cards to each player
  const updatedPlayers = players.map((player) => {
    const hand = deck.slice(0, 7);
    deck = deck.slice(7);
    return {
      ...player,
      hand,
      roundPenalty: 0,
    };
  });

  // Flip top card for discard pile (ensure it's not a special card if possible for fair start)
  let initialCardIndex = 0;
  while (initialCardIndex < deck.length && (deck[initialCardIndex].rank === 'J' || deck[initialCardIndex].rank === '2')) {
    initialCardIndex++;
  }
  if (initialCardIndex >= deck.length) initialCardIndex = 0;

  const topCard = deck.splice(initialCardIndex, 1)[0];
  const discardPile = [topCard];

  return {
    players: updatedPlayers,
    currentPlayerIndex: 0,
    direction: 1,
    deck,
    discardPile,
    activeSuit: topCard.suit,
    pendingDrawCount: 0,
    hasDrawnThisTurn: false,
    status: 'playing',
    roundNumber,
    winner: null,
    statusMessage: `Round ${roundNumber} started! Top card: ${topCard.rank} of ${topCard.suit}`,
    pendingSuitPick: false,
    pendingJackCardIds: [],
  };
}

/**
 * Calculates the next player's index based on direction and skip steps
 */
export function getNextPlayerIndex(
  currentIndex: number,
  playerCount: number,
  direction: 1 | -1,
  steps: number = 1
): number {
  const total = playerCount;
  let next = (currentIndex + direction * steps) % total;
  if (next < 0) {
    next += total;
  }
  return next;
}

/**
 * Reshuffles discard pile back into deck when deck is low
 */
export function replenishDeckIfNeeded(deck: Card[], discardPile: Card[]): { deck: Card[]; discardPile: Card[] } {
  if (deck.length >= 2) {
    return { deck, discardPile };
  }

  if (discardPile.length <= 1) {
    // Both deck and discard pile exhausted; create new shuffled deck
    return {
      deck: shuffleDeck(createDeck()),
      discardPile,
    };
  }

  const topDiscard = discardPile[discardPile.length - 1];
  const cardsToReshuffle = discardPile.slice(0, discardPile.length - 1);
  const newDeck = shuffleDeck(cardsToReshuffle);

  return {
    deck: newDeck,
    discardPile: [topDiscard],
  };
}

/**
 * Plays one or multiple cards for a player
 */
export function playTurn(
  state: GameState,
  playerIndex: number,
  cardsToPlay: Card[],
  declaredSuit?: Suit
): GameState {
  const player = state.players[playerIndex];
  const topCard = state.discardPile[state.discardPile.length - 1];

  // Validation
  const validation = isValidMultiDrop(
    cardsToPlay,
    topCard,
    state.activeSuit,
    state.pendingDrawCount
  );

  if (!validation.valid) {
    return {
      ...state,
      statusMessage: validation.reason || 'Invalid card move!',
    };
  }

  // Remove cards from player's hand
  const playedIds = new Set(cardsToPlay.map((c) => c.id));
  const newHand = player.hand.filter((c) => !playedIds.has(c.id));

  const updatedPlayer: Player = {
    ...player,
    hand: newHand,
  };

  const newPlayers = [...state.players];
  newPlayers[playerIndex] = updatedPlayer;

  // New discard pile with played cards placed on top
  const newDiscardPile = [...state.discardPile, ...cardsToPlay];
  const leadCard = cardsToPlay[cardsToPlay.length - 1];
  const rank = leadCard.rank;

  // Determine new active suit
  let newActiveSuit = state.activeSuit;
  if (rank === 'J') {
    newActiveSuit = declaredSuit || leadCard.suit;
  } else {
    newActiveSuit = leadCard.suit;
  }

  // Handle special card mechanics
  let newPendingDraw = state.pendingDrawCount;
  let newDirection = state.direction;
  let stepSkips = 1; // Default next player

  if (rank === '2') {
    // Stack 2 cards for draw penalty
    newPendingDraw += 2 * cardsToPlay.length;
  } else if (rank === '8') {
    // Skip next player(s)
    stepSkips = 1 + cardsToPlay.length;
  } else if (rank === '10') {
    // Reverse direction: odd flips direction, even cancels out
    if (cardsToPlay.length % 2 === 1) {
      newDirection = (newDirection * -1) as 1 | -1;
    }
    // In 2-player games, reverse acts as a skip
    if (state.players.length === 2 && cardsToPlay.length % 2 === 1) {
      stepSkips = 2;
    }
  }

  // Check Round End condition (0 cards left)
  if (newHand.length === 0) {
    const scoredPlayers = calculateRoundPenalties(newPlayers, player.id);
    const gameOver = isMatchOver(scoredPlayers);

    return {
      ...state,
      players: scoredPlayers,
      discardPile: newDiscardPile,
      activeSuit: newActiveSuit,
      pendingDrawCount: 0,
      hasDrawnThisTurn: false,
      status: gameOver ? 'game_over' : 'round_over',
      winner: updatedPlayer,
      statusMessage: `${player.name} emptied their hand and won Round ${state.roundNumber}!`,
      pendingSuitPick: false,
    };
  }

  // Move turn to next player
  const nextPlayerIdx = getNextPlayerIndex(
    playerIndex,
    state.players.length,
    newDirection,
    stepSkips
  );

  return {
    ...state,
    players: newPlayers,
    discardPile: newDiscardPile,
    activeSuit: newActiveSuit,
    pendingDrawCount: newPendingDraw,
    direction: newDirection,
    currentPlayerIndex: nextPlayerIdx,
    hasDrawnThisTurn: false,
    statusMessage: `${player.name} played ${cardsToPlay.length} card(s) [${rank}]. Next: ${newPlayers[nextPlayerIdx].name}`,
    pendingSuitPick: false,
    pendingJackCardIds: [],
  };
}

/**
 * Handles drawing cards (either normal draw or taking accumulated Draw-2 penalty)
 */
export function drawTurn(state: GameState, playerIndex: number): GameState {
  const player = state.players[playerIndex];
  let { deck, discardPile } = replenishDeckIfNeeded(state.deck, state.discardPile);

  // If there's an active penalty stack (+2, +4, etc.)
  if (state.pendingDrawCount > 0) {
    const drawTotal = state.pendingDrawCount;
    const drawnCards: Card[] = [];

    for (let i = 0; i < drawTotal; i++) {
      if (deck.length === 0) {
        const replenished = replenishDeckIfNeeded(deck, discardPile);
        deck = replenished.deck;
        discardPile = replenished.discardPile;
      }
      if (deck.length > 0) {
        drawnCards.push(deck.pop()!);
      }
    }

    const updatedPlayer: Player = {
      ...player,
      hand: [...player.hand, ...drawnCards],
    };

    const newPlayers = [...state.players];
    newPlayers[playerIndex] = updatedPlayer;

    // After taking the penalty, turn automatically passes
    const nextPlayerIdx = getNextPlayerIndex(
      playerIndex,
      state.players.length,
      state.direction,
      1
    );

    return {
      ...state,
      deck,
      discardPile,
      players: newPlayers,
      pendingDrawCount: 0,
      currentPlayerIndex: nextPlayerIdx,
      hasDrawnThisTurn: false,
      statusMessage: `${player.name} drew ${drawnCards.length} penalty card(s). Next: ${newPlayers[nextPlayerIdx].name}`,
    };
  }

  // Normal turn draw: draw 1 card
  if (deck.length === 0) {
    const replenished = replenishDeckIfNeeded(deck, discardPile);
    deck = replenished.deck;
    discardPile = replenished.discardPile;
  }

  if (deck.length === 0) {
    return {
      ...state,
      statusMessage: 'No cards left in deck to draw!',
    };
  }

  const drawnCard = deck.pop()!;
  const updatedPlayer: Player = {
    ...player,
    hand: [...player.hand, drawnCard],
  };

  const newPlayers = [...state.players];
  newPlayers[playerIndex] = updatedPlayer;

  return {
    ...state,
    deck,
    discardPile,
    players: newPlayers,
    hasDrawnThisTurn: true,
    statusMessage: `${player.name} drew a card. You can play it or pass.`,
  };
}

/**
 * Passes turn after drawing a card
 */
export function passTurn(state: GameState, playerIndex: number): GameState {
  const nextPlayerIdx = getNextPlayerIndex(
    playerIndex,
    state.players.length,
    state.direction,
    1
  );

  return {
    ...state,
    currentPlayerIndex: nextPlayerIdx,
    hasDrawnThisTurn: false,
    statusMessage: `${state.players[playerIndex].name} passed. Next: ${state.players[nextPlayerIdx].name}`,
  };
}
