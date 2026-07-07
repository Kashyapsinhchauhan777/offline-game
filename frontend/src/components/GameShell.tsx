// Shared wrapper for game screens with theme background, safe area, and top nav.
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { PressableScale } from "./PressableScale";

interface Props {
  title: string;
  subtitle?: string;
  gradient: [string, string];
  children: React.ReactNode;
  right?: React.ReactNode;
  testID?: string;
}

export function GameShell({ title, subtitle, gradient, children, right, testID }: Props) {
  const { palette, mode } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: palette.background }]} testID={testID}>
      <LinearGradient
        colors={mode === "dark" ? ["#0A0518", "#05050A"] : ["#FFFFFF", "#F5F5F7"]}
        style={StyleSheet.absoluteFill}
      />
      {/* Soft ambient glow using game gradient */}
      <LinearGradient
        colors={[gradient[0] + "40", "transparent"]}
        style={styles.glow}
        pointerEvents="none"
      />
      <View style={styles.topBar}>
        <PressableScale
          testID="game-back"
          onPress={() => router.back()}
          style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}
        >
          <Ionicons name="chevron-back" size={22} color={palette.textPrimary} />
        </PressableScale>
        <View style={{ flex: 1, alignItems: "center" }}>
          <Text style={[styles.title, { color: palette.textPrimary }]} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={[styles.subtitle, { color: palette.textTertiary }]}>{subtitle}</Text> : null}
        </View>
        <View style={styles.rightSlot}>
          {right ?? <View style={styles.iconBtn} />}
        </View>
      </View>
      <View style={[styles.body, { paddingBottom: insets.bottom + SPACING.md }]}>{children}</View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  glow: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 300,
    opacity: 0.5,
  },
  topBar: {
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
  rightSlot: {
    minWidth: 44,
    alignItems: "flex-end",
  },
  title: {
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 11,
    fontWeight: "600",
    marginTop: 2,
    letterSpacing: 0.4,
  },
  body: {
    flex: 1,
    paddingHorizontal: SPACING.lg,
  },
});
