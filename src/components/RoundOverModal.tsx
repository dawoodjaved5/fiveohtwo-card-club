import React from 'react';
import { StyleSheet, View, Text, Modal, Pressable, ScrollView } from 'react-native';
import { Player } from '../types/game';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { triggerCardPlayHaptic } from '../utils/haptics';

interface RoundOverModalProps {
  visible: boolean;
  roundNumber: number;
  winner: Player | null;
  players: Player[];
  onNextRound: () => void;
}

export const RoundOverModal: React.FC<RoundOverModalProps> = ({
  visible,
  roundNumber,
  winner,
  players,
  onNextRound,
}) => {
  const handleNext = () => {
    triggerCardPlayHaptic();
    onNextRound();
  };

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.roundBadge}>
            <Text style={styles.roundBadgeText}>ROUND {roundNumber} COMPLETE</Text>
          </View>
          <Text style={styles.winnerTitle}>
            {winner?.avatar} {winner?.name} Won!
          </Text>
          <Text style={styles.winnerSubtitle}>
            0 penalty points awarded to the round winner
          </Text>

          {/* Scores Table */}
          <ScrollView style={styles.tableScroll} contentContainerStyle={styles.tableContainer}>
            {players.map((player) => {
              const isWinner = player.id === winner?.id;
              const progress = Math.min(player.totalScore / 502, 1);
              const progressPercent = Math.round(progress * 100);

              let progressColor = COLORS.success;
              if (player.totalScore >= 400) progressColor = COLORS.danger;
              else if (player.totalScore >= 250) progressColor = COLORS.warning;

              return (
                <View
                  key={player.id}
                  style={[styles.playerRow, isWinner && styles.winnerRow]}
                >
                  <View style={styles.playerHeader}>
                    <Text style={styles.avatar}>{player.avatar}</Text>
                    <Text style={styles.name} numberOfLines={1}>
                      {player.name}
                    </Text>
                    <View style={styles.roundPenaltyPill}>
                      <Text
                        style={[
                          styles.roundPenaltyText,
                          isWinner ? styles.textSuccess : styles.textDanger,
                        ]}
                      >
                        {isWinner ? '0 pts' : `+${player.roundPenalty} pts`}
                      </Text>
                    </View>
                  </View>

                  {/* Progress bar towards 502 */}
                  <View style={styles.progressBarWrapper}>
                    <View style={styles.progressBarBg}>
                      <View
                        style={[
                          styles.progressBarFill,
                          { width: `${progressPercent}%`, backgroundColor: progressColor },
                        ]}
                      />
                    </View>
                    <Text style={styles.scoreText}>
                      {player.totalScore} / 502
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Action Button */}
          <Pressable
            onPress={handleNext}
            style={({ pressed }) => [
              styles.nextButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.nextButtonText}>Start Round {roundNumber + 1} →</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  card: {
    width: '92%',
    maxWidth: 380,
    maxHeight: '85%',
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorder,
    padding: SPACING.lg,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  roundBadge: {
    backgroundColor: COLORS.surfaceLight,
    borderColor: COLORS.accentGold,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
  },
  roundBadgeText: {
    color: COLORS.accentGold,
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },
  winnerTitle: {
    color: COLORS.textPrimary,
    fontSize: 22,
    fontWeight: '800',
    marginTop: SPACING.sm,
  },
  winnerSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginBottom: SPACING.md,
  },
  tableScroll: {
    width: '100%',
    marginVertical: SPACING.xs,
  },
  tableContainer: {
    gap: SPACING.sm,
  },
  playerRow: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    padding: SPACING.sm,
  },
  winnerRow: {
    borderColor: COLORS.accentGold,
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
  },
  playerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  avatar: {
    fontSize: 16,
    marginRight: 6,
  },
  name: {
    flex: 1,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  roundPenaltyPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  roundPenaltyText: {
    fontSize: 11,
    fontWeight: '800',
  },
  textSuccess: {
    color: COLORS.success,
  },
  textDanger: {
    color: COLORS.danger,
  },
  progressBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressBarBg: {
    flex: 1,
    height: 7,
    backgroundColor: '#0f172a',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  scoreText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    width: 60,
    textAlign: 'right',
  },
  nextButton: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  nextButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
});
