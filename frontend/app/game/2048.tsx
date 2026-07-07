import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

import { GameShell } from "@/src/components/GameShell";
import { GameOverModal } from "@/src/components/GameOverModal";
import { PressableScale } from "@/src/components/PressableScale";
import { ScoreStrip } from "@/src/components/ScoreStrip";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { haptic } from "@/src/utils/haptics";
import { canMove, Grid, maxTile, Move, move, newGame, SIZE, TILE_COLORS } from "@/src/games/2048/engine";

const GAME_ID = "2048";
const GRADIENT: [string, string] = ["#FF0844", "#FFB199"];
const COLORS = TILE_COLORS();

export default function Game2048Screen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - SPACING.lg * 2, 380);
  const gap = 8;
  const tileSize = (boardSize - gap * (SIZE + 1)) / SIZE;

  const [grid, setGrid] = useState<Grid>(() => newGame());
  const [score, setScore] = useState(0);
  const [history, setHistory] = useState<{ grid: Grid; score: number }[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [ended, setEnded] = useState(false);

  const doMove = useCallback((dir: Move) => {
    if (ended) return;
    const res = move(grid, dir);
    if (!res.moved) return;
    haptic("light", data.settings.vibrationEnabled);
    setHistory((h) => [...h.slice(-8), { grid, score }]);
    // add random tile
    const empties: [number, number][] = [];
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (res.grid[r][c] === 0) empties.push([r, c]);
    if (empties.length > 0) {
      const [r, c] = empties[Math.floor(Math.random() * empties.length)];
      res.grid[r][c] = Math.random() < 0.9 ? 2 : 4;
    }
    setGrid(res.grid);
    setScore((s) => s + res.gained);
  }, [grid, score, ended, data.settings.vibrationEnabled]);

  // Check end
  useEffect(() => {
    if (!canMove(grid) && !ended) {
      setEnded(true);
      (async () => {
        const best = data.bestScores[GAME_ID] ?? 0;
        const isNewBest = score > best;
        const coins = Math.max(5, Math.floor(score / 20));
        await recordGame(GAME_ID, { score, win: isNewBest, coinsEarned: coins });
        setModalOpen(true);
      })();
    }
  }, [grid, ended, score, data.bestScores, recordGame]);

  const pan = Gesture.Pan()
    .minDistance(15)
    .onEnd((e) => {
      "worklet";
      const absX = Math.abs(e.translationX);
      const absY = Math.abs(e.translationY);
      if (absX < 20 && absY < 20) return;
      if (absX > absY) {
        if (e.translationX > 0) runOnJS(doMove)("right"); else runOnJS(doMove)("left");
      } else {
        if (e.translationY > 0) runOnJS(doMove)("down"); else runOnJS(doMove)("up");
      }
    });

  const undo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setGrid(last.grid);
    setScore(last.score);
    setEnded(false);
    setModalOpen(false);
    haptic("selection", data.settings.vibrationEnabled);
  };

  const restart = () => {
    setGrid(newGame());
    setScore(0);
    setHistory([]);
    setEnded(false);
    setModalOpen(false);
  };

  const highest = useMemo(() => maxTile(grid), [grid]);

  return (
    <GameShell
      testID="game-2048"
      title="2048"
      subtitle={ended ? "Game Over" : "Swipe to merge"}
      gradient={GRADIENT}
      right={
        <PressableScale testID="game-2048-undo" onPress={undo} hapticKind="light">
          <View style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder, opacity: history.length ? 1 : 0.4 }]}>
            <Ionicons name="arrow-undo" size={20} color={palette.textPrimary} />
          </View>
        </PressableScale>
      }
    >
      <ScoreStrip
        items={[
          { label: "SCORE", value: score, testID: "2048-score" },
          { label: "BEST", value: data.bestScores[GAME_ID] ?? 0, testID: "2048-best" },
          { label: "TILE", value: highest, testID: "2048-max" },
        ]}
      />

      <View style={styles.boardWrap}>
        <GestureDetector gesture={pan}>
          <View
            testID="2048-board"
            style={[styles.board, { width: boardSize, height: boardSize, backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder, padding: gap }]}
          >
            {/* Empty cells */}
            {Array.from({ length: SIZE }).map((_, r) => (
              <View key={r} style={{ flexDirection: "row", flex: 1 }}>
                {Array.from({ length: SIZE }).map((__, c) => (
                  <View
                    key={c}
                    style={{
                      width: tileSize,
                      height: tileSize,
                      marginRight: c < SIZE - 1 ? gap : 0,
                      marginBottom: r < SIZE - 1 ? gap : 0,
                      backgroundColor: palette.surfaceBase,
                      borderRadius: RADIUS.md,
                    }}
                  />
                ))}
              </View>
            ))}
            {/* Tiles */}
            {grid.map((row, r) => row.map((v, c) => {
              if (v === 0) return null;
              const cols = COLORS[v] ?? ["#B224EF", "#7579FF"];
              return (
                <LinearGradient
                  key={`${r}-${c}-${v}`}
                  colors={cols}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[
                    styles.tile,
                    {
                      left: gap + c * (tileSize + gap),
                      top: gap + r * (tileSize + gap),
                      width: tileSize,
                      height: tileSize,
                    },
                  ]}
                >
                  <Text style={[styles.tileText, { fontSize: v >= 1024 ? 22 : v >= 128 ? 26 : 30, color: v <= 4 ? "#5C4A2F" : "#fff" }]}>
                    {v}
                  </Text>
                </LinearGradient>
              );
            }))}
          </View>
        </GestureDetector>

        <View style={styles.actions}>
          <PressableScale testID="2048-undo-btn" onPress={undo} hapticKind="light" disabled={history.length === 0}>
            <View style={[styles.actionBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder, opacity: history.length ? 1 : 0.5 }]}>
              <Ionicons name="arrow-undo" size={16} color={palette.textPrimary} />
              <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>Undo</Text>
            </View>
          </PressableScale>
          <PressableScale testID="2048-restart-btn" onPress={restart} hapticKind="light">
            <View style={[styles.actionBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
              <Ionicons name="refresh" size={16} color={palette.textPrimary} />
              <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>New</Text>
            </View>
          </PressableScale>
        </View>
      </View>

      <GameOverModal
        visible={modalOpen}
        win={score > (data.bestScores[GAME_ID] ?? 0)}
        title="Game Over"
        score={score}
        best={data.bestScores[GAME_ID] ?? 0}
        coinsEarned={Math.max(5, Math.floor(score / 20))}
        gradient={GRADIENT}
        onReplay={restart}
        onHome={() => setModalOpen(false)}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  boardWrap: { flex: 1, alignItems: "center", marginTop: SPACING.md, gap: SPACING.md },
  board: { borderRadius: RADIUS.lg, borderWidth: 1, position: "relative" },
  tile: {
    position: "absolute",
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
  tileText: {
    fontWeight: "800",
    letterSpacing: -1,
  },
  actions: {
    flexDirection: "row",
    gap: SPACING.md,
    marginTop: SPACING.md,
  },
  actionBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    paddingHorizontal: 20, paddingVertical: 12,
    borderRadius: RADIUS.pill, borderWidth: 1,
  },
});
