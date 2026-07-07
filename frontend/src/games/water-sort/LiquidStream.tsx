// Curved animated liquid stream from source bottle to destination bottle.
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";

import { COLORS } from "@/src/games/water-sort/engine";

interface Props {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: number;
  amount: number; // 1..CAPACITY
  onDone: () => void;
}

// Represents multiple droplets falling along a curved path (approximated by a series
// of Animated.View drops timed with delays).
export function LiquidStream({ fromX, fromY, toX, toY, color, amount, onDone }: Props) {
  const dropCount = Math.max(6, amount * 3);
  useEffect(() => {
    const t = setTimeout(onDone, 620);
    return () => clearTimeout(t);
  }, [onDone]);

  const dx = toX - fromX;
  const dy = toY - fromY;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: dropCount }).map((_, i) => (
        <Drop
          key={i}
          index={i}
          total={dropCount}
          x0={fromX}
          y0={fromY}
          dx={dx}
          dy={dy}
          color={COLORS[color]}
        />
      ))}
    </View>
  );
}

function Drop({
  index, total, x0, y0, dx, dy, color,
}: { index: number; total: number; x0: number; y0: number; dx: number; dy: number; color: string }) {
  const t = useSharedValue(0);

  useEffect(() => {
    const delay = (index / total) * 260;
    t.value = withDelay(delay, withTiming(1, { duration: 380, easing: Easing.in(Easing.quad) }));
  }, [index, total, t]);

  const style = useAnimatedStyle(() => {
    const p = t.value;
    // Curve: x lerp linear; y arc (start goes up then down)
    const arc = Math.sin(p * Math.PI) * 40;
    return {
      transform: [
        { translateX: x0 + dx * p },
        { translateY: y0 + dy * p - arc },
      ],
      opacity: p < 0.05 ? 0 : p > 0.9 ? (1 - (p - 0.9) * 10) : 1,
    };
  });

  return (
    <Animated.View
      style={[
        styles.drop,
        { backgroundColor: color },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  drop: {
    position: "absolute",
    width: 7,
    height: 12,
    borderRadius: 4,
    left: -3.5,
    top: -6,
  },
});
