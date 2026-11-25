import React, { useEffect, useState } from "react";
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { Card } from "../types/game";
import { getSuitSymbol } from "../utils/deck";
interface Props {
  card?: Card;
  isFaceDown?: boolean;
  isSelected?: boolean;
  isPlayable?: boolean;
  isMuted?: boolean;
  disabled?: boolean;
  onPress?: () => void;
  style?: ViewStyle;
  size?: "sm" | "md" | "lg";
}
const serif = Platform.select({
  ios: "Georgia",
  android: "serif",
  default: "Georgia",
});
const two = [
  { x: 0.5, y: 0.25 },
  { x: 0.5, y: 0.75 },
];
const four = [
  { x: 0.34, y: 0.25 },
  { x: 0.66, y: 0.25 },
  { x: 0.34, y: 0.75 },
  { x: 0.66, y: 0.75 },
];
const six = [...four, { x: 0.34, y: 0.5 }, { x: 0.66, y: 0.5 }];
const eight = [
  ...four,
  { x: 0.34, y: 0.42 },
  { x: 0.66, y: 0.42 },
  { x: 0.34, y: 0.58 },
  { x: 0.66, y: 0.58 },
];
const pips: Record<string, { x: number; y: number }[]> = {
  "2": two,
  "3": [...two, { x: 0.5, y: 0.5 }],
  "4": four,
  "5": [...four, { x: 0.5, y: 0.5 }],
  "6": six,
  "7": [...six, { x: 0.5, y: 0.35 }],
  "8": [...six, { x: 0.5, y: 0.35 }, { x: 0.5, y: 0.65 }],
  "9": [...eight, { x: 0.5, y: 0.5 }],
  "10": [...eight, { x: 0.5, y: 0.32 }, { x: 0.5, y: 0.68 }],
};
export function CardComponent({
  card,
  isFaceDown = false,
  isSelected = false,
  isPlayable = false,
  isMuted = false,
  disabled = false,
  onPress,
  style,
  size = "md",
}: Props) {
  const dims = {
    sm: { w: 44, h: 64, rank: 11, pip: 8 },
    md: { w: 62, h: 92, rank: 14, pip: 11 },
    lg: { w: 78, h: 116, rank: 17, pip: 15 },
  }[size];
  const [lift] = useState(() => new Animated.Value(0));
  useEffect(() => {
    if (isFaceDown) return;
    const a = Animated.spring(lift, {
      toValue: isSelected ? -18 : isPlayable ? -6 : 0,
      friction: 7,
      tension: 160,
      useNativeDriver: Platform.OS !== "web",
    });
    a.start();
    return () => a.stop();
  }, [isSelected, isPlayable, isFaceDown, lift]);
  if (isFaceDown || !card)
    return (
      <View style={[s.card, s.back, { width: dims.w, height: dims.h }, style]}>
        <View style={s.backBorder}>
          <View style={s.backDiamond} />
          <Text style={s.backMonogram}>
            5<Text style={{ fontSize: size === "lg" ? 13 : 10 }}>o</Text>2
          </Text>
          <View
            style={[
              s.backDiamond,
              { transform: [{ rotate: "45deg" }], width: 8, height: 8 },
            ]}
          />
        </View>
      </View>
    );
  const red = card.suit === "hearts" || card.suit === "diamonds";
  const ink = red ? "#AA3838" : "#20372F";
  const suit = getSuitSymbol(card.suit);
  const face = ["J", "Q", "K"].includes(card.rank);
  return (
    <Animated.View
      style={{
        width: dims.w,
        height: dims.h,
        transform: [{ translateY: lift }],
      }}
    >
      <Pressable
        accessibilityRole={onPress ? "button" : undefined}
        accessibilityLabel={`${card.rank} of ${card.suit}`}
        accessibilityState={{ selected: isSelected, disabled }}
        onPress={onPress}
        disabled={disabled}
        style={({ pressed }) => [
          s.card,
          s.front,
          { width: dims.w, height: dims.h },
          isPlayable && s.playable,
          isSelected && s.selected,
          isMuted && { backgroundColor: "#B7C4BA", opacity: 0.72 },
          pressed && { opacity: 0.95 },
          style,
        ]}
      >
        <View style={[s.corner, { top: 3, left: 4 }]}>
          <Text
            style={{
              fontFamily: serif,
              fontSize: dims.rank,
              lineHeight: dims.rank + 1,
              fontWeight: "700",
              color: ink,
            }}
          >
            {card.rank}
          </Text>
          <Text
            style={{
              fontSize: dims.rank - 3,
              lineHeight: dims.rank - 1,
              color: ink,
            }}
          >
            {suit}
          </Text>
        </View>
        {pips[card.rank] ? (
          pips[card.rank].map((p, i) => (
            <Text
              key={i}
              style={{
                position: "absolute",
                left: dims.w * p.x - dims.pip / 2,
                top: dims.h * p.y - dims.pip * 0.65,
                fontSize: dims.pip,
                color: ink,
                transform: [{ rotate: p.y > 0.5 ? "180deg" : "0deg" }],
              }}
            >
              {suit}
            </Text>
          ))
        ) : (
          <View style={s.centre}>
            {face && (
              <View style={[s.courtFrame, { borderColor: ink + "30" }]}>
                <Text
                  style={{
                    fontFamily: serif,
                    fontSize: dims.w * 0.46,
                    color: ink,
                    lineHeight: dims.w * 0.5,
                  }}
                >
                  {card.rank}
                </Text>
                <Text style={{ fontSize: dims.w * 0.24, color: ink }}>
                  {suit}
                </Text>
              </View>
            )}
            {!face && (
              <Text style={{ color: ink, fontSize: dims.w * 0.62 }}>
                {suit}
              </Text>
            )}
          </View>
        )}
        <View
          style={[
            s.corner,
            { bottom: 3, right: 4, transform: [{ rotate: "180deg" }] },
          ]}
        >
          <Text
            style={{
              fontFamily: serif,
              fontSize: dims.rank,
              lineHeight: dims.rank + 1,
              fontWeight: "700",
              color: ink,
            }}
          >
            {card.rank}
          </Text>
          <Text
            style={{
              fontSize: dims.rank - 3,
              lineHeight: dims.rank - 1,
              color: ink,
            }}
          >
            {suit}
          </Text>
        </View>
      </Pressable>
      {isPlayable && (
        <View pointerEvents="none" style={s.legalMark}>
          <Text style={s.legalText}>{isSelected ? "READY" : "PLAY"}</Text>
        </View>
      )}
    </Animated.View>
  );
}
const s = StyleSheet.create({
  card: {
    borderRadius: 9,
    borderWidth: 1,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    elevation: 3,
  },
  front: { backgroundColor: "#FBF5E7", borderColor: "#D7CFBB" },
  back: { backgroundColor: "#243F35", borderColor: "#B2A17C", padding: 4 },
  backBorder: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#A7997066",
    borderRadius: 4,
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    overflow: "hidden",
  },
  backMonogram: {
    fontFamily: serif,
    color: "#DDCC9D",
    fontSize: 17,
    fontWeight: "700",
    letterSpacing: 1,
  },
  backDiamond: {
    height: 17,
    width: 17,
    borderWidth: 1,
    borderColor: "#BDAC7666",
    transform: [{ rotate: "45deg" }],
  },
  corner: { position: "absolute", alignItems: "center", zIndex: 2 },
  centre: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  courtFrame: {
    borderWidth: 1,
    width: "55%",
    height: "62%",
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#EBDDBF44",
  },
  playable: {
    borderColor: "#FFD66B",
    borderWidth: 3,
    shadowColor: "#E6BE58",
    shadowOpacity: 0.35,
    shadowRadius: 5,
  },
  selected: {
    borderColor: "#FFF0B1",
    borderWidth: 3,
    shadowOpacity: 0.4,
    shadowRadius: 7,
    elevation: 10,
  },
  legalMark: {
    position: "absolute",
    top: -10,
    left: 4,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 4,
    backgroundColor: "#FFD66B",
    borderWidth: 1,
    borderColor: "#FFF0B1",
    zIndex: 3,
  },
  legalText: {
    fontSize: 9,
    lineHeight: 10,
    fontWeight: "900",
    letterSpacing: 0.5,
    color: "#23351F",
  },
});
