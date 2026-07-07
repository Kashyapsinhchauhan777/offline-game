// Score-strip: shows Score / Best / Extras in a row.
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";

interface Item {
  label: string;
  value: string | number;
  accent?: string;
  testID?: string;
}

export function ScoreStrip({ items }: { items: Item[] }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
      {items.map((it, idx) => (
        <React.Fragment key={it.label}>
          <View style={styles.block} testID={it.testID}>
            <Text style={[styles.label, { color: palette.textTertiary }]}>{it.label}</Text>
            <Text style={[styles.value, { color: it.accent ?? palette.textPrimary }]}>{it.value}</Text>
          </View>
          {idx < items.length - 1 ? <View style={[styles.divider, { backgroundColor: palette.surfaceGlassBorder }]} /> : null}
        </React.Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    alignItems: "center",
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  block: {
    flex: 1,
    alignItems: "center",
  },
  label: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.4,
  },
  value: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
    marginTop: 2,
  },
  divider: {
    width: StyleSheet.hairlineWidth,
    height: 30,
  },
});
