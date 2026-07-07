import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS } from "@/src/theme/colors";
import { PressableScale } from "@/src/components/PressableScale";

const TABS = [
  { name: "home", label: "Home", icon: "home", iconOutline: "home-outline" },
  { name: "games", label: "Games", icon: "game-controller", iconOutline: "game-controller-outline" },
  { name: "achievements", label: "Awards", icon: "trophy", iconOutline: "trophy-outline" },
  { name: "settings", label: "Settings", icon: "settings-sharp", iconOutline: "settings-outline" },
] as const;

export default function TabsLayout() {
  const { palette, mode } = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{ headerShown: false, animation: "shift" }}
      tabBar={({ state, navigation }) => (
        <View
          pointerEvents="box-none"
          style={[styles.tabBarWrap, { paddingBottom: Math.max(insets.bottom, 12) }]}
        >
          <View
            style={[
              styles.tabBar,
              { borderColor: palette.surfaceGlassBorder, backgroundColor: mode === "dark" ? "rgba(15,15,22,0.72)" : "rgba(255,255,255,0.85)" },
            ]}
          >
            <BlurView
              intensity={70}
              tint={mode === "dark" ? "dark" : "light"}
              style={[StyleSheet.absoluteFill, { borderRadius: RADIUS.pill }]}
            />
            {TABS.map((tab, idx) => {
              const isFocused = state.index === idx;
              const routeName = state.routes[idx]?.name;
              return (
                <PressableScale
                  key={tab.name}
                  testID={`tab-${tab.name}`}
                  hapticKind="selection"
                  onPress={() => {
                    if (routeName) navigation.navigate(routeName as never);
                  }}
                  style={styles.tabBtn}
                >
                  <View style={styles.tabInner}>
                    <Ionicons
                      name={(isFocused ? tab.icon : tab.iconOutline) as any}
                      size={22}
                      color={isFocused ? palette.accentPrimary : palette.textTertiary}
                    />
                    <Text
                      style={[
                        styles.tabLabel,
                        { color: isFocused ? palette.accentPrimary : palette.textTertiary },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </View>
      )}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="games" />
      <Tabs.Screen name="achievements" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    paddingHorizontal: 16,
  },
  tabBar: {
    flexDirection: "row",
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 8,
    overflow: "hidden",
    width: "100%",
    maxWidth: 460,
  },
  tabBtn: {
    flex: 1,
  },
  tabInner: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    gap: 2,
  },
  tabLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 0.4,
  },
});
