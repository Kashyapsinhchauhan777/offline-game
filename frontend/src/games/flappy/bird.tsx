// Flappy bird with animated flapping wings & floating score popups.
import React, { useEffect } from "react";
import { StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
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
import { LinearGradient } from "expo-linear-gradient";

interface BirdProps {
  size: number;
  velocity: number;
  flapTrigger: number;
  gradient: [string, string];
}

// A stylised bird: gradient body, animated wings that flap on trigger, tilts with velocity.
export function AnimatedBird({ size, velocity, flapTrigger, gradient }: BirdProps) {
  const wingLeft = useSharedValue(0);
  const wingRight = useSharedValue(0);
  const rot = useSharedValue(0);

  // Continuous soft flap
  useEffect(() => {
    wingLeft.value = withRepeat(
      withSequence(
        withTiming(-8, { duration: 220, easing: Easing.inOut(Easing.quad) }),
        withTiming(8, { duration: 220, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
    wingRight.value = withRepeat(
      withSequence(
        withTiming(8, { duration: 220, easing: Easing.inOut(Easing.quad) }),
        withTiming(-8, { duration: 220, easing: Easing.inOut(Easing.quad) }),
      ),
      -1,
      true,
    );
  }, [wingLeft, wingRight]);

  // Big flap on tap
  useEffect(() => {
    if (flapTrigger > 0) {
      wingLeft.value = withSequence(
        withTiming(-40, { duration: 90 }),
        withSpring(0, { damping: 6, stiffness: 200 }),
      );
      wingRight.value = withSequence(
        withTiming(40, { duration: 90 }),
        withSpring(0, { damping: 6, stiffness: 200 }),
      );
    }
  }, [flapTrigger, wingLeft, wingRight]);

  // Smooth rotation matching velocity
  useEffect(() => {
    const target = Math.max(-25, Math.min(85, velocity * 4));
    rot.value = withSpring(target, { damping: 12, stiffness: 200 });
  }, [velocity, rot]);

  const bodyStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rot.value}deg` }],
  }));
  const leftWingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wingLeft.value}deg` }],
  }));
  const rightWingStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${wingRight.value}deg` }],
  }));

  return (
    <Animated.View style={[{ width: size, height: size, alignItems: "center", justifyContent: "center" }, bodyStyle]}>
      {/* Wings */}
      <Animated.View style={[styles.wing, { left: -size * 0.25, top: size * 0.25 }, leftWingStyle]}>
        <View style={[styles.wingShape, { backgroundColor: gradient[0] }]} />
      </Animated.View>
      <Animated.View style={[styles.wing, { right: -size * 0.25, top: size * 0.25 }, rightWingStyle]}>
        <View style={[styles.wingShape, { backgroundColor: gradient[1] }]} />
      </Animated.View>
      {/* Body */}
      <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={[styles.body, { width: size, height: size, borderRadius: size / 2 }]}>
        {/* Eye */}
        <View style={[styles.eye, { top: size * 0.28, right: size * 0.22, width: size * 0.22, height: size * 0.22, borderRadius: size * 0.11 }]}>
          <View style={{ width: size * 0.1, height: size * 0.1, borderRadius: size * 0.05, backgroundColor: "#000" }} />
        </View>
        {/* Beak */}
        <View style={{ position: "absolute", right: -size * 0.14, top: size * 0.42, width: 0, height: 0, borderTopWidth: size * 0.09, borderBottomWidth: size * 0.09, borderLeftWidth: size * 0.16, borderTopColor: "transparent", borderBottomColor: "transparent", borderLeftColor: "#FFCA28" }} />
      </LinearGradient>
    </Animated.View>
  );
}

interface ScorePopProps {
  onDone: () => void;
}

export function ScorePop({ onDone }: ScorePopProps) {
  const y = useSharedValue(0);
  const opacity = useSharedValue(0);
  const scale = useSharedValue(0.6);
  useEffect(() => {
    y.value = withTiming(-40, { duration: 700, easing: Easing.out(Easing.cubic) });
    opacity.value = withSequence(
      withTiming(1, { duration: 150 }),
      withDelay(250, withTiming(0, { duration: 300 })),
    );
    scale.value = withSpring(1.1);
    const t = setTimeout(onDone, 720);
    return () => clearTimeout(t);
  }, [y, opacity, scale, onDone]);
  const style = useAnimatedStyle(() => ({
    transform: [{ translateY: y.value }, { scale: scale.value }],
    opacity: opacity.value,
  }));
  return (
    <Animated.View pointerEvents="none" style={[styles.scorePop, style]}>
      <Text style={styles.scorePopText}>+1</Text>
    </Animated.View>
  );
}

interface TrailProps {
  x: number;
  y: number;
  gradient: [string, string];
  delay: number;
}

export function TrailDot({ x, y, gradient, delay }: TrailProps) {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: 8 - delay * 1.2,
        height: 8 - delay * 1.2,
        borderRadius: 4,
        opacity: Math.max(0.05, 0.7 - delay * 0.11),
        backgroundColor: gradient[0],
      }}
    />
  );
}

interface CloudProps {
  x: number;
  y: number;
  size: number;
  opacity: number;
}
export function Cloud({ x, y, size, opacity }: CloudProps) {
  return (
    <View style={{ position: "absolute", left: x, top: y, opacity }} pointerEvents="none">
      <Ionicons name="cloud" size={size} color="#fff" />
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOpacity: 0.3,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 4,
  },
  wing: {
    position: "absolute",
    zIndex: 0,
  },
  wingShape: {
    width: 20,
    height: 12,
    borderRadius: 8,
  },
  eye: {
    position: "absolute",
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
  },
  scorePop: {
    position: "absolute",
    alignSelf: "center",
    top: "38%",
  },
  scorePopText: {
    color: "#FFD700",
    fontSize: 40,
    fontWeight: "900",
    textShadowColor: "rgba(0,0,0,0.5)",
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 6,
  },
});
