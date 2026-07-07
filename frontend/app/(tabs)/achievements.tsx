import React from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { ACHIEVEMENTS, AchievementDef } from "@/src/constants/achievements";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";

function Progress({ value, total, color, trackColor }: { value: number; total: number; color: string; trackColor: string }) {
  const pct = Math.min(1, value / total);
  return (
    <View style={[styles.progressTrack, { backgroundColor: trackColor }]}>
      <View style={[styles.progressFill, { width: `${pct * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

function AchievementRow({ a }: { a: AchievementDef }) {
  const { palette } = useTheme();
  const { data, metricValue } = usePlayerData();
  const unlocked = data.unlockedAchievements.includes(a.id);
  const current = Math.min(metricValue(a.metric), a.target);

  return (
    <View
      testID={`achievement-${a.id}`}
      style={[
        styles.row,
        {
          backgroundColor: palette.surfaceElevated,
          borderColor: unlocked ? palette.accentPrimary + "50" : palette.surfaceGlassBorder,
        },
      ]}
    >
      <LinearGradient
        colors={unlocked ? [palette.accentPrimary, "#7B1F52"] : [palette.surfaceGlass, palette.surfaceGlass]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.iconBadge}
      >
        <Ionicons name={a.icon as any} size={22} color={unlocked ? "#fff" : palette.textTertiary} />
      </LinearGradient>
      <View style={{ flex: 1 }}>
        <View style={styles.rowTop}>
          <Text style={[styles.rowTitle, { color: palette.textPrimary }]} numberOfLines={1}>{a.title}</Text>
          {unlocked ? (
            <View style={[styles.pill, { backgroundColor: palette.success + "22", borderColor: palette.success + "60" }]}>
              <Ionicons name="checkmark" size={12} color={palette.success} />
              <Text style={{ color: palette.success, fontSize: 11, fontWeight: "700" }}>Unlocked</Text>
            </View>
          ) : (
            <View style={[styles.pill, { backgroundColor: palette.coinGold + "22", borderColor: palette.coinGold + "50" }]}>
              <Ionicons name="ellipse" size={8} color={palette.coinGold} />
              <Text style={{ color: palette.coinGold, fontSize: 11, fontWeight: "700" }}>+{a.reward}</Text>
            </View>
          )}
        </View>
        <Text style={[styles.rowSub, { color: palette.textSecondary }]} numberOfLines={1}>{a.description}</Text>
        <View style={styles.progressRow}>
          <Progress
            value={current}
            total={a.target}
            color={unlocked ? palette.success : palette.accentPrimary}
            trackColor={palette.surfaceGlass}
          />
          <Text style={[styles.progressText, { color: palette.textTertiary }]}>{current}/{a.target}</Text>
        </View>
      </View>
    </View>
  );
}

export default function AchievementsScreen() {
  const { palette, mode } = useTheme();
  const { data } = usePlayerData();
  const insets = useSafeAreaInsets();

  const unlockedCount = data.unlockedAchievements.length;
  const pct = Math.round((unlockedCount / ACHIEVEMENTS.length) * 100);

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: palette.background }]}>
      <LinearGradient
        colors={mode === "dark" ? ["#12081F", "#05050A"] : ["#FFFFFF", "#F5F5F7"]}
        style={StyleSheet.absoluteFill}
      />
      <FlatList
        data={ACHIEVEMENTS}
        keyExtractor={(a) => a.id}
        contentContainerStyle={{ paddingBottom: 140 + insets.bottom, paddingHorizontal: SPACING.lg, gap: SPACING.md }}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.kicker, { color: palette.textTertiary }]}>PROGRESS</Text>
            <Text style={[styles.title, { color: palette.textPrimary }]}>Achievements</Text>
            <View style={[styles.summary, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.summaryLabel, { color: palette.textTertiary }]}>UNLOCKED</Text>
                <Text style={[styles.summaryValue, { color: palette.textPrimary }]}>
                  {unlockedCount} <Text style={{ color: palette.textTertiary, fontSize: 16 }}>/ {ACHIEVEMENTS.length}</Text>
                </Text>
                <View style={{ marginTop: 8 }}>
                  <Progress value={unlockedCount} total={ACHIEVEMENTS.length} color={palette.accentPrimary} trackColor={palette.surfaceGlass} />
                </View>
              </View>
              <View style={styles.percentBadge}>
                <LinearGradient
                  colors={[palette.accentPrimary, palette.accentSecondary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.percentBadgeGrad}
                >
                  <Text style={styles.percentText}>{pct}%</Text>
                </LinearGradient>
              </View>
            </View>
          </View>
        }
        renderItem={({ item }) => <AchievementRow a={item} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingTop: SPACING.md,
    paddingBottom: SPACING.md,
  },
  kicker: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginTop: 2,
  },
  summary: {
    marginTop: SPACING.lg,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    flexDirection: "row",
    gap: SPACING.md,
    alignItems: "center",
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  summaryValue: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.5,
    marginTop: 4,
  },
  percentBadge: {
    width: 68,
    height: 68,
  },
  percentBadgeGrad: {
    flex: 1,
    borderRadius: 34,
    alignItems: "center",
    justifyContent: "center",
  },
  percentText: {
    color: "#fff",
    fontSize: 16,
    fontWeight: "800",
  },
  row: {
    flexDirection: "row",
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    alignItems: "center",
  },
  iconBadge: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  rowTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: SPACING.sm,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: "800",
    letterSpacing: -0.2,
    flex: 1,
  },
  rowSub: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  progressRow: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  progressTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  progressText: {
    fontSize: 11,
    fontWeight: "700",
    minWidth: 44,
    textAlign: "right",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
});
