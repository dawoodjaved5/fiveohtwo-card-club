import React from 'react';
import { StyleSheet, View, Text, Pressable } from 'react-native';
import { CardComponent } from './CardComponent';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

interface DrawPileProps {
  cardCount: number;
  isPlayerTurn: boolean;
  canDraw: boolean;
  onDraw: () => void;
}

export const DrawPile: React.FC<DrawPileProps> = ({
  cardCount,
  isPlayerTurn,
  canDraw,
  onDraw,
}) => {
  return (
    <Pressable
      onPress={onDraw}
      disabled={!isPlayerTurn || !canDraw}
      style={({ pressed }) => [
        styles.container,
        isPlayerTurn && canDraw && styles.activeGlow,
        pressed && styles.pressed,
      ]}
    >
      {/* Decorative stacked back shadow */}
      <View style={styles.shadowCard} />
      <CardComponent isFaceDown size="md" />

      {/* Card Count Badge */}
      <View style={styles.badge}>
        <Text style={styles.badgeText}>{cardCount}</Text>
      </View>

      {/* Helper label */}
      <View style={styles.actionLabelContainer}>
        <Text style={[styles.actionLabel, isPlayerTurn && canDraw ? styles.actionLabelActive : null]}>
          {isPlayerTurn && canDraw ? 'TAP TO DRAW' : 'DRAW PILE'}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginHorizontal: SPACING.md,
  },
  shadowCard: {
    position: 'absolute',
    width: 62,
    height: 92,
    borderRadius: RADIUS.md,
    backgroundColor: '#0f172a',
    transform: [{ translateX: -3 }, { translateY: 3 }],
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  activeGlow: {
    shadowColor: COLORS.primary,
    shadowOpacity: 0.8,
    shadowRadius: 10,
    elevation: 8,
  },
  pressed: {
    transform: [{ scale: 0.95 }],
  },
  badge: {
    position: 'absolute',
    top: -8,
    right: -8,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.full,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: '#ffffff',
    elevation: 5,
  },
  badgeText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
  },
  actionLabelContainer: {
    marginTop: 6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
  },
  actionLabel: {
    color: COLORS.textMuted,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  actionLabelActive: {
    color: COLORS.accentGold,
  },
});
