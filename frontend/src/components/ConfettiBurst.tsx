import React, { useEffect, useMemo } from "react";
import { Dimensions, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

const COLORS = ["#FF2E63", "#08D9D6", "#FFD700", "#B224EF", "#00E676", "#F76B1C", "#4FACFE"];
const { width, height } = Dimensions.get("window");

function Piece({ index, active }: { index: number; active: boolean }) {
  const color = COLORS[index % COLORS.length];
  const startX = (index / 40) * width;
  const y = useSharedValue(-40);
  const x = useSharedValue(startX);
  const rot = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (!active) return;
    const delay = (index % 20) * 40;
    const drift = (Math.random() - 0.5) * 120;
    opacity.value = withDelay(delay, withTiming(1, { duration: 200 }));
    y.value = withDelay(delay, withTiming(height + 40, { duration: 2500 + (index % 5) * 200, easing: Easing.out(Easing.quad) }));
    x.value = withDelay(delay, withTiming(startX + drift, { duration: 2500 }));
    rot.value = withDelay(delay, withTiming(720, { duration: 2500 }));
  }, [active, height, index, opacity, rot, startX, x, y]);

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: x.value }, { translateY: y.value }, { rotate: `${rot.value}deg` }],
    opacity: opacity.value,
  }));

  return <Animated.View style={[styles.piece, { backgroundColor: color }, style]} />;
}

export function ConfettiBurst({ active }: { active: boolean }) {
  const pieces = useMemo(() => Array.from({ length: 40 }, (_, i) => i), []);
  if (!active) return null;
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {pieces.map((i) => (
        <Piece key={i} index={i} active={active} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  piece: {
    position: "absolute",
    width: 10,
    height: 16,
    borderRadius: 2,
  },
});
