import React, { useMemo, useState } from "react";
import { FlatList, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { GameCard } from "@/src/components/GameCard";
import { ACTIVE_GAMES, FUTURE_GAMES, ALL_GAMES, GameCategory } from "@/src/constants/games";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { PressableScale } from "@/src/components/PressableScale";

const FILTERS: { id: "all" | "playable" | "coming" | GameCategory; label: string }[] = [
  { id: "all", label: "All" },
  { id: "playable", label: "Playable" },
  { id: "brain", label: "Brain" },
  { id: "arcade", label: "Arcade" },
  { id: "puzzle", label: "Puzzle" },
  { id: "coming", label: "Coming soon" },
];

export default function GamesScreen() {
  const { palette, mode } = useTheme();
  const { data } = usePlayerData();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["id"]>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return ALL_GAMES;
    if (filter === "playable") return ACTIVE_GAMES;
    if (filter === "coming") return FUTURE_GAMES;
    return ALL_GAMES.filter((g) => g.category === filter);
  }, [filter]);

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: palette.background }]}>
      <LinearGradient
        colors={mode === "dark" ? ["#0A0518", "#05050A"] : ["#FFFFFF", "#F5F5F7"]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.header}>
        <View>
          <Text style={[styles.kicker, { color: palette.textTertiary }]}>GAME LIBRARY</Text>
          <Text style={[styles.title, { color: palette.textPrimary }]}>All Games</Text>
        </View>
        <View style={[styles.badge, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
          <Ionicons name="game-controller-outline" size={14} color={palette.textSecondary} />
          <Text style={[styles.badgeText, { color: palette.textSecondary }]}>
            {ACTIVE_GAMES.length}/{ALL_GAMES.length}
          </Text>
        </View>
      </View>

      {/* Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: SPACING.lg, gap: SPACING.sm }}
        style={{ maxHeight: 56, marginTop: 8 }}
      >
        {FILTERS.map((f) => {
          const active = filter === f.id;
          return (
            <PressableScale
              key={f.id}
              testID={`filter-${f.id}`}
              hapticKind="selection"
              onPress={() => setFilter(f.id)}
              style={{ flexShrink: 0 }}
            >
              <View
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.accentPrimary : palette.surfaceElevated,
                    borderColor: active ? palette.accentPrimary : palette.surfaceGlassBorder,
                  },
                ]}
              >
                <Text style={[styles.chipText, { color: active ? "#fff" : palette.textSecondary }]}>{f.label}</Text>
              </View>
            </PressableScale>
          );
        })}
      </ScrollView>

      <FlatList
        data={filtered}
        keyExtractor={(g) => g.id}
        numColumns={2}
        contentContainerStyle={{
          paddingHorizontal: SPACING.lg,
          paddingTop: SPACING.md,
          paddingBottom: 140 + insets.bottom,
          gap: SPACING.md,
        }}
        columnWrapperStyle={{ gap: SPACING.md }}
        renderItem={({ item }) => (
          <GameCard
            game={item}
            bestScore={data.bestScores[item.id]}
            onPress={() => item.route && router.push(item.route as any)}
            style={{ flex: 1 }}
          />
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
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
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  chip: {
    height: 36,
    paddingHorizontal: 16,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    justifyContent: "center",
  },
  chipText: {
    fontSize: 13,
    fontWeight: "700",
  },
});
