import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Text, Modal, Pressable, ScrollView } from 'react-native';
import LottieView from 'lottie-react-native';
import { Player } from '../types/game';
import { getPlayerStandings } from '../game/rules';
import { COLORS, RADIUS, SPACING } from '../constants/theme';
import { triggerRoundOverHaptic } from '../utils/haptics';

interface GameOverModalProps {
  visible: boolean;
  players: Player[];
  roundsPlayed: number;
  isSavedToFirebase: boolean;
  onRematch: () => void;
  onExitMenu: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  visible,
  players,
  roundsPlayed,
  isSavedToFirebase,
  onRematch,
  onExitMenu,
}) => {
  const standings = getPlayerStandings(players);
  const champion = standings[0];
  const lottieRef = useRef<LottieView>(null);

  useEffect(() => {
    if (visible) {
      triggerRoundOverHaptic(champion.id === 'human_player');
      lottieRef.current?.play();
    }
  }, [visible, champion]);

  const getRankBadge = (rank: number) => {
    switch (rank) {
      case 1:
        return '🥇 1st Place';
      case 2:
        return '🥈 2nd Place';
      case 3:
        return '🥉 3rd Place';
      default:
        return `#${rank}`;
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.overlay}>
        <View style={styles.card}>
          {/* Lottie Animation Header */}
          <View style={styles.animationContainer}>
            <LottieView
              ref={lottieRef}
              source={require('../../assets/celebration.json')}
              autoPlay
              loop
              style={styles.lottie}
            />
          </View>

          {/* Title */}
          <View style={styles.thresholdBadge}>
            <Text style={styles.thresholdText}>502 THRESHOLD REACHED</Text>
          </View>

          <Text style={styles.championTitle}>
            🏆 {champion.name} Wins!
          </Text>
          <Text style={styles.championSubtitle}>
            Lowest penalty score after {roundsPlayed} rounds: {champion.totalScore} pts
          </Text>

          {/* Standings List */}
          <ScrollView style={styles.standingsScroll} contentContainerStyle={styles.standingsContainer}>
            {standings.map((player) => {
              const isEliminated = player.totalScore >= 502;
              return (
                <View
                  key={player.id}
                  style={[
                    styles.standingRow,
                    player.rank === 1 && styles.firstPlaceRow,
                    isEliminated && styles.eliminatedRow,
                  ]}
                >
                  <View style={styles.rankCol}>
                    <Text style={styles.rankBadgeText}>{getRankBadge(player.rank)}</Text>
                  </View>
                  <View style={styles.playerCol}>
                    <Text style={styles.playerName} numberOfLines={1}>
                      {player.avatar} {player.name}
                    </Text>
                    {isEliminated && (
                      <Text style={styles.eliminatedText}>Busted 502+ pts</Text>
                    )}
                  </View>
                  <View style={styles.scoreCol}>
                    <Text style={[styles.finalScore, player.rank === 1 ? styles.textChampion : null]}>
                      {player.totalScore} pts
                    </Text>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* Firebase Saved Indicator */}
          <View style={styles.firebaseStatus}>
            <Text style={styles.firebaseIcon}>🔥</Text>
            <Text style={styles.firebaseText}>
              {isSavedToFirebase
                ? 'Match saved to Firebase History'
                : 'Match saved locally'}
            </Text>
          </View>

          {/* Action Buttons */}
          <View style={styles.buttonGroup}>
            <Pressable
              onPress={onRematch}
              style={({ pressed }) => [styles.rematchButton, pressed && styles.pressed]}
            >
              <Text style={styles.rematchButtonText}>Play Rematch 🔄</Text>
            </Pressable>

            <Pressable
              onPress={onExitMenu}
              style={({ pressed }) => [styles.exitButton, pressed && styles.pressed]}
            >
              <Text style={styles.exitButtonText}>Main Menu 🏠</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.md,
  },
  card: {
    width: '92%',
    maxWidth: 390,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.accentGold,
    padding: SPACING.lg,
    alignItems: 'center',
    shadowColor: COLORS.accentGold,
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 12,
  },
  animationContainer: {
    width: 90,
    height: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lottie: {
    width: 90,
    height: 90,
  },
  thresholdBadge: {
    backgroundColor: COLORS.danger,
    paddingHorizontal: SPACING.md,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.xs,
  },
  thresholdText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '900',
    letterSpacing: 1,
  },
  championTitle: {
    color: COLORS.accentGold,
    fontSize: 22,
    fontWeight: '900',
    marginTop: 4,
  },
  championSubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  standingsScroll: {
    width: '100%',
    maxHeight: 180,
    marginVertical: SPACING.xs,
  },
  standingsContainer: {
    gap: SPACING.xs,
  },
  standingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    paddingHorizontal: SPACING.sm,
    paddingVertical: SPACING.sm,
  },
  firstPlaceRow: {
    borderColor: COLORS.accentGold,
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
  },
  eliminatedRow: {
    borderColor: 'rgba(239, 68, 68, 0.4)',
  },
  rankCol: {
    width: 85,
  },
  rankBadgeText: {
    color: COLORS.accentGold,
    fontSize: 11,
    fontWeight: '800',
  },
  playerCol: {
    flex: 1,
  },
  playerName: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  eliminatedText: {
    color: COLORS.danger,
    fontSize: 10,
    fontWeight: '600',
  },
  scoreCol: {
    alignItems: 'flex-end',
  },
  finalScore: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '800',
  },
  textChampion: {
    color: COLORS.accentGold,
  },
  firebaseStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    borderRadius: RADIUS.full,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    marginTop: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
  },
  firebaseIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  firebaseText: {
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  buttonGroup: {
    width: '100%',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  rematchButton: {
    width: '100%',
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
  },
  rematchButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '800',
  },
  exitButton: {
    width: '100%',
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorder,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.sm,
    alignItems: 'center',
  },
  exitButtonText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
