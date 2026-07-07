import React, { useEffect } from "react";
import { Modal, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { ConfettiBurst } from "./ConfettiBurst";
import { GradientButton } from "./GradientButton";
import { haptic } from "@/src/utils/haptics";
import { usePlayerData } from "@/src/store/player-data";

interface Props {
  visible: boolean;
  win: boolean;
  title?: string;
  score: number;
  best: number;
  coinsEarned: number;
  onReplay: () => void;
  onHome: () => void;
  gradient: [string, string];
  extra?: React.ReactNode;
}

export function GameOverModal({ visible, win, title, score, best, coinsEarned, onReplay, onHome, gradient, extra }: Props) {
  const { palette } = useTheme();
  const { data } = usePlayerData();
  const isNewBest = score >= best && score > 0;

  useEffect(() => {
    if (visible) haptic(win ? "success" : "warning", data.settings.vibrationEnabled);
  }, [visible, win, data.settings.vibrationEnabled]);

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
        <ConfettiBurst active={visible && (win || isNewBest)} />
        <Animated.View
          entering={FadeInDown.springify().damping(15)}
          style={[styles.card, { backgroundColor: palette.surfaceBase, borderColor: palette.surfaceGlassBorder }]}
        >
          <LinearGradient
            colors={gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.iconBadge}
          >
            <Ionicons name={win ? "trophy" : "sad-outline"} size={38} color="#fff" />
          </LinearGradient>
          <Animated.View entering={FadeIn.delay(100)}>
            <Text style={[styles.title, { color: palette.textPrimary }]}>
              {title ?? (win ? "You Won!" : "Game Over")}
            </Text>
            {isNewBest && win !== false ? (
              <Text style={[styles.newBest, { color: palette.accentSecondary }]}>New personal best</Text>
            ) : null}
          </Animated.View>
          <View style={styles.stats}>
            <View style={styles.statBlock}>
              <Text style={[styles.statLabel, { color: palette.textTertiary }]}>SCORE</Text>
              <Text style={[styles.statValue, { color: palette.textPrimary }]}>{score}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: palette.surfaceGlassBorder }]} />
            <View style={styles.statBlock}>
              <Text style={[styles.statLabel, { color: palette.textTertiary }]}>BEST</Text>
              <Text style={[styles.statValue, { color: palette.textPrimary }]}>{best}</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: palette.surfaceGlassBorder }]} />
            <View style={styles.statBlock}>
              <Text style={[styles.statLabel, { color: palette.coinGold }]}>COINS</Text>
              <Text style={[styles.statValue, { color: palette.coinGold }]}>+{coinsEarned}</Text>
            </View>
          </View>
          {extra}
          <View style={styles.actions}>
            <GradientButton
              testID="modal-home-btn"
              label="Home"
              icon="home-outline"
              variant="ghost"
              onPress={onHome}
              style={{ flex: 1 }}
            />
            <GradientButton
              testID="modal-replay-btn"
              label="Play Again"
              icon="refresh"
              gradient={gradient}
              onPress={onReplay}
              style={{ flex: 1.4 }}
            />
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: SPACING.xl,
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  card: {
    width: "100%",
    maxWidth: 380,
    borderRadius: RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.xl,
    alignItems: "center",
    gap: SPACING.md,
  },
  iconBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: "center",
    justifyContent: "center",
    marginTop: -50,
    marginBottom: 4,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.6,
    textAlign: "center",
  },
  newBest: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.4,
    textTransform: "uppercase",
    textAlign: "center",
    marginTop: 4,
  },
  stats: {
    flexDirection: "row",
    alignItems: "center",
    width: "100%",
    marginTop: SPACING.sm,
    paddingVertical: SPACING.md,
  },
  statBlock: {
    flex: 1,
    alignItems: "center",
  },
  statLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.5,
  },
  divider: {
    width: 1,
    height: 30,
  },
  actions: {
    flexDirection: "row",
    gap: SPACING.sm,
    width: "100%",
    marginTop: SPACING.md,
  },
});
