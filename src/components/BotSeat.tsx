import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Player } from '../types/game';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

interface BotSeatProps {
  player: Player;
  isCurrentTurn: boolean;
  position?: 'top' | 'left' | 'right';
}

export const BotSeat: React.FC<BotSeatProps> = ({
  player,
  isCurrentTurn,
}) => {
  return (
    <View style={[styles.container, isCurrentTurn && styles.activeTurnContainer]}>
      {/* Bot Avatar Circle */}
      <View style={[styles.avatarCircle, isCurrentTurn && styles.activeAvatar]}>
        <Text style={styles.avatarEmoji}>{player.avatar}</Text>
        {isCurrentTurn && (
          <View style={styles.thinkingDot} />
        )}
      </View>

      {/* Name and Card Count */}
      <View style={styles.infoContainer}>
        <Text style={[styles.playerName, isCurrentTurn && styles.activePlayerName]} numberOfLines={1}>
          {player.name}
        </Text>
        <View style={styles.badgeRow}>
          <View style={styles.cardsPill}>
            <Text style={styles.cardsPillText}>🃏 {player.hand.length}</Text>
          </View>
          <View style={styles.scorePill}>
            <Text style={styles.scorePillText}>{player.totalScore}/502</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(22, 34, 56, 0.85)',
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorder,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.xs,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  activeTurnContainer: {
    borderColor: COLORS.accentGold,
    backgroundColor: 'rgba(30, 41, 59, 0.95)',
    shadowColor: COLORS.accentGold,
    shadowOpacity: 0.6,
    shadowRadius: 8,
    elevation: 6,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.surfaceLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.xs,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  activeAvatar: {
    borderColor: COLORS.accentGold,
    backgroundColor: '#1e293b',
  },
  avatarEmoji: {
    fontSize: 18,
  },
  thinkingDot: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLORS.accentGold,
    borderWidth: 1.5,
    borderColor: '#ffffff',
  },
  infoContainer: {
    justifyContent: 'center',
  },
  playerName: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  activePlayerName: {
    color: COLORS.accentGold,
    fontWeight: '900',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  cardsPill: {
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.sm,
    paddingHorizontal: 4,
    paddingVertical: 1,
  },
  cardsPillText: {
    color: COLORS.textPrimary,
    fontSize: 9,
    fontWeight: '800',
  },
  scorePill: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    borderRadius: RADIUS.sm,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderWidth: 0.5,
    borderColor: 'rgba(239, 68, 68, 0.5)',
  },
  scorePillText: {
    color: '#f87171',
    fontSize: 9,
    fontWeight: '700',
  },
});
