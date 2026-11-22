import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

export function triggerCardPlayHaptic() {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch {
      // Ignore if not supported
    }
  }
}

export function triggerCardSelectHaptic() {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      Haptics.selectionAsync();
    } catch {
      // Ignore
    }
  }
}

export function triggerSpecialCardHaptic() {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch {
      // Ignore
    }
  }
}

export function triggerRoundOverHaptic(isWin: boolean) {
  if (Platform.OS === 'ios' || Platform.OS === 'android') {
    try {
      Haptics.notificationAsync(
        isWin
          ? Haptics.NotificationFeedbackType.Success
          : Haptics.NotificationFeedbackType.Warning
      );
    } catch {
      // Ignore
    }
  }
}
