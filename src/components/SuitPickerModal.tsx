import React from "react";
import { StyleSheet, View, Text, Modal, Pressable } from "react-native";
import { Suit } from "../types/game";
import { getSuitName, getSuitSymbol, SUITS } from "../utils/deck";
import { COLORS, RADIUS, SPACING } from "../constants/theme";
import { triggerSpecialCardHaptic } from "../utils/haptics";

interface SuitPickerModalProps {
  visible: boolean;
  onSelectSuit: (suit: Suit) => void;
  onCancel: () => void;
}

export const SuitPickerModal: React.FC<SuitPickerModalProps> = ({
  visible,
  onSelectSuit,
  onCancel,
}) => {
  const handleSelect = (suit: Suit) => {
    triggerSpecialCardHaptic();
    onSelectSuit(suit);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Header */}
          <View style={styles.badge}>
            <Text style={styles.badgeText}>YOUR WILD JACK</Text>
          </View>
          <Text style={styles.title}>Declare New Suit</Text>
          <Text style={styles.subtitle}>
            Choose the active suit for the next player to follow:
          </Text>

          {/* 4 Suit Options Grid */}
          <View style={styles.grid}>
            {SUITS.map((suit) => {
              const isRed = suit === "hearts" || suit === "diamonds";
              return (
                <Pressable
                  key={suit}
                  accessibilityRole="button"
                  accessibilityLabel={`Choose ${suit}`}
                  onPress={() => handleSelect(suit)}
                  style={({ pressed }) => [
                    styles.suitButton,
                    pressed && styles.suitButtonPressed,
                  ]}
                >
                  <Text
                    style={[
                      styles.suitSymbol,
                      { color: isRed ? COLORS.suitRed : "#38bdf8" },
                    ]}
                  >
                    {getSuitSymbol(suit)}
                  </Text>
                  <Text style={styles.suitLabel}>{getSuitName(suit)}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={onCancel}
            style={{ padding: 16 }}
          >
            <Text style={{ color: COLORS.textSecondary }}>Keep my Jack</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    justifyContent: "center",
    alignItems: "center",
    padding: SPACING.lg,
  },
  modalCard: {
    width: "90%",
    maxWidth: 340,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    borderWidth: 2,
    borderColor: COLORS.accentGold,
    padding: SPACING.lg,
    alignItems: "center",
    shadowColor: COLORS.accentGold,
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },
  badge: {
    backgroundColor: COLORS.accentGold,
    paddingHorizontal: SPACING.md,
    paddingVertical: 3,
    borderRadius: RADIUS.full,
    marginBottom: SPACING.xs,
  },
  badgeText: {
    color: "#000",
    fontWeight: "900",
    fontSize: 11,
    letterSpacing: 1,
  },
  title: {
    color: COLORS.textPrimary,
    fontSize: 20,
    fontWeight: "800",
    marginTop: 4,
  },
  subtitle: {
    color: COLORS.textSecondary,
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    width: "100%",
    gap: SPACING.sm,
  },
  suitButton: {
    width: "48%",
    backgroundColor: COLORS.surfaceLight,
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.surfaceBorder,
    paddingVertical: SPACING.md,
    alignItems: "center",
    justifyContent: "center",
  },
  suitButtonPressed: {
    backgroundColor: "#334155",
    transform: [{ scale: 0.96 }],
  },
  suitSymbol: {
    fontSize: 32,
    fontWeight: "900",
  },
  suitLabel: {
    color: COLORS.textPrimary,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 4,
  },
});
