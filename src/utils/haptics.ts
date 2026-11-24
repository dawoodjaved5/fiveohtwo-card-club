import * as Haptics from "expo-haptics";
import { Platform } from "react-native";
// Unsupported devices may reject asynchronously. Feedback must never interrupt play.
const feedback = (effect: () => Promise<void>) => {
  if (Platform.OS !== "web") void effect().catch(() => {});
};
export const triggerCardPlayHaptic = () =>
  feedback(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
export const triggerCardSelectHaptic = () =>
  feedback(() => Haptics.selectionAsync());
export const triggerSpecialCardHaptic = () =>
  feedback(() =>
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success),
  );
export const triggerRoundOverHaptic = (win: boolean) =>
  feedback(() =>
    Haptics.notificationAsync(
      win
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Warning,
    ),
  );
