// Beautiful animated bottle with pour animation.
import React, { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { PressableScale } from "@/src/components/PressableScale";
import { CAPACITY, COLORS } from "@/src/games/water-sort/engine";

interface Props {
  bottle: number[];
  index: number;
  width: number;
  height: number;
  selected: boolean;
  hinted: boolean;
  completed: boolean; // full & single color
  onPress: () => void;
  pouring: { toIndex: number; direction: 1 | -1 } | null; // when this bottle is currently pouring; direction: +1 pour right, -1 pour left
  pouringInto: boolean; // when this bottle is currently receiving a pour
  isCompletedFlash: boolean; // just became complete
  targetOffsetX: number; // horizontal delta to destination bottle (visual translate)
  borderColor: string;
  bgColor: string;
  outlineDefault: string;
}

export function AnimatedBottle({
  bottle,
  index: _index,
  width,
  height,
  selected,
  hinted,
  completed,
  onPress,
  pouring,
  pouringInto,
  isCompletedFlash,
  targetOffsetX,
  borderColor,
  bgColor,
  outlineDefault,
}: Props) {
  const lift = useSharedValue(0);
  const sway = useSharedValue(0);
  const tilt = useSharedValue(0);
  const shift = useSharedValue(0);
  const flash = useSharedValue(0);
  const glow = useSharedValue(0);

  // Selection lift + gentle sway
  useEffect(() => {
    if (selected && !pouring) {
      lift.value = withSpring(-18, { damping: 12, stiffness: 180 });
      sway.value = withRepeat(
        withSequence(
          withTiming(-2, { duration: 900, easing: Easing.inOut(Easing.quad) }),
          withTiming(2, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        true,
      );
    } else if (!pouring) {
      lift.value = withSpring(0);
      sway.value = withTiming(0, { duration: 200 });
    }
  }, [selected, pouring, lift, sway]);

  // Pour animation: rise, translate toward destination, tilt, then return
  useEffect(() => {
    if (!pouring) return;
    // Use the direction sign passed in from the parent (index-based), which is reliable
    // regardless of onLayout position readings.
    const dir = pouring.direction;
    const tiltAngle = 45 * dir;
    lift.value = withSpring(-40, { damping: 15, stiffness: 200 });
    shift.value = withTiming(targetOffsetX * 0.5, { duration: 260 });
    tilt.value = withSequence(
      withTiming(tiltAngle, { duration: 260, easing: Easing.out(Easing.cubic) }),
      withDelay(200, withTiming(0, { duration: 220, easing: Easing.in(Easing.cubic) })),
    );
    // return home
    shift.value = withDelay(500, withTiming(0, { duration: 220 }));
    lift.value = withDelay(560, withSpring(0));
  }, [pouring, targetOffsetX, lift, tilt, shift]);

  // Completed pulse glow
  useEffect(() => {
    if (completed) {
      glow.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.4, { duration: 900, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        true,
      );
    } else {
      glow.value = withTiming(0);
    }
  }, [completed, glow]);

  // Just completed flash
  useEffect(() => {
    if (isCompletedFlash) {
      flash.value = withSequence(
        withTiming(1, { duration: 200 }),
        withTiming(0, { duration: 500 }),
      );
    }
  }, [isCompletedFlash, flash]);

  const bottleStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: lift.value },
      { translateX: shift.value + sway.value },
      { rotate: `${tilt.value}deg` },
    ],
  }));

  const glowStyle = useAnimatedStyle(() => ({
    opacity: Math.max(glow.value, flash.value),
    transform: [{ scale: 1 + glow.value * 0.06 + flash.value * 0.12 }],
  }));

  const layerHeight = (height - 12) / CAPACITY;

  return (
    <PressableScale onPress={onPress} hapticKind="none" scaleTo={0.94}>
      <View style={{ width, height, alignItems: "center", justifyContent: "center" }}>
        {/* completion glow ring */}
        <Animated.View
          pointerEvents="none"
          style={[
            styles.glow,
            {
              width: width + 20,
              height: height + 20,
              borderColor: "#FFD700",
              borderRadius: width * 0.6,
            },
            glowStyle,
          ]}
        />
        <Animated.View
          style={[
            styles.bottle,
            {
              width,
              height,
              borderColor: selected ? "#FFFFFF" : hinted ? "#FFD700" : outlineDefault,
              borderWidth: selected || hinted ? 3 : 2,
              backgroundColor: bgColor,
            },
            bottleStyle,
          ]}
        >
          {bottle.map((c, layer) => (
            <View
              key={layer}
              style={{
                position: "absolute",
                left: 4,
                right: 4,
                bottom: 4 + layer * layerHeight,
                height: layerHeight,
                backgroundColor: COLORS[c],
                borderTopLeftRadius: layer === bottle.length - 1 ? 6 : 0,
                borderTopRightRadius: layer === bottle.length - 1 ? 6 : 0,
                borderBottomLeftRadius: layer === 0 ? width / 2 : 0,
                borderBottomRightRadius: layer === 0 ? width / 2 : 0,
              }}
            />
          ))}
          {/* Glossy highlight */}
          <View
            pointerEvents="none"
            style={{
              position: "absolute",
              left: 6,
              top: 8,
              width: 4,
              bottom: 8,
              backgroundColor: "rgba(255,255,255,0.14)",
              borderRadius: 2,
            }}
          />
          {/* Receiving pulse */}
          {pouringInto ? <ReceivingPulse /> : null}
        </Animated.View>
      </View>
      {/* borderColor unused reference to satisfy typing */}
      <View style={{ height: 0, borderColor }} />
    </PressableScale>
  );
}

function ReceivingPulse() {
  const scale = useSharedValue(0.9);
  const opacity = useSharedValue(0);
  useEffect(() => {
    scale.value = withSequence(
      withTiming(1.08, { duration: 220 }),
      withTiming(1, { duration: 220 }),
    );
    opacity.value = withSequence(
      withTiming(0.4, { duration: 200 }),
      withTiming(0, { duration: 400 }),
    );
  }, [scale, opacity]);
  const style = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }], opacity: opacity.value }));
  return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: 12, backgroundColor: "#fff" }, style]} />;
}

const styles = StyleSheet.create({
  bottle: {
    borderWidth: 2,
    borderRadius: 12,
    overflow: "hidden",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  glow: {
    position: "absolute",
    borderWidth: 2,
  },
});
