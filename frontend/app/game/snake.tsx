import React, { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import { runOnJS } from "react-native-reanimated";

import { GameShell } from "@/src/components/GameShell";
import { GameOverModal } from "@/src/components/GameOverModal";
import { PressableScale } from "@/src/components/PressableScale";
import { ScoreStrip } from "@/src/components/ScoreStrip";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { haptic } from "@/src/utils/haptics";

const GRID = 20;
const GAME_ID = "snake";
const GRADIENT: [string, string] = ["#00F2FE", "#4FACFE"];

type Point = { x: number; y: number };
type Dir = "up" | "down" | "left" | "right";

const OPPOSITE: Record<Dir, Dir> = { up: "down", down: "up", left: "right", right: "left" };

function randomFood(snake: Point[]): Point {
  while (true) {
    const p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
    if (!snake.some((s) => s.x === p.x && s.y === p.y)) return p;
  }
}

export default function SnakeScreen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - SPACING.lg * 2, 380);
  const cell = boardSize / GRID;

  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]);
  const [dir, setDir] = useState<Dir>("right");
  const dirRef = useRef<Dir>("right");
  const nextDirRef = useRef<Dir>("right");
  const [food, setFood] = useState<Point>({ x: 15, y: 10 });
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const tickRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const reset = useCallback(() => {
    setSnake([{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }]);
    setDir("right");
    dirRef.current = "right";
    nextDirRef.current = "right";
    setFood({ x: 15, y: 10 });
    setScore(0);
    setGameOver(false);
    setModalOpen(false);
    setRunning(true);
  }, []);

  const setDirection = (d: Dir) => {
    if (d === OPPOSITE[dirRef.current]) return;
    nextDirRef.current = d;
  };

  // game loop
  useEffect(() => {
    if (!running || gameOver) {
      if (tickRef.current) clearInterval(tickRef.current);
      tickRef.current = null;
      return;
    }
    // Speed increases with score
    const speed = Math.max(60, 160 - Math.floor(score / 3) * 8);
    tickRef.current = setInterval(() => {
      dirRef.current = nextDirRef.current;
      setDir(dirRef.current);
      setSnake((prev) => {
        const head = prev[0];
        const nh = { x: head.x, y: head.y };
        if (dirRef.current === "up") nh.y -= 1;
        if (dirRef.current === "down") nh.y += 1;
        if (dirRef.current === "left") nh.x -= 1;
        if (dirRef.current === "right") nh.x += 1;

        // wall collision
        if (nh.x < 0 || nh.y < 0 || nh.x >= GRID || nh.y >= GRID) {
          setGameOver(true);
          return prev;
        }
        // self collision
        if (prev.some((p) => p.x === nh.x && p.y === nh.y)) {
          setGameOver(true);
          return prev;
        }
        const ate = nh.x === food.x && nh.y === food.y;
        const next = [nh, ...prev];
        if (!ate) next.pop();
        else {
          haptic("light", data.settings.vibrationEnabled);
          setScore((s) => s + 1);
          setFood(randomFood(next));
        }
        return next;
      });
    }, speed);
    return () => {
      if (tickRef.current) clearInterval(tickRef.current);
    };
  }, [running, gameOver, score, food, data.settings.vibrationEnabled]);

  // On game over
  useEffect(() => {
    if (!gameOver) return;
    haptic("error", data.settings.vibrationEnabled);
    (async () => {
      const win = score > (data.bestScores[GAME_ID] ?? 0);
      const coins = Math.floor(score * 1.5) + 5;
      await recordGame(GAME_ID, { score, win, coinsEarned: coins });
      setModalOpen(true);
    })();
  }, [gameOver, score, recordGame, data.settings.vibrationEnabled, data.bestScores]);

  // Gestures
  const pan = Gesture.Pan()
    .onEnd((e) => {
      "worklet";
      const absX = Math.abs(e.translationX);
      const absY = Math.abs(e.translationY);
      if (absX < 15 && absY < 15) return;
      if (absX > absY) {
        if (e.translationX > 0) runOnJS(setDirection)("right"); else runOnJS(setDirection)("left");
      } else {
        if (e.translationY > 0) runOnJS(setDirection)("down"); else runOnJS(setDirection)("up");
      }
    });

  const pause = () => setRunning((r) => !r);

  return (
    <GameShell
      testID="game-snake"
      title="Snake"
      subtitle={running ? "Playing" : gameOver ? "Game Over" : "Tap Play"}
      gradient={GRADIENT}
      right={
        <PressableScale testID="snake-pause" onPress={pause} hapticKind="light">
          <View style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name={running ? "pause" : "play"} size={20} color={palette.textPrimary} />
          </View>
        </PressableScale>
      }
    >
      <ScoreStrip
        items={[
          { label: "SCORE", value: score, testID: "snake-score" },
          { label: "BEST", value: data.bestScores[GAME_ID] ?? 0, testID: "snake-best" },
          { label: "SPEED", value: `${Math.min(20, Math.floor(score / 3) + 1)}x` },
        ]}
      />

      <View style={styles.boardWrap}>
        <GestureDetector gesture={pan}>
          <View
            testID="snake-board"
            style={[styles.board, { width: boardSize, height: boardSize, backgroundColor: palette.surfaceBase, borderColor: palette.surfaceGlassBorder }]}
          >
            {/* Grid dots */}
            <View style={StyleSheet.absoluteFill}>
              {Array.from({ length: GRID }).map((_, r) => (
                <View key={r} style={{ flexDirection: "row", height: cell }}>
                  {Array.from({ length: GRID }).map((__, c) => (
                    <View key={c} style={{ width: cell, height: cell, opacity: 0.05, borderWidth: 0.5, borderColor: palette.textTertiary }} />
                  ))}
                </View>
              ))}
            </View>
            {/* Food */}
            <View
              style={{
                position: "absolute",
                left: food.x * cell + cell * 0.15,
                top: food.y * cell + cell * 0.15,
                width: cell * 0.7,
                height: cell * 0.7,
                borderRadius: cell,
                backgroundColor: "#FF2E63",
              }}
            />
            {/* Snake */}
            {snake.map((p, i) => (
              <View
                key={`${p.x}-${p.y}-${i}`}
                style={{
                  position: "absolute",
                  left: p.x * cell + 1,
                  top: p.y * cell + 1,
                  width: cell - 2,
                  height: cell - 2,
                  borderRadius: 4,
                  backgroundColor: i === 0 ? "#08D9D6" : "#00F2FE",
                  opacity: i === 0 ? 1 : 0.9 - i * 0.005,
                }}
              />
            ))}
            {!running && !gameOver ? (
              <View style={styles.overlay}>
                <PressableScale testID="snake-start" onPress={reset}>
                  <View style={[styles.startBtn, { backgroundColor: palette.accentPrimary }]}>
                    <Ionicons name="play" size={28} color="#fff" />
                    <Text style={{ color: "#fff", fontWeight: "800", fontSize: 16 }}>Start</Text>
                  </View>
                </PressableScale>
              </View>
            ) : null}
          </View>
        </GestureDetector>

        {/* D-pad */}
        <View style={styles.dpad}>
          <View style={{ flexDirection: "row", justifyContent: "center" }}>
            <PressableScale testID="snake-up" onPress={() => setDirection("up")} hapticKind="selection">
              <View style={[styles.dpadBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
                <Ionicons name="chevron-up" size={24} color={palette.textPrimary} />
              </View>
            </PressableScale>
          </View>
          <View style={{ flexDirection: "row", gap: 60, justifyContent: "center", marginTop: 6 }}>
            <PressableScale testID="snake-left" onPress={() => setDirection("left")} hapticKind="selection">
              <View style={[styles.dpadBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
                <Ionicons name="chevron-back" size={24} color={palette.textPrimary} />
              </View>
            </PressableScale>
            <PressableScale testID="snake-right" onPress={() => setDirection("right")} hapticKind="selection">
              <View style={[styles.dpadBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
                <Ionicons name="chevron-forward" size={24} color={palette.textPrimary} />
              </View>
            </PressableScale>
          </View>
          <View style={{ flexDirection: "row", justifyContent: "center", marginTop: 6 }}>
            <PressableScale testID="snake-down" onPress={() => setDirection("down")} hapticKind="selection">
              <View style={[styles.dpadBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
                <Ionicons name="chevron-down" size={24} color={palette.textPrimary} />
              </View>
            </PressableScale>
          </View>
        </View>
      </View>

      <GameOverModal
        visible={modalOpen}
        win={score > 0}
        title="Game Over"
        score={score}
        best={data.bestScores[GAME_ID] ?? 0}
        coinsEarned={Math.floor(score * 1.5) + 5}
        gradient={GRADIENT}
        onReplay={reset}
        onHome={() => setModalOpen(false)}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  iconBtn: {
    width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
  boardWrap: { flex: 1, alignItems: "center", marginTop: SPACING.md, justifyContent: "space-between", paddingBottom: SPACING.md },
  board: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.5)",
  },
  startBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: RADIUS.pill,
  },
  dpad: {
    marginTop: SPACING.md,
  },
  dpadBtn: {
    width: 56, height: 56,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center", justifyContent: "center",
  },
});
