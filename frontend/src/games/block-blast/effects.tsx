// Block Blast visual effects: line-clear burst, combo popup, floating score.
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

interface BurstProps {
  x: number;
  y: number;
  size: number;
  color: [string, string];
  onDone: () => void;
  delay?: number;
}

export function CellBurst({ x, y, size, color, onDone, delay = 0 }: BurstProps) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const rot = useSharedValue(0);
  useEffect(() => {
    scale.value = withDelay(delay, withSequence(
      withTiming(1.5, { duration: 140, easing: Easing.out(Easing.quad) }),
      withTiming(0, { duration: 260, easing: Easing.in(Easing.quad) }),
    ));
    opacity.value = withDelay(delay + 140, withTiming(0, { duration: 260 }));
    rot.value = withDelay(delay, withTiming(90, { duration: 400 }));
    const t = setTimeout(onDone, delay + 500);
    return () => clearTimeout(t);
  }, [delay, onDone, opacity, rot, scale]);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rot.value}deg` }],
    opacity: opacity.value,
  }));
  return (
    <Animated.View style={[{ position: "absolute", left: x, top: y, width: size, height: size, borderRadius: 6 }, style]}>
      <LinearGradient colors={color} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, borderRadius: 6 }} />
    </Animated.View>
  );
}

interface ComboProps {
  count: number;
  boardWidth: number;
  onDone: () => void;
}

export function ComboPopup({ count, boardWidth, onDone }: ComboProps) {
  const scale = useSharedValue(0.3);
  const opacity = useSharedValue(0);
  const rot = useSharedValue(-8);

  useEffect(() => {
    scale.value = withSequence(
      withSpring(1.15, { damping: 8, stiffness: 220 }),
      withTiming(1, { duration: 150 }),
      withDelay(500, withTiming(0.7, { duration: 300 })),
    );
    opacity.value = withSequence(
      withTiming(1, { duration: 180 }),
      withDelay(600, withTiming(0, { duration: 300 })),
    );
    rot.value = withSequence(
      withSpring(4, { damping: 6 }),
      withSpring(-2, { damping: 6 }),
      withSpring(0, { damping: 10 }),
    );
    const t = setTimeout(onDone, 1200);
    return () => clearTimeout(t);
  }, [onDone, opacity, rot, scale]);

  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rot.value}deg` }],
    opacity: opacity.value,
  }));

  return (
    <View pointerEvents="none" style={[styles.comboWrap, { width: boardWidth }]}>
      <Animated.View style={style}>
        <LinearGradient
          colors={count >= 4 ? ["#FFD700", "#FF6B00"] : count >= 3 ? ["#FF2E63", "#B224EF"] : ["#4FACFE", "#00F2FE"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.comboBadge}
        >
          <Text style={styles.comboX}>×{count}</Text>
          <Text style={styles.comboText}>COMBO</Text>
        </LinearGradient>
      </Animated.View>
    </View>
  );
}

interface FloatProps {
  x: number;
  y: number;
  value: string;
  color: string;
  onDone: () => void;
}

export function FloatingScore({ x, y, value, color, onDone }: FloatProps) {
  const dy = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.7);

  useEffect(() => {
    dy.value = withTiming(-60, { duration: 900, easing: Easing.out(Easing.cubic) });
    opacity.value = withSequence(
      withTiming(1, { duration: 200 }),
      withDelay(300, withTiming(0, { duration: 400 })),
    );
    scale.value = withSpring(1.1, { damping: 8 });
    const t = setTimeout(onDone, 950);
    return () => clearTimeout(t);
  }, [dy, onDone, opacity, scale]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: dy.value }, { scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View pointerEvents="none" style={[{ position: "absolute", left: x, top: y }, style]}>
      <Text style={[styles.floatText, { color }]}>{value}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  comboWrap: {
    position: "absolute",
    top: "40%",
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  comboBadge: {
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 999,
    alignItems: "center",
    flexDirection: "row",
    gap: 6,
    shadowColor: "#000",
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  comboX: {
    color: "#fff",
    fontSize: 26,
    fontWeight: "900",
    letterSpacing: -0.5,
  },
  comboText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "800",
    letterSpacing: 2,
  },
  floatText: {
    fontSize: 22,
    fontWeight: "900",
    letterSpacing: -0.3,
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 4,
  },
});
