import React from 'react';
import { StyleSheet, View, Text, ScrollView, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, RADIUS, SPACING } from '../constants/theme';

interface RulesScreenProps {
  onBack: () => void;
}

export const RulesScreen: React.FC<RulesScreenProps> = ({ onBack }) => {
  return (
    <SafeAreaView style={styles.safeArea}>
      {/* Top Header */}
      <View style={styles.header}>
        <Pressable onPress={onBack} style={styles.backButton}>
          <Text style={styles.backButtonText}>← Back</Text>
        </Pressable>
        <Text style={styles.headerTitle}>502 Card Rules</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.container}>
        {/* Card 1: Objective */}
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <Text style={styles.sectionIcon}>🎯</Text>
            <Text style={styles.sectionTitle}>Objective</Text>
          </View>
          <Text style={styles.bodyText}>
            502 is an exciting card shedding game. The goal each round is to be the first player
            to empty your hand of all 7 cards.
          </Text>
          <Text style={styles.bodyText}>
            Players with leftover cards in their hand accumulate <Text style={styles.boldRed}>penalty points</Text>.
            When any player reaches or exceeds <Text style={styles.boldRed}>502 penalty points</Text>, the match ends.
            The player with the <Text style={styles.boldGreen}>lowest score</Text> wins!
          </Text>
        </View>

        {/* Card 2: Gameplay */}
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <Text style={styles.sectionIcon}>🔄</Text>
            <Text style={styles.sectionTitle}>Gameplay & Matching</Text>
          </View>
          <Text style={styles.bodyText}>
            • On your turn, play a card that matches the <Text style={styles.boldWhite}>Suit</Text> or <Text style={styles.boldWhite}>Rank</Text> of the top card on the discard pile.
          </Text>
          <Text style={styles.bodyText}>
            • If you cannot play (or choose not to), you must <Text style={styles.boldWhite}>draw 1 card</Text> from the draw pile. If it is playable, you may play it immediately, or pass.
          </Text>
          <Text style={styles.bodyText}>
            • <Text style={styles.boldGold}>Multi-Card Drops:</Text> You can play multiple cards of the same rank together in a single turn (e.g. drop two 7s or three Kings) to shed cards quickly!
          </Text>
        </View>

        {/* Card 3: Special Cards */}
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <Text style={styles.sectionIcon}>⚡</Text>
            <Text style={styles.sectionTitle}>Special Action Cards</Text>
          </View>

          <View style={styles.ruleItem}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankBadgeText}>2</Text>
            </View>
            <View style={styles.ruleItemText}>
              <Text style={styles.ruleItemTitle}>Draw Two (Stackable)</Text>
              <Text style={styles.ruleItemDesc}>
                Forces the next player to draw 2 cards. If that player also has a 2, they can play it to stack +4 onto the subsequent player!
              </Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankBadgeText}>8</Text>
            </View>
            <View style={styles.ruleItemText}>
              <Text style={styles.ruleItemTitle}>Skip</Text>
              <Text style={styles.ruleItemDesc}>
                Skips the turn of the next player in line.
              </Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankBadgeText}>10</Text>
            </View>
            <View style={styles.ruleItemText}>
              <Text style={styles.ruleItemTitle}>Reverse</Text>
              <Text style={styles.ruleItemDesc}>
                Reverses the direction of play (clockwise ↔ counter-clockwise). In 2-player games, acts as a skip.
              </Text>
            </View>
          </View>

          <View style={styles.ruleItem}>
            <View style={styles.rankBadge}>
              <Text style={styles.rankBadgeText}>J</Text>
            </View>
            <View style={styles.ruleItemText}>
              <Text style={styles.ruleItemTitle}>Wildcard Jack</Text>
              <Text style={styles.ruleItemDesc}>
                Can be played on any card. The player declares a new active suit for subsequent plays.
              </Text>
            </View>
          </View>
        </View>

        {/* Card 4: Scoring */}
        <View style={styles.card}>
          <View style={styles.titleRow}>
            <Text style={styles.sectionIcon}>📊</Text>
            <Text style={styles.sectionTitle}>Penalty Point Values</Text>
          </View>
          <Text style={styles.bodyText}>
            Cards left in your hand when a round ends add to your penalty score:
          </Text>

          <View style={styles.pointRow}>
            <Text style={styles.pointLabel}>Number Cards (2 to 9):</Text>
            <Text style={styles.pointVal}>Face Value (2 to 9 pts)</Text>
          </View>
          <View style={styles.pointRow}>
            <Text style={styles.pointLabel}>Court Cards (10, Queen, King):</Text>
            <Text style={styles.pointVal}>10 pts each</Text>
          </View>
          <View style={styles.pointRow}>
            <Text style={styles.pointLabel}>Aces (A):</Text>
            <Text style={styles.pointVal}>15 pts each</Text>
          </View>
          <View style={styles.pointRow}>
            <Text style={styles.pointLabel}>Jacks (J - Wild):</Text>
            <Text style={styles.pointVal}>20 pts each (High Risk)</Text>
          </View>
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
  placeholder: {
    width: 50,
  },
  scroll: {
    flex: 1,
  },
  container: {
    padding: SPACING.md,
    gap: SPACING.md,
    paddingBottom: SPACING.xxl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.surfaceBorder,
    padding: SPACING.lg,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionIcon: {
    fontSize: 20,
    marginRight: 8,
  },
  sectionTitle: {
    color: COLORS.accentGold,
    fontSize: 17,
    fontWeight: '800',
  },
  bodyText: {
    color: COLORS.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 8,
  },
  boldWhite: {
    color: '#ffffff',
    fontWeight: '700',
  },
  boldGold: {
    color: COLORS.accentGold,
    fontWeight: '700',
  },
  boldRed: {
    color: COLORS.danger,
    fontWeight: '700',
  },
  boldGreen: {
    color: COLORS.success,
    fontWeight: '700',
  },
  ruleItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: SPACING.sm,
    backgroundColor: COLORS.surfaceLight,
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
  },
  rankBadge: {
    width: 28,
    height: 28,
    borderRadius: RADIUS.sm,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  rankBadgeText: {
    color: '#ffffff',
    fontWeight: '900',
    fontSize: 14,
  },
  ruleItemText: {
    flex: 1,
  },
  ruleItemTitle: {
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 13,
  },
  ruleItemDesc: {
    color: COLORS.textSecondary,
    fontSize: 12,
    marginTop: 2,
    lineHeight: 16,
  },
  pointRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceBorder,
  },
  pointLabel: {
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  pointVal: {
    color: COLORS.accentGold,
    fontSize: 13,
    fontWeight: '700',
  },
});
