import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Card, Suit } from '../types/game';
import { CardComponent } from './CardComponent';
import { getSuitName, getSuitSymbol } from '../utils/deck';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

interface DiscardPileProps {
  cards: Card[];
  activeSuit: Suit;
  pendingDrawCount: number;
}

export const DiscardPile: React.FC<DiscardPileProps> = ({
  cards,
  activeSuit,
  pendingDrawCount,
}) => {
  const topCard = cards[cards.length - 1];
  const previousCard = cards.length > 1 ? cards[cards.length - 2] : null;
  const isSuitRed = activeSuit === 'hearts' || activeSuit === 'diamonds';

  return (
    <View style={styles.container}>
      {/* Underneath stacked card peek */}
      {previousCard && (
        <View style={styles.underCardWrapper}>
          <CardComponent card={previousCard} size="md" />
        </View>
      )}

      {/* Top Card */}
      {topCard ? (
        <View style={styles.topCardWrapper}>
          <CardComponent card={topCard} size="md" />
        </View>
      ) : (
        <View style={styles.emptySlot}>
          <Text style={styles.emptyText}>Empty</Text>
        </View>
      )}

      {/* Active Suit Indicator Badge */}
      <View style={styles.activeSuitBadge}>
        <Text style={[styles.suitIcon, { color: isSuitRed ? COLORS.suitRed : '#38bdf8' }]}>
          {getSuitSymbol(activeSuit)}
        </Text>
        <Text style={styles.suitLabel}>
          {getSuitName(activeSuit)}
        </Text>
      </View>

      {/* Pending Draw Penalty Stack Badge */}
      {pendingDrawCount > 0 && (
        <View style={styles.penaltyBadge}>
          <Text style={styles.penaltyText}>+{pendingDrawCount} DRAW STACK</Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginHorizontal: SPACING.md,
  },
  underCardWrapper: {
    position: 'absolute',
    transform: [{ rotate: '-6deg' }, { translateX: -3 }],
    opacity: 0.7,
  },
  topCardWrapper: {
    transform: [{ rotate: '2deg' }],
  },
  emptySlot: {
    width: 62,
    height: 92,
    borderRadius: RADIUS.md,
    borderWidth: 2,
    borderColor: COLORS.surfaceBorder,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    color: COLORS.textMuted,
    fontSize: 11,
  },
  activeSuitBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.9)',
    borderColor: COLORS.surfaceBorder,
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    marginTop: 6,
  },
  suitIcon: {
    fontSize: 13,
    fontWeight: 'bold',
    marginRight: 4,
  },
  suitLabel: {
    color: COLORS.textPrimary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  penaltyBadge: {
    position: 'absolute',
    top: -12,
    backgroundColor: COLORS.danger,
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1.5,
    borderColor: '#ffffff',
    shadowColor: COLORS.danger,
    shadowOpacity: 0.8,
    shadowRadius: 5,
    elevation: 6,
  },
  penaltyText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
