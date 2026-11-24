import { useEffect, useState } from "react";
import { Animated, Text } from "react-native";
import { COLORS } from "../constants/theme";
// Offline browser preview: no external WASM/CDN. iOS and Android use the Lottie component.
export function Celebration() {
  const [scale] = useState(() => new Animated.Value(0.3));
  useEffect(() => {
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: false,
      friction: 4,
    }).start();
  }, [scale]);
  return (
    <Animated.View
      style={{
        width: 110,
        height: 100,
        alignSelf: "center",
        alignItems: "center",
        justifyContent: "center",
        transform: [{ scale }],
      }}
    >
      <Text style={{ color: COLORS.accentGold, fontSize: 75 }}>✦</Text>
    </Animated.View>
  );
}
