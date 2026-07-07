import React from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { BlurView } from "expo-blur";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";

import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { PressableScale } from "./PressableScale";

interface LanguageOption {
  code: string;
  label: string;
  nativeName: string;
  flag: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: "en", label: "English", nativeName: "English", flag: "🇺🇸" },
  { code: "es", label: "Spanish", nativeName: "Español", flag: "🇪🇸" },
  { code: "fr", label: "French", nativeName: "Français", flag: "🇫🇷" },
  { code: "de", label: "German", nativeName: "Deutsch", flag: "🇩🇪" },
  { code: "pt", label: "Portuguese", nativeName: "Português", flag: "🇵🇹" },
  { code: "it", label: "Italian", nativeName: "Italiano", flag: "🇮🇹" },
  { code: "hi", label: "Hindi", nativeName: "हिन्दी", flag: "🇮🇳" },
  { code: "zh", label: "Chinese", nativeName: "中文", flag: "🇨🇳" },
  { code: "ja", label: "Japanese", nativeName: "日本語", flag: "🇯🇵" },
  { code: "ko", label: "Korean", nativeName: "한국어", flag: "🇰🇷" },
  { code: "ar", label: "Arabic", nativeName: "العربية", flag: "🇸🇦" },
  { code: "ru", label: "Russian", nativeName: "Русский", flag: "🇷🇺" },
];

interface Props {
  visible: boolean;
  current: string;
  onSelect: (label: string) => void;
  onClose: () => void;
}

export function LanguagePicker({ visible, current, onSelect, onClose }: Props) {
  const { palette, mode } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.backdrop}>
        <BlurView intensity={30} tint="dark" style={StyleSheet.absoluteFill} />
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} testID="language-backdrop" />
        <Animated.View
          entering={FadeInDown.springify().damping(18)}
          style={[
            styles.sheet,
            { backgroundColor: palette.surfaceBase, borderColor: palette.surfaceGlassBorder },
          ]}
        >
          <View style={styles.grabber} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: palette.textPrimary }]}>Select language</Text>
              <Text style={[styles.subtitle, { color: palette.textTertiary }]}>
                Full translations coming in a future update
              </Text>
            </View>
            <PressableScale testID="language-close" onPress={onClose} hapticKind="light">
              <View style={[styles.closeBtn, { backgroundColor: palette.surfaceGlass }]}>
                <Ionicons name="close" size={18} color={palette.textPrimary} />
              </View>
            </PressableScale>
          </View>

          <View style={styles.list}>
            {LANGUAGES.map((lang) => {
              const selected = current === lang.label;
              return (
                <Animated.View key={lang.code} entering={FadeIn.delay(30 + LANGUAGES.indexOf(lang) * 20)}>
                  <PressableScale
                    testID={`language-${lang.code}`}
                    onPress={() => onSelect(lang.label)}
                    hapticKind="selection"
                    scaleTo={0.97}
                  >
                    <View
                      style={[
                        styles.row,
                        {
                          backgroundColor: selected ? palette.accentPrimary + "22" : "transparent",
                          borderColor: selected ? palette.accentPrimary : palette.surfaceGlassBorder,
                        },
                      ]}
                    >
                      <View style={[styles.flagBadge, { backgroundColor: palette.surfaceGlass }]}>
                        <Text style={styles.flag}>{lang.flag}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.langLabel, { color: palette.textPrimary }]}>{lang.nativeName}</Text>
                        <Text style={[styles.langSub, { color: palette.textTertiary }]}>{lang.label}</Text>
                      </View>
                      {selected ? (
                        <View style={[styles.checkBadge, { backgroundColor: palette.accentPrimary }]}>
                          <Ionicons name="checkmark" size={14} color="#fff" />
                        </View>
                      ) : null}
                    </View>
                  </PressableScale>
                </Animated.View>
              );
            })}
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  sheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    maxHeight: "82%",
  },
  grabber: {
    alignSelf: "center",
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 20,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 12,
    fontWeight: "500",
    marginTop: 2,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  list: {
    gap: SPACING.sm,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
  flagBadge: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  flag: {
    fontSize: 22,
  },
  langLabel: {
    fontSize: 15,
    fontWeight: "700",
  },
  langSub: {
    fontSize: 11,
    fontWeight: "500",
    marginTop: 2,
  },
  checkBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
