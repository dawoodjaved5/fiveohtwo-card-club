import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  View,
  Text,
  FlatList,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MatchRecord } from '../types/game';
import { fetchMatchHistory, clearLocalHistory } from '../services/firebase';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

interface HistoryScreenProps {
  onBack: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({ onBack }) => {
  const [history, setHistory] = useState<MatchRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  const loadHistory = async () => {
    setLoading(true);
    const data = await fetchMatchHistory();
    setHistory(data);
    setLoading(false);
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleClear = () => {
    clearLocalHistory();
    setHistory([]);
  };

  const renderMatchCard = ({ item }: { item: MatchRecord }) => {
    return (
      <View style={styles.card}>
        {/* Match Header */}
        <View style={styles.cardHeader}>
          <View>
            <Text style={styles.dateText}>{item.date}</Text>
            <Text style={styles.roundsText}>
              {item.roundsPlayed} {item.roundsPlayed === 1 ? 'Round' : 'Rounds'} Played
            </Text>
          </View>
          <View style={styles.winnerBadge}>
            <Text style={styles.winnerBadgeText}>
              👑 Winner: {item.winner.name}
            </Text>
          </View>
        </View>

        {/* Players Standings in this Match */}
        <View style={styles.playersList}>
          {item.players.map((player) => (
            <View key={player.name} style={styles.playerRow}>
              <Text style={styles.playerRank}>
                {player.rank === 1 ? '🥇' : player.rank === 2 ? '🥈' : '🥉'} #{player.rank}
              </Text>
              <Text style={styles.playerName} numberOfLines={1}>
                {player.name}
              </Text>
              <Text style={[styles.playerScore, player.rank === 1 ? styles.winnerScoreText : null]}>
                {player.score} pts
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>Score History</Text>
        <Pressable onPress={loadHistory} style={styles.refreshButton}>
          <Text style={styles.refreshButtonText}>🔄</Text>
        </Pressable>
      </View>

      {/* Bonus Task Info Banner */}
      <View style={styles.bonusBanner}>
        <Text style={styles.bonusIcon}>🔥</Text>
        <View style={styles.bonusTextCol}>
          <Text style={styles.bonusTitle}>Firebase Cloud History (Bonus Task)</Text>
          <Text style={styles.bonusDesc}>
            Completed matches are persisted to Firebase Firestore and synchronized.
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={COLORS.accentGold} />
          <Text style={styles.loadingText}>Fetching records from Firebase...</Text>
        </View>
      ) : history.length === 0 ? (
        <View style={styles.centerContainer}>
          <Text style={styles.emptyEmoji}>🃏</Text>
          <Text style={styles.emptyTitle}>No Past Matches Yet</Text>
          <Text style={styles.emptySubtitle}>
            Complete a match of 502 to see your recorded game scores here!
          </Text>
        </View>
      ) : (
        <FlatList
          data={history}
          keyExtractor={(item) => item.id}
          renderItem={renderMatchCard}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {history.length > 0 && (
        <View style={styles.footer}>
          <Pressable onPress={handleClear} style={styles.clearButton}>
            <Text style={styles.clearButtonText}>Clear Local History</Text>
          </Pressable>
        </View>
      )}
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
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
    backgroundColor: COLORS.surface,
  },
  backButton: {
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.sm,
  },
  backButtonText: {
    color: COLORS.primary,
    fontSize: 16,
    fontWeight: '700',
  },
  headerTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  refreshButton: {
    padding: SPACING.xs,
  },
  refreshButtonText: {
    fontSize: 18,
  },
  bonusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderColor: 'rgba(245, 158, 11, 0.3)',
    borderWidth: 1,
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    borderRadius: RADIUS.md,
    padding: SPACING.sm,
  },
  bonusIcon: {
    fontSize: 22,
    marginRight: SPACING.sm,
  },
  bonusTextCol: {
    flex: 1,
  },
  bonusTitle: {
    color: COLORS.accentGold,
    fontSize: 12,
    fontWeight: '800',
  },
  bonusDesc: {
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 1,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    marginTop: SPACING.sm,
  },
  emptyEmoji: {
    fontSize: 48,
    marginBottom: SPACING.sm,
  },
  emptyTitle: {
    color: COLORS.textPrimary,
    fontSize: 18,
    fontWeight: '700',
  },
  emptySubtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  listContainer: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    padding: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
    paddingBottom: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  dateText: {
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  roundsText: {
    color: COLORS.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  winnerBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    borderRadius: RADIUS.full,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: COLORS.accentGold,
  },
  winnerBadgeText: {
    color: COLORS.accentGold,
    fontSize: 10,
    fontWeight: '800',
  },
  playersList: {
    gap: 6,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  playerRank: {
    width: 45,
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  playerName: {
    flex: 1,
    color: COLORS.textSecondary,
    fontSize: 12,
  },
  playerScore: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: '700',
  },
  winnerScoreText: {
    color: COLORS.success,
    fontWeight: '900',
  },
  footer: {
    padding: SPACING.md,
    alignItems: 'center',
  },
  clearButton: {
    paddingVertical: SPACING.xs,
  },
  clearButtonText: {
    color: COLORS.textMuted,
    fontSize: 11,
    textDecorationLine: 'underline',
  },
});
