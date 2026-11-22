import React, { useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Pressable,
  TextInput,
  ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { triggerCardPlayHaptic } from '../utils/haptics';

interface HomeScreenProps {
  onStartGame: (playerCount: number, playerName: string) => void;
  onOpenRules: () => void;
  onOpenHistory: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartGame,
  onOpenRules,
  onOpenHistory,
}) => {
  const [playerCount, setPlayerCount] = useState<number>(3);
  const [playerName, setPlayerName] = useState<string>('Player 1');

  const handleStart = () => {
    triggerCardPlayHaptic();
    onStartGame(playerCount, playerName.trim() || 'Player 1');
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        {/* Logo and Brand Header */}
        <View style={styles.brandContainer}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>MOBILE CARD ARENA</Text>
          </View>
          <Text style={styles.title}>502</Text>
          <Text style={styles.subtitle}>SHEDDING & SURVIVAL CARD GAME</Text>
          <View style={styles.accentLine} />
        </View>

        {/* Feature Highlights Pills */}
        <View style={styles.pillRow}>
          <View style={styles.pill}>
            <Text style={styles.pillText}>⚡ Multi-Card Drops</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>🔥 Stackable 2s</Text>
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>🏆 502 Threshold</Text>
          </View>
        </View>

        {/* Game Setup Box */}
        <View style={styles.setupCard}>
          <Text style={styles.sectionHeading}>Player Setup</Text>

          {/* Name Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Your Display Name</Text>
            <TextInput
              style={styles.textInput}
              value={playerName}
              onChangeText={setPlayerName}
              placeholder="Enter name"
              placeholderTextColor={COLORS.textMuted}
              maxLength={15}
            />
          </View>

          {/* Number of Players Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>Total Players</Text>
            <View style={styles.playerCountRow}>
              {[2, 3, 4].map((count) => {
                const isSelected = playerCount === count;
                return (
                  <Pressable
                    key={count}
                    onPress={() => setPlayerCount(count)}
                    style={[
                      styles.countButton,
                      isSelected && styles.countButtonSelected,
                    ]}
                  >
                    <Text
                      style={[
                        styles.countButtonText,
                        isSelected && styles.countButtonTextSelected,
                      ]}
                    >
                      {count} Players
                    </Text>
                    <Text
                      style={[
                        styles.countButtonSub,
                        isSelected && styles.countButtonSubSelected,
                      ]}
                    >
                      (1 vs {count - 1} Bots)
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* Start Game Button */}
          <Pressable
            onPress={handleStart}
            style={({ pressed }) => [
              styles.startButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.startButtonText}>PLAY GAME ➔</Text>
          </Pressable>
        </View>

        {/* Secondary Navigation */}
        <View style={styles.menuGroup}>
          <Pressable
            onPress={onOpenRules}
            style={({ pressed }) => [styles.secondaryButton, pressed && styles.buttonPressed]}
          >
            <Text style={styles.secondaryButtonIcon}>📖</Text>
            <View style={styles.buttonTextCol}>
              <Text style={styles.secondaryButtonTitle}>How to Play</Text>
              <Text style={styles.secondaryButtonDesc}>Card values, action cards & rules</Text>
            </View>
          </Pressable>

          <Pressable
            onPress={onOpenHistory}
            style={({ pressed }) => [
              styles.secondaryButton,
              styles.bonusButton,
              pressed && styles.buttonPressed,
            ]}
          >
            <Text style={styles.secondaryButtonIcon}>🔥</Text>
            <View style={styles.buttonTextCol}>
              <Text style={styles.secondaryButtonTitle}>
                Match History <Text style={styles.bonusTag}>Bonus Task</Text>
              </Text>
              <Text style={styles.secondaryButtonDesc}>
                View past game results from Firebase
              </Text>
            </View>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandContainer: {
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  badge: {
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
    borderColor: COLORS.primary,
    borderWidth: 1,
    borderRadius: RADIUS.full,
    paddingHorizontal: 12,
    paddingVertical: 3,
    marginBottom: 6,
  },
  badgeText: {
    color: COLORS.primary,
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 56,
    fontWeight: '900',
    color: '#ffffff',
    letterSpacing: 2,
    lineHeight: 64,
  },
  subtitle: {
    color: COLORS.accentGold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 2,
    marginTop: 2,
  },
  accentLine: {
    width: 60,
    height: 3,
    backgroundColor: COLORS.accentGold,
    borderRadius: 2,
    marginTop: SPACING.sm,
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
    marginVertical: SPACING.sm,
  },
  pill: {
    backgroundColor: COLORS.surface,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  pillText: {
    color: COLORS.textSecondary,
    fontSize: 10,
    fontWeight: '700',
  },
  setupCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorder,
    padding: SPACING.lg,
    marginVertical: SPACING.md,
  },
  sectionHeading: {
    color: COLORS.textPrimary,
    fontSize: 16,
    fontWeight: '800',
    marginBottom: SPACING.md,
  },
  inputGroup: {
    marginBottom: SPACING.md,
  },
  inputLabel: {
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  textInput: {
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '600',
  },
  playerCountRow: {
    flexDirection: 'row',
    gap: 8,
  },
  countButton: {
    flex: 1,
    backgroundColor: COLORS.surfaceLight,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  countButtonSelected: {
    borderColor: COLORS.primary,
    backgroundColor: 'rgba(59, 130, 246, 0.2)',
  },
  countButtonText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  countButtonTextSelected: {
    color: '#ffffff',
  },
  countButtonSub: {
    color: COLORS.textMuted,
    fontSize: 9,
    marginTop: 2,
  },
  countButtonSubSelected: {
    color: COLORS.primary,
  },
  startButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    marginTop: SPACING.xs,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 6,
  },
  startButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 1,
  },
  buttonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  menuGroup: {
    width: '100%',
    maxWidth: 380,
    gap: SPACING.sm,
  },
  secondaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
  },
  bonusButton: {
    borderColor: 'rgba(245, 158, 11, 0.4)',
    backgroundColor: 'rgba(245, 158, 11, 0.05)',
  },
  secondaryButtonIcon: {
    fontSize: 24,
    marginRight: SPACING.md,
  },
  buttonTextCol: {
    flex: 1,
  },
  secondaryButtonTitle: {
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  secondaryButtonDesc: {
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  bonusTag: {
    color: COLORS.accentGold,
    fontSize: 10,
    fontWeight: '800',
  },
});
