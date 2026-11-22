import React, { useState, useEffect, useRef } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Card, GameState, Player, Suit } from '../types/game';
import {
  initNewMatch,
  startRound,
  playTurn,
  drawTurn,
  passTurn,
} from '../game/gameEngine';
import { isCardPlayable, isValidMultiDrop, getPlayerStandings } from '../game/rules';
import { decideBotMove } from '../game/botAI';
import { CardComponent } from '../components/CardComponent';
import { DrawPile } from '../components/DrawPile';
import { DiscardPile } from '../components/DiscardPile';
import { BotSeat } from '../components/BotSeat';
import { SuitPickerModal } from '../components/SuitPickerModal';
import { RoundOverModal } from '../components/RoundOverModal';
import { GameOverModal } from '../components/GameOverModal';
import { saveMatchToFirebase } from '../services/firebase';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import {
  triggerCardPlayHaptic,
  triggerCardSelectHaptic,
  triggerSpecialCardHaptic,
} from '../utils/haptics';

interface GameScreenProps {
  playerCount: number;
  playerName: string;
  onExit: () => void;
  onOpenRules: () => void;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  playerCount,
  playerName,
  onExit,
  onOpenRules,
}) => {
  // Game State
  const [gameState, setGameState] = useState<GameState>(() =>
    initNewMatch(playerCount, playerName)
  );

  // Selected cards in human player's hand (for single or multi-drop)
  const [selectedCardIds, setSelectedCardIds] = useState<string[]>([]);

  // Modals
  const [showSuitPicker, setShowSuitPicker] = useState<boolean>(false);
  const [isSavedToFirebase, setIsSavedToFirebase] = useState<boolean>(false);

  // Reference for bot turn timer to prevent memory leaks
  const botTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const humanPlayer = gameState.players[0];
  const isHumanTurn =
    gameState.currentPlayerIndex === 0 && gameState.status === 'playing';
  const topCard =
    gameState.discardPile[gameState.discardPile.length - 1] || null;

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (botTimerRef.current) clearTimeout(botTimerRef.current);
    };
  }, []);

  // AI Bot Turn Loop
  useEffect(() => {
    if (gameState.status !== 'playing') return;

    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (currentPlayer && currentPlayer.isBot) {
      if (botTimerRef.current) clearTimeout(botTimerRef.current);

      botTimerRef.current = setTimeout(() => {
        executeBotTurn(gameState.currentPlayerIndex);
      }, 1000); // 1-second natural delay for bot thinking
    }
  }, [gameState.currentPlayerIndex, gameState.status]);

  // Handle Game Over: Save to Firebase
  useEffect(() => {
    if (gameState.status === 'game_over' && !isSavedToFirebase) {
      const standings = getPlayerStandings(gameState.players);
      const champion = standings[0];

      saveMatchToFirebase({
        id: `match_${Date.now()}`,
        date:
          new Date().toLocaleDateString() +
          ' ' +
          new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        roundsPlayed: gameState.roundNumber,
        winner: {
          name: champion.name,
          score: champion.totalScore,
        },
        players: standings.map((p) => ({
          name: p.name,
          isBot: p.isBot,
          score: p.totalScore,
          rank: p.rank,
        })),
      }).then(() => {
        setIsSavedToFirebase(true);
      });
    }
  }, [gameState.status]);

  /**
   * Executes AI Bot turn
   */
  const executeBotTurn = (botIndex: number) => {
    setGameState((prevState) => {
      if (prevState.status !== 'playing' || prevState.currentPlayerIndex !== botIndex) {
        return prevState;
      }

      const bot = prevState.players[botIndex];
      const currentTopCard =
        prevState.discardPile[prevState.discardPile.length - 1] || null;

      const decision = decideBotMove(
        bot,
        currentTopCard,
        prevState.activeSuit,
        prevState.pendingDrawCount,
        prevState.hasDrawnThisTurn
      );

      if (decision.action === 'play' && decision.cardsToPlay && decision.cardsToPlay.length > 0) {
        return playTurn(
          prevState,
          botIndex,
          decision.cardsToPlay,
          decision.declaredSuit
        );
      } else if (decision.action === 'draw') {
        return drawTurn(prevState, botIndex);
      } else {
        return passTurn(prevState, botIndex);
      }
    });
  };

  /**
   * Handles user card selection (single or multi-drop)
   */
  const handleCardPress = (card: Card) => {
    if (!isHumanTurn) return;
    triggerCardSelectHaptic();

    if (selectedCardIds.includes(card.id)) {
      // Deselect card
      setSelectedCardIds(selectedCardIds.filter((id) => id !== card.id));
    } else {
      // Check if trying to multi-select with existing selection
      if (selectedCardIds.length > 0) {
        const firstSelectedCard = humanPlayer.hand.find(
          (c) => c.id === selectedCardIds[0]
        );
        if (firstSelectedCard && firstSelectedCard.rank === card.rank) {
          // Same rank: add to multi-card drop
          setSelectedCardIds([...selectedCardIds, card.id]);
        } else {
          // Different rank: replace selection
          setSelectedCardIds([card.id]);
        }
      } else {
        setSelectedCardIds([card.id]);
      }
    }
  };

  /**
   * Validates if current selection is ready to play
   */
  const selectedCards = humanPlayer.hand.filter((c) =>
    selectedCardIds.includes(c.id)
  );

  const selectionValidation =
    selectedCards.length > 0
      ? isValidMultiDrop(
          selectedCards,
          topCard,
          gameState.activeSuit,
          gameState.pendingDrawCount
        )
      : { valid: false };

  /**
   * Plays the selected card(s)
   */
  const handlePlaySelected = () => {
    if (!isHumanTurn || !selectionValidation.valid) return;

    // If played card is a Jack (Wildcard), prompt human player to select new active suit
    const isJack = selectedCards[0].rank === 'J';
    if (isJack) {
      setShowSuitPicker(true);
      return;
    }

    triggerCardPlayHaptic();
    setGameState((prev) => playTurn(prev, 0, selectedCards));
    setSelectedCardIds([]);
  };

  /**
   * Called when suit is selected from SuitPickerModal
   */
  const handleSuitSelected = (declaredSuit: Suit) => {
    setShowSuitPicker(false);
    triggerSpecialCardHaptic();
    setGameState((prev) => playTurn(prev, 0, selectedCards, declaredSuit));
    setSelectedCardIds([]);
  };

  /**
   * Human draws card(s) from deck
   */
  const handleDraw = () => {
    if (!isHumanTurn) return;
    triggerCardPlayHaptic();
    setGameState((prev) => drawTurn(prev, 0));
  };

  /**
   * Human passes turn (available after drawing 1 card)
   */
  const handlePass = () => {
    if (!isHumanTurn || !gameState.hasDrawnThisTurn) return;
    triggerCardPlayHaptic();
    setGameState((prev) => passTurn(prev, 0));
    setSelectedCardIds([]);
  };

  /**
   * Moves to next round
   */
  const handleNextRound = () => {
    setGameState((prev) => startRound(prev.players, prev.roundNumber + 1));
    setSelectedCardIds([]);
  };

  /**
   * Rematch: restarts match with 0 score
   */
  const handleRematch = () => {
    setIsSavedToFirebase(false);
    setGameState(initNewMatch(playerCount, playerName));
    setSelectedCardIds([]);
  };

  /**
   * Restart prompt
   */
  const handleRestartPrompt = () => {
    Alert.alert(
      'Restart Game',
      'Are you sure you want to restart this match from Round 1?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Restart',
          style: 'destructive',
          onPress: handleRematch,
        },
      ]
    );
  };

  // Bot opponents list (players 1..n)
  const botPlayers = gameState.players.slice(1);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. Header Toolbar */}
      <View style={styles.header}>
        <Pressable onPress={onExit} style={styles.headerBtn}>
          <Text style={styles.headerBtnText}>← Menu</Text>
        </Pressable>

        <View style={styles.headerCenter}>
          <Text style={styles.roundText}>Round {gameState.roundNumber}</Text>
          <View style={styles.directionBadge}>
            <Text style={styles.directionText}>
              {gameState.direction === 1 ? '⟳ Clockwise' : '⟲ Counter'}
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <Pressable onPress={onOpenRules} style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>📖</Text>
          </Pressable>
          <Pressable onPress={handleRestartPrompt} style={styles.iconBtn}>
            <Text style={styles.iconBtnText}>↺</Text>
          </Pressable>
        </View>
      </View>

      {/* 2. Opponents Bar (Bots) */}
      <View style={styles.botRow}>
        {botPlayers.map((bot, index) => {
          const isTurn = gameState.currentPlayerIndex === index + 1;
          return (
            <BotSeat
              key={bot.id}
              player={bot}
              isCurrentTurn={isTurn}
            />
          );
        })}
      </View>

      {/* 3. Poker Felt Table Area */}
      <View style={styles.tableFelt}>
        <View style={styles.innerFeltRing}>
          {/* Deck & Discard Center */}
          <View style={styles.tableCenterRow}>
            {/* Draw Pile */}
            <DrawPile
              cardCount={gameState.deck.length}
              isPlayerTurn={isHumanTurn}
              canDraw={!gameState.hasDrawnThisTurn || gameState.pendingDrawCount > 0}
              onDraw={handleDraw}
            />

            {/* Discard Pile */}
            <DiscardPile
              cards={gameState.discardPile}
              activeSuit={gameState.activeSuit}
              pendingDrawCount={gameState.pendingDrawCount}
            />
          </View>

          {/* Status Message Banner */}
          <View style={styles.statusBanner}>
            <Text style={styles.statusText} numberOfLines={2}>
              {gameState.statusMessage}
            </Text>
          </View>
        </View>
      </View>

      {/* 4. Player Controls Bar */}
      <View style={styles.controlsBar}>
        <View style={styles.playerMeta}>
          <Text style={styles.humanName}>👑 {humanPlayer.name}</Text>
          <View style={styles.scorePill}>
            <Text style={styles.scorePillText}>
              {humanPlayer.totalScore} / 502 pts
            </Text>
          </View>
        </View>

        <View style={styles.actionButtonsRow}>
          {gameState.hasDrawnThisTurn ? (
            <Pressable
              onPress={handlePass}
              disabled={!isHumanTurn}
              style={[styles.passBtn, !isHumanTurn && styles.btnDisabled]}
            >
              <Text style={styles.passBtnText}>Pass Turn</Text>
            </Pressable>
          ) : (
            <Pressable
              onPress={handleDraw}
              disabled={!isHumanTurn}
              style={[
                styles.drawBtn,
                !isHumanTurn && styles.btnDisabled,
                gameState.pendingDrawCount > 0 && styles.drawPenaltyBtn,
              ]}
            >
              <Text style={styles.drawBtnText}>
                {gameState.pendingDrawCount > 0
                  ? `Take +${gameState.pendingDrawCount}`
                  : 'Draw Card'}
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handlePlaySelected}
            disabled={!isHumanTurn || !selectionValidation.valid}
            style={[
              styles.playBtn,
              (!isHumanTurn || !selectionValidation.valid) && styles.btnDisabled,
            ]}
          >
            <Text style={styles.playBtnText}>
              {selectedCards.length > 1
                ? `Play Drop (${selectedCards.length})`
                : 'Play Card'}
            </Text>
          </Pressable>
        </View>
      </View>

      {/* 5. Player's Hand Cards (Horizontal Scroll) */}
      <View style={styles.handContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.handScroll}
        >
          {humanPlayer.hand.map((card) => {
            const isSelected = selectedCardIds.includes(card.id);
            const isPlayable =
              isHumanTurn &&
              isCardPlayable(
                card,
                topCard,
                gameState.activeSuit,
                gameState.pendingDrawCount
              );

            return (
              <View key={card.id} style={styles.cardWrapper}>
                <CardComponent
                  card={card}
                  isSelected={isSelected}
                  isPlayable={isPlayable}
                  disabled={!isHumanTurn}
                  onPress={() => handleCardPress(card)}
                  size="md"
                />
              </View>
            );
          })}
        </ScrollView>
      </View>

      {/* Suit Picker Modal (When Jack played) */}
      <SuitPickerModal
        visible={showSuitPicker}
        onSelectSuit={handleSuitSelected}
      />

      {/* Round Over Modal */}
      <RoundOverModal
        visible={gameState.status === 'round_over'}
        roundNumber={gameState.roundNumber}
        winner={gameState.winner}
        players={gameState.players}
        onNextRound={handleNextRound}
      />

      {/* Game Over Modal (502 points reached) */}
      <GameOverModal
        visible={gameState.status === 'game_over'}
        players={gameState.players}
        roundsPlayed={gameState.roundNumber}
        isSavedToFirebase={isSavedToFirebase}
        onRematch={handleRematch}
        onExitMenu={onExit}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
  },
  headerBtn: {
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  headerBtnText: {
    color: COLORS.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  headerCenter: {
    alignItems: 'center',
  },
  roundText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  directionBadge: {
    backgroundColor: COLORS.surfaceLight,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: RADIUS.full,
    marginTop: 2,
  },
  directionText: {
    color: COLORS.accentGold,
    fontSize: 9,
    fontWeight: '700',
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    padding: 4,
  },
  iconBtnText: {
    fontSize: 18,
  },
  botRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    gap: 8,
  },
  tableFelt: {
    flex: 1,
    marginHorizontal: SPACING.sm,
    marginVertical: SPACING.xs,
    backgroundColor: COLORS.tableFelt,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.surfaceBorder,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  innerFeltRing: {
    width: '94%',
    height: '92%',
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    backgroundColor: COLORS.tableFeltInner,
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.md,
  },
  tableCenterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  statusBanner: {
    backgroundColor: 'rgba(10, 14, 26, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    maxWidth: '90%',
  },
  statusText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceBorder,
  },
  playerMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  humanName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  scorePill: {
    backgroundColor: 'rgba(239, 68, 68, 0.15)',
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  scorePillText: {
    color: '#f87171',
    fontSize: 10,
    fontWeight: '800',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  drawBtn: {
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  drawPenaltyBtn: {
    backgroundColor: 'rgba(239, 68, 68, 0.3)',
    borderColor: COLORS.danger,
  },
  drawBtnText: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  passBtn: {
    backgroundColor: COLORS.warning,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  passBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '700',
  },
  playBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  playBtnText: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '800',
  },
  btnDisabled: {
    opacity: 0.4,
  },
  handContainer: {
    height: 110,
    backgroundColor: COLORS.surface,
    paddingVertical: SPACING.xs,
    justifyContent: 'center',
  },
  handScroll: {
    paddingHorizontal: SPACING.md,
    alignItems: 'center',
    gap: 6,
  },
  cardWrapper: {
    marginRight: 2,
  },
});
