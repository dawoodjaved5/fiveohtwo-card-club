import React from "react";
import {
  Modal,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { COLORS as C } from "../constants/theme";
export function Button({
  title,
  subtitle,
  onPress,
  secondary = false,
  disabled = false,
}: {
  title: string;
  subtitle?: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        ui.button,
        secondary && ui.secondary,
        disabled && { opacity: 0.4 },
        pressed && { transform: [{ scale: 0.98 }], opacity: 0.85 },
      ]}
    >
      <Text style={[ui.buttonText, secondary && { color: C.textPrimary }]}>
        {title}
      </Text>
      {!!subtitle && (
        <Text
          style={{
            fontSize: 11,
            color: secondary ? C.textSecondary : "#2D3D29",
            marginTop: 3,
            textAlign: "center",
          }}
        >
          {subtitle}
        </Text>
      )}
    </Pressable>
  );
}
export function Page({ children }: { children: React.ReactNode }) {
  return (
    <SafeAreaView style={ui.safe}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={ui.page}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}
export function Heading({
  title,
  subtitle,
  onBack,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
}) {
  return (
    <View style={{ gap: 10, marginBottom: 24 }}>
      {onBack && (
        <Pressable
          accessibilityRole="button"
          onPress={onBack}
          style={{ paddingVertical: 12, alignSelf: "flex-start" }}
        >
          <Text style={ui.eyebrow}>← BACK</Text>
        </Pressable>
      )}
      <Text style={ui.title}>{title}</Text>
      {subtitle && <Text style={ui.body}>{subtitle}</Text>}
    </View>
  );
}
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={ui.overlay}>
        <View style={ui.sheet}>
          <ScrollView contentContainerStyle={{ gap: 16, padding: 24 }}>
            <Text style={[ui.title, { fontSize: 28 }]}>{title}</Text>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
export const ui = StyleSheet.create({
  safe: { flex: 1, backgroundColor: C.background },
  page: {
    padding: 24,
    paddingBottom: 36,
    width: "100%",
    maxWidth: 620,
    alignSelf: "center",
    flexGrow: 1,
  },
  title: {
    fontSize: 36,
    fontFamily: Platform.select({
      ios: "Georgia",
      android: "serif",
      default: "Georgia",
    }),
    fontWeight: "600",
    color: C.textPrimary,
    letterSpacing: -1.2,
  },
  body: { color: C.textSecondary, fontSize: 15, lineHeight: 23 },
  eyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 2,
    color: C.accentGold,
  },
  panel: {
    padding: 18,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
    backgroundColor: C.surface,
    gap: 12,
  },
  button: {
    minHeight: 54,
    backgroundColor: C.primary,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    padding: 14,
  },
  secondary: {
    backgroundColor: C.surfaceLight,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
  buttonText: { fontSize: 16, fontWeight: "800", color: C.textDark },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  overlay: {
    flex: 1,
    backgroundColor: "#000B",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  sheet: {
    width: "100%",
    maxWidth: 480,
    maxHeight: "88%",
    backgroundColor: C.background,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: C.surfaceBorder,
  },
});
