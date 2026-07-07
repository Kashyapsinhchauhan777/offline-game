import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { GameShell } from "@/src/components/GameShell";
import { GameOverModal } from "@/src/components/GameOverModal";
import { PressableScale } from "@/src/components/PressableScale";
import { ScoreStrip } from "@/src/components/ScoreStrip";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { haptic } from "@/src/utils/haptics";
import { Bottle, CAPACITY, COLORS, findHint, generateLevel, isSolved, pour } from "@/src/games/water-sort/engine";

const GAME_ID = "water_sort";
const GRADIENT: [string, string] = ["#43E97B", "#38F9D7"];

function colorCountForLevel(level: number): number {
  return Math.min(9, 4 + Math.floor((level - 1) / 2));
}

export default function WaterSortScreen() {
  const { palette } = useTheme();
  const { data, recordGame, addCoins } = usePlayerData();
  const { width } = useWindowDimensions();
  const [level, setLevel] = useState(1);
  const [bottles, setBottles] = useState<Bottle[]>(() => generateLevel(4));
  const [selected, setSelected] = useState<number | null>(null);
  const [history, setHistory] = useState<Bottle[][]>([]);
  const [moves, setMoves] = useState(0);
  const [hintPair, setHintPair] = useState<[number, number] | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  const numBottles = bottles.length;
  const bottleWidth = Math.max(48, Math.min(64, (width - SPACING.lg * 2) / Math.min(6, numBottles) - 8));
  const bottleHeight = bottleWidth * 3.2;

  const newLevel = useCallback((lv: number) => {
    setLevel(lv);
    setBottles(generateLevel(colorCountForLevel(lv)));
    setSelected(null);
    setHistory([]);
    setMoves(0);
    setHintPair(null);
    setModalOpen(false);
  }, []);

  const tap = (idx: number) => {
    setHintPair(null);
    if (selected === null) {
      if (bottles[idx].length === 0) return;
      setSelected(idx);
      haptic("selection", data.settings.vibrationEnabled);
      return;
    }
    if (selected === idx) {
      setSelected(null);
      return;
    }
    const next = pour(bottles, selected, idx);
    if (next) {
      setHistory((h) => [...h.slice(-15), bottles]);
      setBottles(next);
      setMoves((m) => m + 1);
      haptic("light", data.settings.vibrationEnabled);
    } else {
      haptic("warning", data.settings.vibrationEnabled);
    }
    setSelected(null);
  };

  useEffect(() => {
    if (isSolved(bottles) && bottles.some((b) => b.length > 0)) {
      const score = Math.max(20, 200 - moves * 3);
      const coins = 20 + level * 5;
      (async () => {
        await recordGame(GAME_ID, { score, win: true, coinsEarned: coins });
        setTimeout(() => setModalOpen(true), 400);
      })();
    }
  }, [bottles, moves, level, recordGame]);

  const undo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBottles(last);
    setSelected(null);
    setHintPair(null);
    haptic("selection", data.settings.vibrationEnabled);
  };

  const hint = () => {
    if (data.coins < 5) {
      haptic("warning", data.settings.vibrationEnabled);
      return;
    }
    const h = findHint(bottles);
    if (h) {
      addCoins(-5);
      setHintPair(h);
      haptic("light", data.settings.vibrationEnabled);
    }
  };

  const restart = () => newLevel(level);
  const nextLevel = () => newLevel(level + 1);

  // Split bottles into 2 rows if there are many
  const rowSize = numBottles <= 6 ? numBottles : Math.ceil(numBottles / 2);
  const rows = useMemo(() => {
    const arr: Bottle[][] = [];
    for (let i = 0; i < bottles.length; i += rowSize) arr.push(bottles.slice(i, i + rowSize));
    return arr;
  }, [bottles, rowSize]);

  return (
    <GameShell
      testID="game-water-sort"
      title={`Water Sort · Lv ${level}`}
      subtitle={`${moves} moves · ${bottles.filter((b) => b.length === CAPACITY && b.every((v) => v === b[0])).length}/${bottles.filter((b) => b.length > 0).length} sorted`}
      gradient={GRADIENT}
      right={
        <PressableScale testID="water-restart" onPress={restart} hapticKind="light">
          <View style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name="refresh" size={20} color={palette.textPrimary} />
          </View>
        </PressableScale>
      }
    >
      <ScoreStrip
        items={[
          { label: "LEVEL", value: level },
          { label: "MOVES", value: moves },
          { label: "COINS", value: data.coins, accent: palette.coinGold },
        ]}
      />

      <View style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: SPACING.md }}>
        {rows.map((row, rIdx) => {
          const startIdx = rIdx * rowSize;
          return (
            <View key={rIdx} style={{ flexDirection: "row", gap: 10 }}>
              {row.map((b, i) => {
                const idx = startIdx + i;
                const isSel = selected === idx;
                const isHint = hintPair && (hintPair[0] === idx || hintPair[1] === idx);
                return (
                  <PressableScale
                    key={idx}
                    testID={`bottle-${idx}`}
                    onPress={() => tap(idx)}
                    hapticKind="none"
                    scaleTo={0.94}
                  >
                    <View
                      style={[
                        styles.bottle,
                        {
                          width: bottleWidth,
                          height: bottleHeight,
                          borderColor: isSel ? palette.accentPrimary : isHint ? palette.coinGold : palette.textTertiary,
                          borderWidth: isSel || isHint ? 3 : 2,
                          transform: [{ translateY: isSel ? -14 : 0 }],
                          backgroundColor: palette.surfaceBase,
                        },
                      ]}
                    >
                      {/* liquid layers from bottom to top */}
                      {b.map((c, layer) => {
                        const layerHeight = (bottleHeight - 12) / CAPACITY;
                        return (
                          <View
                            key={layer}
                            style={{
                              position: "absolute",
                              left: 4,
                              right: 4,
                              bottom: 4 + layer * layerHeight,
                              height: layerHeight,
                              backgroundColor: COLORS[c],
                              borderTopLeftRadius: layer === b.length - 1 ? 6 : 0,
                              borderTopRightRadius: layer === b.length - 1 ? 6 : 0,
                              borderBottomLeftRadius: layer === 0 ? bottleWidth / 2 : 0,
                              borderBottomRightRadius: layer === 0 ? bottleWidth / 2 : 0,
                            }}
                          />
                        );
                      })}
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          );
        })}
      </View>

      <View style={styles.actions}>
        <PressableScale testID="water-undo" onPress={undo} hapticKind="light" disabled={history.length === 0}>
          <View style={[styles.actionBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder, opacity: history.length ? 1 : 0.5 }]}>
            <Ionicons name="arrow-undo" size={16} color={palette.textPrimary} />
            <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>Undo</Text>
          </View>
        </PressableScale>
        <PressableScale testID="water-hint" onPress={hint} hapticKind="light" disabled={data.coins < 5}>
          <View style={[styles.actionBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.coinGold + "50", opacity: data.coins >= 5 ? 1 : 0.5 }]}>
            <Ionicons name="bulb-outline" size={16} color={palette.coinGold} />
            <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>Hint (5)</Text>
          </View>
        </PressableScale>
        <PressableScale testID="water-next" onPress={nextLevel} hapticKind="light">
          <View style={[styles.actionBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name="play-skip-forward" size={16} color={palette.textPrimary} />
            <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>Skip</Text>
          </View>
        </PressableScale>
      </View>

      <GameOverModal
        visible={modalOpen}
        win={true}
        title={`Level ${level} solved!`}
        score={Math.max(20, 200 - moves * 3)}
        best={data.bestScores[GAME_ID] ?? 0}
        coinsEarned={20 + level * 5}
        gradient={GRADIENT}
        onReplay={nextLevel}
        onHome={() => setModalOpen(false)}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  bottle: {
    borderWidth: 2,
    borderRadius: 12,
    overflow: "hidden",
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  actions: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.md,
    justifyContent: "center",
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
  },
});
