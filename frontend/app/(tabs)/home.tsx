import React, { useMemo } from "react";
import { FlatList, ScrollView, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";

import { GameCard } from "@/src/components/GameCard";
import { StatChip } from "@/src/components/StatChip";
import { ACTIVE_GAMES, FUTURE_GAMES } from "@/src/constants/games";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";

export default function HomeScreen() {
  const { palette, mode, toggleMode } = useTheme();
  const { data } = usePlayerData();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const games = useMemo(() => [...ACTIVE_GAMES, ...FUTURE_GAMES.slice(0, 5)], []);

  const openGame = (route: string | null) => {
    if (route) router.push(route as any);
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: palette.background }]}>
      {/* Ambient background gradient */}
      <LinearGradient
        colors={mode === "dark" ? ["#0A0518", "#05050A"] : ["#FFFFFF", "#F5F5F7"]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView
        testID="home-scroll"
        contentContainerStyle={{ paddingBottom: 140 + insets.bottom, paddingTop: SPACING.md }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: SPACING.lg }]}>
          <View style={styles.logoRow}>
            <LinearGradient
              colors={[palette.accentPrimary, palette.accentSecondary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.logoBadge}
            >
              <Ionicons name="game-controller" size={22} color="#fff" />
            </LinearGradient>
            <View>
              <Text style={[styles.brand, { color: palette.textPrimary }]}>Arcadia</Text>
              <Text style={[styles.brandSub, { color: palette.textTertiary }]}>OFFLINE ARCADE</Text>
            </View>
          </View>

          <View testID="coin-balance" style={[styles.coinPill, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name="ellipse" size={10} color={palette.coinGold} />
            <Text style={[styles.coinText, { color: palette.textPrimary }]}>{data.coins}</Text>
            <Ionicons name="chevron-forward" size={12} color={palette.textTertiary} />
          </View>
        </View>

        {/* Hero */}
        <View style={{ paddingHorizontal: SPACING.lg, marginTop: SPACING.lg }}>
          <Text style={[styles.heroLabel, { color: palette.textTertiary }]}>WELCOME BACK</Text>
          <Text style={[styles.heroTitle, { color: palette.textPrimary }]}>Ready to play?</Text>
          <Text style={[styles.heroSub, { color: palette.textSecondary }]}>
            Seven premium arcade games. Zero internet needed.
          </Text>
        </View>

        {/* Stats row */}
        <View style={[styles.statsRow, { paddingHorizontal: SPACING.lg, marginTop: SPACING.lg }]} testID="stats-row">
          <StatChip
            testID="streak-card"
            icon="flame"
            label="Streak"
            value={`${data.streak}d`}
            gradient={["#FF6B00", "#FF2E63"]}
          />
          <StatChip
            testID="games-played-stat"
            icon="game-controller"
            label="Played"
            value={data.totalGamesPlayed}
            gradient={["#7579FF", "#B224EF"]}
          />
          <StatChip
            testID="achievements-stat"
            icon="trophy"
            label="Awards"
            value={data.unlockedAchievements.length}
            gradient={["#F76B1C", "#FAD961"]}
          />
        </View>

        {/* Featured hero card - jump into #1 game */}
        <View style={{ paddingHorizontal: SPACING.lg, marginTop: SPACING.xl }}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>Featured</Text>
            <Ionicons name="sparkles" size={16} color={palette.accentSecondary} />
          </View>
          <FeaturedCard />
        </View>

        {/* Game grid */}
        <View style={{ paddingHorizontal: SPACING.lg, marginTop: SPACING.xl }}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>All Games</Text>
            <Text style={[styles.sectionSub, { color: palette.textTertiary }]}>{ACTIVE_GAMES.length} playable</Text>
          </View>
        </View>
        <FlatList
          data={games}
          keyExtractor={(g) => g.id}
          numColumns={2}
          scrollEnabled={false}
          contentContainerStyle={{ paddingHorizontal: SPACING.lg, gap: SPACING.md, marginTop: SPACING.md }}
          columnWrapperStyle={{ gap: SPACING.md }}
          renderItem={({ item }) => (
            <GameCard
              game={item}
              bestScore={data.bestScores[item.id]}
              onPress={() => openGame(item.route)}
              style={{ flex: 1 }}
            />
          )}
        />

        {/* Theme quick-toggle CTA */}
        <View style={{ paddingHorizontal: SPACING.lg, marginTop: SPACING.xl }}>
          <View style={[styles.tipCard, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <LinearGradient
              colors={[palette.accentSecondary, palette.accentPrimary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.tipIcon}
            >
              <Ionicons name={mode === "dark" ? "moon" : "sunny"} size={20} color="#fff" />
            </LinearGradient>
            <View style={{ flex: 1 }}>
              <Text style={[styles.tipTitle, { color: palette.textPrimary }]}>
                {mode === "dark" ? "Dark mode" : "Light mode"} · tap to switch
              </Text>
              <Text style={[styles.tipSub, { color: palette.textTertiary }]}>Or manage in Settings</Text>
            </View>
            <View testID="quick-theme-toggle-wrap">
              <Ionicons name="chevron-forward" size={16} color={palette.textTertiary} onPress={toggleMode} />
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeaturedCard() {
  const { palette } = useTheme();
  const router = useRouter();
  const game = ACTIVE_GAMES[0];
  return (
    <View style={styles.featured}>
      <LinearGradient
        colors={game.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.featuredGradient}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.featuredKicker}>DAILY PICK</Text>
          <Text style={styles.featuredTitle}>{game.name}</Text>
          <Text style={styles.featuredSub}>{game.tagline}</Text>
          <View
            testID="featured-play"
            style={styles.featuredCta}
            onTouchEnd={() => router.push(game.route as any)}
          >
            <Text style={{ color: palette.background, fontWeight: "800", fontSize: 13 }}>Play now</Text>
            <Ionicons name="play" size={12} color={palette.background} />
          </View>
        </View>
        <LinearGradient
          colors={["rgba(255,255,255,0.25)", "rgba(255,255,255,0)"]}
          style={styles.featuredIconWrap}
        >
          <Ionicons name={game.icon as any} size={64} color="#fff" />
        </LinearGradient>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.sm,
  },
  logoBadge: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  brand: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  brandSub: {
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 1.8,
    marginTop: -2,
  },
  coinPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
  coinText: {
    fontSize: 14,
    fontWeight: "700",
  },
  heroLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 32,
    fontWeight: "800",
    letterSpacing: -1,
  },
  heroSub: {
    fontSize: 14,
    fontWeight: "500",
    marginTop: 4,
  },
  statsRow: {
    flexDirection: "row",
    gap: SPACING.sm,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  sectionSub: {
    fontSize: 12,
    fontWeight: "600",
  },
  featured: {
    borderRadius: RADIUS.xl,
    overflow: "hidden",
  },
  featuredGradient: {
    flexDirection: "row",
    padding: SPACING.xl,
    minHeight: 150,
    alignItems: "center",
    gap: SPACING.md,
  },
  featuredKicker: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.6,
  },
  featuredTitle: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginTop: 4,
  },
  featuredSub: {
    color: "rgba(255,255,255,0.9)",
    fontSize: 13,
    marginTop: 2,
    marginBottom: SPACING.md,
  },
  featuredCta: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#fff",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  featuredIconWrap: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  tipCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    gap: SPACING.md,
  },
  tipIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: "700",
  },
  tipSub: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 2,
  },
});
