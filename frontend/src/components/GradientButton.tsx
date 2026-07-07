import React from "react";
import { StyleSheet, Text, View, ViewStyle, StyleProp } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { PressableScale } from "./PressableScale";

interface Props {
  label: string;
  icon?: string;
  onPress?: () => void;
  variant?: "primary" | "ghost" | "outline";
  gradient?: [string, string];
  style?: StyleProp<ViewStyle>;
  testID?: string;
  disabled?: boolean;
  compact?: boolean;
}

export function GradientButton({ label, icon, onPress, variant = "primary", gradient, style, testID, disabled, compact }: Props) {
  const { palette } = useTheme();
  const grad: [string, string] = gradient ?? [palette.accentPrimary, "#7B1F52"];

  if (variant === "primary") {
    return (
      <PressableScale testID={testID} onPress={onPress} disabled={disabled} style={style} hapticKind="medium">
        <LinearGradient
          colors={grad}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.base, compact && styles.compact, disabled && { opacity: 0.4 }]}
        >
          {icon ? <Ionicons name={icon as any} size={18} color="#fff" /> : null}
          <Text style={styles.label}>{label}</Text>
        </LinearGradient>
      </PressableScale>
    );
  }

  const isOutline = variant === "outline";
  return (
    <PressableScale testID={testID} onPress={onPress} disabled={disabled} style={style} hapticKind="light">
      <View
        style={[
          styles.base,
          compact && styles.compact,
          {
            backgroundColor: isOutline ? "transparent" : palette.surfaceElevated,
            borderWidth: isOutline ? 1 : 1,
            borderColor: palette.surfaceGlassBorder,
          },
          disabled && { opacity: 0.4 },
        ]}
      >
        {icon ? <Ionicons name={icon as any} size={18} color={palette.textPrimary} /> : null}
        <Text style={[styles.label, { color: palette.textPrimary }]}>{label}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.sm,
    paddingVertical: 16,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.pill,
  },
  compact: {
    paddingVertical: 10,
    paddingHorizontal: SPACING.lg,
  },
  label: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
});
