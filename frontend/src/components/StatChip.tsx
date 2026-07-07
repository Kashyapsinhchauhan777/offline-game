import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";

interface Props {
  icon: string;
  label: string;
  value: string | number;
  gradient: [string, string];
  testID?: string;
}

export function StatChip({ icon, label, value, gradient, testID }: Props) {
  const { palette } = useTheme();
  return (
    <View testID={testID} style={[styles.wrap, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
      <LinearGradient
        colors={gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconBadge}
      >
        <Ionicons name={icon as any} size={18} color="#fff" />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <Text style={[styles.label, { color: palette.textTertiary }]} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
        <Text style={[styles.value, { color: palette.textPrimary }]} numberOfLines={1}>{value}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: SPACING.sm,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  value: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
});
