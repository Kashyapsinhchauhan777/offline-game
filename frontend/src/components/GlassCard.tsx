import React from "react";
import { StyleProp, StyleSheet, View, ViewStyle } from "react-native";
import { BlurView } from "expo-blur";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS } from "@/src/theme/colors";

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  intensity?: number;
  borderRadius?: number;
  padding?: number;
  testID?: string;
}

export function GlassCard({ children, style, intensity = 40, borderRadius = RADIUS.lg, padding = 0, testID }: Props) {
  const { mode, palette } = useTheme();
  return (
    <View
      testID={testID}
      style={[
        styles.wrap,
        { borderRadius, borderColor: palette.surfaceGlassBorder },
        style,
      ]}
    >
      <BlurView
        intensity={intensity}
        tint={mode === "dark" ? "dark" : "light"}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />
      <View style={[{ backgroundColor: palette.surfaceGlass, borderRadius, padding }]}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    overflow: "hidden",
  },
});
