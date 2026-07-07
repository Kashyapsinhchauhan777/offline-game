import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { PressableScale } from "./PressableScale";

interface Props {
  title: string;
  showBack?: boolean;
  right?: React.ReactNode;
  gradient?: [string, string];
  subtitle?: string;
}

export function ScreenHeader({ title, showBack, right, gradient, subtitle }: Props) {
  const { palette } = useTheme();
  const router = useRouter();
  return (
    <View style={styles.wrap}>
      {showBack ? (
        <PressableScale
          testID="header-back"
          onPress={() => router.back()}
          style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}
        >
          <Ionicons name="chevron-back" size={22} color={palette.textPrimary} />
        </PressableScale>
      ) : (
        <View style={{ width: 44 }} />
      )}
      <View style={{ flex: 1, alignItems: "center" }}>
        {gradient ? (
          <LinearGradient
            colors={gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.titleGradient}
          >
            <Text style={styles.titleGradientText}>{title}</Text>
          </LinearGradient>
        ) : (
          <Text style={[styles.title, { color: palette.textPrimary }]} numberOfLines={1}>{title}</Text>
        )}
        {subtitle ? (
          <Text style={[styles.subtitle, { color: palette.textTertiary }]}>{subtitle}</Text>
        ) : null}
      </View>
      <View style={styles.rightSlot}>{right ?? <View style={{ width: 44 }} />}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  titleGradient: {
    paddingHorizontal: 4,
  },
  titleGradientText: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
    color: "#fff",
  },
  subtitle: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
    letterSpacing: 0.5,
  },
  rightSlot: {
    minWidth: 44,
    alignItems: "flex-end",
  },
});
