import React from "react";
import { ScrollView, Share, StyleSheet, Switch, Text, View, Linking, Alert } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { PressableScale } from "@/src/components/PressableScale";

interface RowProps {
  icon: string;
  label: string;
  sub?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  testID?: string;
  danger?: boolean;
}

function Row({ icon, label, sub, right, onPress, testID, danger }: RowProps) {
  const { palette } = useTheme();
  return (
    <PressableScale onPress={onPress} testID={testID} hapticKind="selection" scaleTo={0.98}>
      <View style={[styles.row, { borderBottomColor: palette.surfaceGlassBorder }]}>
        <View style={[styles.rowIcon, { backgroundColor: danger ? palette.error + "22" : palette.surfaceGlass }]}>
          <Ionicons name={icon as any} size={18} color={danger ? palette.error : palette.textSecondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowLabel, { color: danger ? palette.error : palette.textPrimary }]}>{label}</Text>
          {sub ? <Text style={[styles.rowSub, { color: palette.textTertiary }]}>{sub}</Text> : null}
        </View>
        {right}
      </View>
    </PressableScale>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  const { palette } = useTheme();
  return (
    <View style={{ marginTop: SPACING.xl }}>
      <Text style={[styles.groupTitle, { color: palette.textTertiary }]}>{title}</Text>
      <View style={[styles.group, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
        {children}
      </View>
    </View>
  );
}

export default function SettingsScreen() {
  const { palette, mode, preference, setPreference } = useTheme();
  const { data, updateSettings, resetAll } = usePlayerData();
  const insets = useSafeAreaInsets();
  const [languageOpen, setLanguageOpen] = useState(false);

  const shareApp = async () => {
    try {
      await Share.share({ message: "Arcadia Offline — 7 premium games, zero internet needed. Try it!" });
    } catch { /* ignore */ }
  };

  const rateApp = () => {
    Linking.openURL("https://play.google.com/store").catch(() => { /* ignore */ });
  };

  const confirmReset = () => {
    Alert.alert("Reset all data?", "This clears your scores, coins, streak and achievements.", [
      { text: "Cancel", style: "cancel" },
      { text: "Reset", style: "destructive", onPress: resetAll },
    ]);
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: palette.background }]}>
      <LinearGradient
        colors={mode === "dark" ? ["#0A0518", "#05050A"] : ["#FFFFFF", "#F5F5F7"]}
        style={StyleSheet.absoluteFill}
      />
      <ScrollView contentContainerStyle={{ paddingHorizontal: SPACING.lg, paddingBottom: 140 + insets.bottom, paddingTop: SPACING.md }}>
        <Text style={[styles.kicker, { color: palette.textTertiary }]}>PREFERENCES</Text>
        <Text style={[styles.title, { color: palette.textPrimary }]}>Settings</Text>

        <Group title="APPEARANCE">
          <View style={styles.themeGrid}>
            {(["dark", "light", "system"] as const).map((opt) => {
              const selected = preference === opt;
              return (
                <PressableScale
                  key={opt}
                  testID={`theme-option-${opt}`}
                  hapticKind="selection"
                  onPress={() => setPreference(opt)}
                  style={{ flex: 1 }}
                >
                  <View
                    style={[
                      styles.themeChip,
                      {
                        backgroundColor: selected ? palette.accentPrimary : "transparent",
                        borderColor: selected ? palette.accentPrimary : palette.surfaceGlassBorder,
                      },
                    ]}
                  >
                    <Ionicons
                      name={opt === "dark" ? "moon" : opt === "light" ? "sunny" : "phone-portrait-outline"}
                      size={16}
                      color={selected ? "#fff" : palette.textSecondary}
                    />
                    <Text style={{ color: selected ? "#fff" : palette.textSecondary, fontWeight: "700", textTransform: "capitalize" }}>
                      {opt}
                    </Text>
                  </View>
                </PressableScale>
              );
            })}
          </View>
        </Group>

        <Group title="AUDIO & FEEDBACK">
          <Row
            testID="setting-sound"
            icon="volume-high-outline"
            label="Sound effects"
            sub="Button clicks & game SFX"
            right={
              <Switch
                value={data.settings.soundEnabled}
                onValueChange={(v) => updateSettings({ soundEnabled: v })}
                trackColor={{ true: palette.accentPrimary, false: palette.surfaceGlass }}
                thumbColor="#fff"
              />
            }
          />
          <Row
            testID="setting-music"
            icon="musical-notes-outline"
            label="Background music"
            sub="Ambient game music"
            right={
              <Switch
                value={data.settings.musicEnabled}
                onValueChange={(v) => updateSettings({ musicEnabled: v })}
                trackColor={{ true: palette.accentPrimary, false: palette.surfaceGlass }}
                thumbColor="#fff"
              />
            }
          />
          <Row
            testID="setting-vibration"
            icon="phone-portrait-outline"
            label="Vibration"
            sub="Haptic feedback"
            right={
              <Switch
                value={data.settings.vibrationEnabled}
                onValueChange={(v) => updateSettings({ vibrationEnabled: v })}
                trackColor={{ true: palette.accentPrimary, false: palette.surfaceGlass }}
                thumbColor="#fff"
              />
            }
          />
        </Group>

        <Group title="LANGUAGE">
          <Row
            testID="setting-language"
            icon="language-outline"
            label="Language"
            sub={data.settings.language}
            onPress={() => setLanguageOpen(true)}
            right={<Ionicons name="chevron-forward" size={16} color={palette.textTertiary} />}
          />
        </Group>

        <Group title="ABOUT">
          <Row testID="setting-privacy" icon="lock-closed-outline" label="Privacy Policy" onPress={() => Linking.openURL("https://example.com/privacy").catch(() => { /* noop */ })} right={<Ionicons name="chevron-forward" size={16} color={palette.textTertiary} />} />
          <Row testID="setting-terms" icon="document-text-outline" label="Terms of Service" onPress={() => Linking.openURL("https://example.com/terms").catch(() => { /* noop */ })} right={<Ionicons name="chevron-forward" size={16} color={palette.textTertiary} />} />
          <Row testID="setting-rate" icon="star-outline" label="Rate Arcadia" onPress={rateApp} right={<Ionicons name="chevron-forward" size={16} color={palette.textTertiary} />} />
          <Row testID="setting-share" icon="share-outline" label="Share app" onPress={shareApp} right={<Ionicons name="chevron-forward" size={16} color={palette.textTertiary} />} />
          <Row testID="setting-restore" icon="refresh-outline" label="Restore Purchases" sub="Coming soon" right={<Ionicons name="chevron-forward" size={16} color={palette.textTertiary} />} />
        </Group>

        <Group title="DATA">
          <Row
            testID="setting-reset"
            icon="trash-outline"
            label="Reset all progress"
            sub="Clears scores, coins & achievements"
            danger
            onPress={confirmReset}
          />
        </Group>

        <Text style={[styles.footer, { color: palette.textTertiary }]}>
          Arcadia Offline · v1.0.0 · Made with ♥
        </Text>
      </ScrollView>

      <LanguagePicker
        visible={languageOpen}
        current={data.settings.language}
        onSelect={(label) => {
          updateSettings({ language: label });
          setLanguageOpen(false);
        }}
        onClose={() => setLanguageOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  kicker: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: -0.6,
    marginTop: 2,
  },
  groupTitle: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
    marginLeft: SPACING.md,
    marginBottom: SPACING.sm,
  },
  group: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  rowSub: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  themeGrid: {
    flexDirection: "row",
    gap: SPACING.sm,
    padding: SPACING.md,
  },
  themeChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    paddingVertical: 12,
  },
  footer: {
    marginTop: SPACING.xl,
    textAlign: "center",
    fontSize: 12,
    fontWeight: "600",
  },
});
