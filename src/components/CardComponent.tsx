import React from "react";
import { StyleSheet, Text, View, Pressable, ViewStyle } from "react-native";
import { Card } from "../types/game";
import { getSuitSymbol } from "../utils/deck";
import { COLORS, RADIUS } from "../constants/theme";

interface CardComponentProps {
  card?: Card;
  isFaceDown?: boolean;
  isSelected?: boolean;
  isPlayable?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  size?: "sm" | "md" | "lg";
}

export const CardComponent: React.FC<CardComponentProps> = ({
  card,
  isFaceDown = false,
  isSelected = false,
  isPlayable = false,
  disabled = false,
  onPress,
  style,
  size = "md",
}) => {
  const isRed = card?.suit === "hearts" || card?.suit === "diamonds";
  const suitSymbol = card ? getSuitSymbol(card.suit) : "";

  const dimensions = {
    sm: { width: 44, height: 64, fontSize: 13, suitSize: 16 },
    md: { width: 62, height: 92, fontSize: 16, suitSize: 22 },
    lg: { width: 78, height: 116, fontSize: 20, suitSize: 28 },
  }[size];

  if (isFaceDown || !card) {
    return (
      <View
        style={[
          styles.card,
          styles.cardBack,
          { width: dimensions.width, height: dimensions.height },
          style,
        ]}
      >
        <View style={styles.cardBackInner}>
          <Text style={styles.cardBackText}>502</Text>
        </View>
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole={onPress ? "button" : undefined}
      accessibilityLabel={`${card.rank} of ${card.suit}`}
      accessibilityState={{ selected: isSelected, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.card,
        styles.cardFront,
        { width: dimensions.width, height: dimensions.height },
        isSelected && styles.selectedCard,
        isPlayable && styles.playableCard,
        disabled && !isSelected && styles.disabledCard,
        pressed && styles.pressedCard,
        style,
      ]}
    >
      {/* Top Left Rank and Suit */}
      <View style={styles.cornerTop}>
        <Text
          style={[
            styles.rankText,
            { color: isRed ? COLORS.suitRed : COLORS.suitBlack },
          ]}
        >
          {card.rank}
        </Text>
        <Text
          style={[
            styles.miniSuitText,
            { color: isRed ? COLORS.suitRed : COLORS.suitBlack },
          ]}
        >
          {suitSymbol}
        </Text>
      </View>

      {/* Center Large Suit */}
      <View style={styles.centerContainer}>
        <Text
          style={[
            styles.centerSuit,
            {
              fontSize: dimensions.suitSize * 1.3,
              color: isRed ? COLORS.suitRed : COLORS.suitBlack,
            },
          ]}
        >
          {suitSymbol}
        </Text>
        {(card.rank === "J" ||
          (card.rank === "7" && card.suit === "hearts") ||
          (card.rank === "A" && card.suit === "spades")) && (
          <View style={styles.wildBadge}>
            <Text style={styles.wildText}>
              {card.rank === "7" ? "FINISH" : card.rank === "A" ? "+5" : "WILD"}
            </Text>
          </View>
        )}
      </View>

      {/* Bottom Right Inverted Rank and Suit */}
      <View style={styles.cornerBottom}>
        <Text
          style={[
            styles.rankText,
            { color: isRed ? COLORS.suitRed : COLORS.suitBlack },
          ]}
        >
          {card.rank}
        </Text>
        <Text
          style={[
            styles.miniSuitText,
            { color: isRed ? COLORS.suitRed : COLORS.suitBlack },
          ]}
        >
          {suitSymbol}
        </Text>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: RADIUS.md,
    borderWidth: 1.5,
    justifyContent: "space-between",
    padding: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 4,
  },
  cardFront: {
    backgroundColor: COLORS.cardBg,
    borderColor: "#cbd5e1",
  },
  cardBack: {
    backgroundColor: COLORS.cardBgBack,
    borderColor: COLORS.surfaceBorder,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  cardBackInner: {
    width: "100%",
    height: "100%",
    borderRadius: RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.accentGold,
    backgroundColor: "#12372D",
    alignItems: "center",
    justifyContent: "center",
  },
  cardBackText: {
    color: COLORS.accentGold,
    fontWeight: "800",
    fontSize: 12,
    letterSpacing: 1,
  },
  playableCard: {
    borderColor: COLORS.cardPlayableGlow,
    borderWidth: 2,
    shadowColor: COLORS.cardPlayableGlow,
    shadowOpacity: 0.6,
    shadowRadius: 6,
    elevation: 6,
  },
  selectedCard: {
    borderColor: COLORS.primary,
    borderWidth: 2.5,
    transform: [{ translateY: -12 }],
    shadowColor: COLORS.primary,
    shadowOpacity: 0.7,
    shadowRadius: 8,
    elevation: 8,
  },
  disabledCard: {
    opacity: 0.72,
  },
  pressedCard: {
    transform: [{ scale: 0.96 }],
  },
  cornerTop: {
    alignItems: "center",
    alignSelf: "flex-start",
    minWidth: 16,
  },
  cornerBottom: {
    alignItems: "center",
    alignSelf: "flex-end",
    transform: [{ rotate: "180deg" }],
    minWidth: 16,
  },
  rankText: {
    fontSize: 12,
    fontWeight: "900",
    lineHeight: 14,
  },
  miniSuitText: {
    fontSize: 11,
    lineHeight: 12,
  },
  centerContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  centerSuit: {
    fontWeight: "bold",
  },
  wildBadge: {
    backgroundColor: COLORS.accentGold,
    paddingHorizontal: 3,
    paddingVertical: 1,
    borderRadius: 3,
    marginTop: 2,
  },
  wildText: {
    fontSize: 7,
    fontWeight: "900",
    color: "#000",
  },
});
