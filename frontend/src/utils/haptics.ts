// Thin wrapper: haptics only fires if vibration setting is on and platform supports it.
import * as Haptics from "expo-haptics";
import { Platform } from "react-native";

type Kind = "light" | "medium" | "heavy" | "success" | "warning" | "error" | "selection";

export function haptic(kind: Kind, enabled = true) {
  if (!enabled || Platform.OS === "web") return;
  try {
    switch (kind) {
      case "light": Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); break;
      case "medium": Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); break;
      case "heavy": Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); break;
      case "success": Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); break;
      case "warning": Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); break;
      case "error": Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); break;
      case "selection": Haptics.selectionAsync(); break;
    }
  } catch {
    // ignore
  }
}
