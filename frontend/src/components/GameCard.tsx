import React from "react";
import { StyleSheet, Text, View, ViewStyle, StyleProp } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";

import { GameDef } from "@/src/constants/games";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { PressableScale } from "./PressableScale";

interface Props {
  game: GameDef;
  bestScore?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  size?: number;
}

export function GameCard({ game, bestScore, onPress, style, size }: Props) {
  const { palette } = useTheme();
  const width = size ?? 168;
  return (
    <PressableScale
      testID={`game-card-${game.id}`}
      onPress={onPress}
      disabled={game.locked}
      hapticKind="medium"
      style={[{ width }, style]}
    >
      <View style={[styles.wrap, { borderRadius: RADIUS.xl, opacity: game.locked ? 0.55 : 1 }]}>
        <LinearGradient
          colors={game.gradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.gradient, { height: width, borderRadius: RADIUS.xl }]}
        >
          <View style={styles.topRow}>
            <View style={[styles.iconBadge, { backgroundColor: "rgba(255,255,255,0.18)" }]}>
              <Ionicons name={game.icon as any} size={22} color="#fff" />
            </View>
            {game.locked && (
              <View style={[styles.iconBadge, { backgroundColor: "rgba(0,0,0,0.35)" }]}>
                <Ionicons name="lock-closed" size={16} color="#fff" />
              </View>
            )}
          </View>
          <View style={styles.bottom}>
            <Text style={styles.name} numberOfLines={1}>{game.name}</Text>
            <Text style={styles.tagline} numberOfLines={1}>{game.tagline}</Text>
          </View>
          <LinearGradient
            colors={["rgba(0,0,0,0)", "rgba(0,0,0,0.55)"]}
            style={styles.overlay}
            pointerEvents="none"
          />
        </LinearGradient>
        {!game.locked && (
          <View style={styles.footer}>
            <View style={styles.footerLeft}>
              <Ionicons name="trophy-outline" size={14} color={palette.textSecondary} />
              <Text style={[styles.footerText, { color: palette.textSecondary }]}>
                Best {bestScore ?? 0}
              </Text>
            </View>
            <View style={[styles.playBtn, { backgroundColor: palette.textPrimary }]}
              testID={`play-button-${game.id}`}
            >
              <Ionicons name="play" size={12} color={palette.background} />
            </View>
          </View>
        )}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: {
    overflow: "hidden",
  },
  gradient: {
    padding: SPACING.lg,
    justifyContent: "space-between",
    overflow: "hidden",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: RADIUS.xl,
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  iconBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  bottom: {
    zIndex: 2,
  },
  name: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
    letterSpacing: -0.3,
  },
  tagline: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 12,
    marginTop: 2,
    fontWeight: "500",
  },
  footer: {
    marginTop: SPACING.sm,
    paddingHorizontal: SPACING.xs,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  footerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  footerText: {
    fontSize: 11,
    fontWeight: "600",
  },
  playBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
