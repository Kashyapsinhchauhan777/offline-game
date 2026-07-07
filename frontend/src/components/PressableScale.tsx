import React, { useRef } from "react";
import { Animated, Pressable, StyleProp, ViewStyle, GestureResponderEvent } from "react-native";

import { haptic } from "@/src/utils/haptics";
import { usePlayerData } from "@/src/store/player-data";

interface Props {
  children: React.ReactNode;
  onPress?: (e: GestureResponderEvent) => void;
  onLongPress?: (e: GestureResponderEvent) => void;
  style?: StyleProp<ViewStyle>;
  hapticKind?: "light" | "medium" | "selection" | "none";
  disabled?: boolean;
  testID?: string;
  scaleTo?: number;
}

export function PressableScale({
  children,
  onPress,
  onLongPress,
  style,
  hapticKind = "light",
  disabled,
  testID,
  scaleTo = 0.96,
}: Props) {
  const scale = useRef(new Animated.Value(1)).current;
  const { data } = usePlayerData();

  const springTo = (to: number) => {
    Animated.spring(scale, { toValue: to, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };

  return (
    <Pressable
      testID={testID}
      style={style}
      onPressIn={() => !disabled && springTo(scaleTo)}
      onPressOut={() => springTo(1)}
      onPress={(e) => {
        if (disabled) return;
        if (hapticKind !== "none") haptic(hapticKind, data.settings.vibrationEnabled);
        onPress?.(e);
      }}
      onLongPress={onLongPress}
      disabled={disabled}
    >
      <Animated.View style={[{ transform: [{ scale }] }, style]}>{children}</Animated.View>
    </Pressable>
  );
}
