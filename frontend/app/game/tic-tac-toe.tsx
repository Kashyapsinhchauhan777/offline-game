import React, { useCallback, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { GameShell } from "@/src/components/GameShell";
import { GameOverModal } from "@/src/components/GameOverModal";
import { PressableScale } from "@/src/components/PressableScale";
import { ScoreStrip } from "@/src/components/ScoreStrip";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { haptic } from "@/src/utils/haptics";
import { Board, chooseAiMove, isFull, winner } from "@/src/games/tic-tac-toe/engine";

type Mode = "easy" | "medium" | "hard" | "2p";
const GAME_ID = "tic_tac_toe";
const GRADIENT: [string, string] = ["#FF0076", "#590FB7"];

const emptyBoard = (): Board => Array(9).fill(null);

export default function TicTacToeScreen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width } = useWindowDimensions();
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [xNext, setXNext] = useState(true);
  const [mode, setMode] = useState<Mode>("medium");
  const [modalOpen, setModalOpen] = useState(false);
  const [lastResult, setLastResult] = useState<{ win: boolean; title: string; score: number; coins: number } | null>(null);
  const [session, setSession] = useState({ x: 0, o: 0, draw: 0 });

  const w = winner(board);
  const aiSymbol: "O" = "O";
  const humanSymbol: "X" = "X";
  const boardSize = Math.min(width - SPACING.lg * 2, 340);
  const cellSize = Math.floor((boardSize - 16) / 3);

  const finish = useCallback(async (winPlayer: "X" | "O" | null) => {
    let title = "Draw!";
    let win = false;
    let score = 0;
    let coins = 5;
    if (winPlayer === "X") {
      title = mode === "2p" ? "Player X wins!" : "You Win!";
      win = mode !== "2p" || true;
      score = 1;
      coins = mode === "hard" ? 40 : mode === "medium" ? 25 : mode === "easy" ? 15 : 10;
    } else if (winPlayer === "O") {
      title = mode === "2p" ? "Player O wins!" : "You Lost";
      win = mode === "2p";
      score = mode === "2p" ? 1 : 0;
      coins = mode === "2p" ? 10 : 2;
    } else {
      title = "It's a draw";
      coins = 5;
    }
    setSession((s) => ({
      x: s.x + (winPlayer === "X" ? 1 : 0),
      o: s.o + (winPlayer === "O" ? 1 : 0),
      draw: s.draw + (winPlayer ? 0 : 1),
    }));
    setLastResult({ win, title, score, coins });
    await recordGame(GAME_ID, { score, win, coinsEarned: coins });
    setModalOpen(true);
  }, [mode, recordGame]);

  // Detect end of game
  useEffect(() => {
    if (modalOpen) return;
    if (w.player) {
      const t = setTimeout(() => finish(w.player as "X" | "O"), 350);
      return () => clearTimeout(t);
    }
    if (isFull(board)) {
      const t = setTimeout(() => finish(null), 250);
      return () => clearTimeout(t);
    }
  }, [board, w.player, modalOpen, finish]);

  // AI turn
  useEffect(() => {
    if (modalOpen) return;
    if (mode === "2p") return;
    const cur: "X" | "O" = xNext ? "X" : "O";
    if (cur !== aiSymbol) return;
    if (w.player || isFull(board)) return;
    const t = setTimeout(() => {
      const idx = chooseAiMove(board, aiSymbol, mode);
      if (idx < 0) return;
      setBoard((prev) => {
        if (prev[idx]) return prev;
        const next = prev.slice();
        next[idx] = aiSymbol;
        return next;
      });
      setXNext(true);
      haptic("light", data.settings.vibrationEnabled);
    }, 400);
    return () => clearTimeout(t);
  }, [xNext, board, mode, w.player, modalOpen, data.settings.vibrationEnabled]);

  const place = (i: number) => {
    if (board[i] || w.player) return;
    const cur: "X" | "O" = xNext ? "X" : "O";
    if (mode !== "2p" && cur !== humanSymbol) return;
    haptic("medium", data.settings.vibrationEnabled);
    setBoard((prev) => {
      const next = prev.slice();
      next[i] = cur;
      return next;
    });
    setXNext((v) => !v);
  };

  const restart = () => {
    setBoard(emptyBoard());
    setXNext(true);
    setModalOpen(false);
  };

  const changeMode = (m: Mode) => {
    setMode(m);
    setBoard(emptyBoard());
    setXNext(true);
    setModalOpen(false);
    setSession({ x: 0, o: 0, draw: 0 });
  };

  const subtitle = useMemo(() => {
    if (mode === "2p") return "2 Player";
    return `AI · ${mode[0].toUpperCase()}${mode.slice(1)}`;
  }, [mode]);

  return (
    <GameShell
      testID="game-tic-tac-toe"
      title="Tic Tac Toe"
      subtitle={subtitle}
      gradient={GRADIENT}
    >
      {/* Mode chips */}
      <View style={styles.chipRow}>
        {(["easy", "medium", "hard", "2p"] as Mode[]).map((m) => {
          const active = mode === m;
          return (
            <PressableScale
              key={m}
              testID={`ttt-mode-${m}`}
              onPress={() => changeMode(m)}
              style={{ flex: 1 }}
              hapticKind="selection"
            >
              <View
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? palette.accentPrimary : palette.surfaceElevated,
                    borderColor: active ? palette.accentPrimary : palette.surfaceGlassBorder,
                  },
                ]}
              >
                <Text style={{ color: active ? "#fff" : palette.textSecondary, fontSize: 12, fontWeight: "700", textTransform: "uppercase" }}>
                  {m === "2p" ? "2P" : m}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>

      {/* Score */}
      <View style={{ marginTop: SPACING.md }}>
        <ScoreStrip
          items={[
            { label: "X", value: session.x, testID: "score-x" },
            { label: "DRAWS", value: session.draw, testID: "score-draws" },
            { label: "O", value: session.o, testID: "score-o" },
          ]}
        />
      </View>

      {/* Turn */}
      <View style={styles.turnRow}>
        <Text style={[styles.turnLabel, { color: palette.textTertiary }]}>TURN</Text>
        <LinearGradient
          colors={xNext ? ["#FF0076", "#B224EF"] : ["#08D9D6", "#4FACFE"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.turnBadge}
        >
          <Text style={styles.turnBadgeText}>{xNext ? "X" : "O"}</Text>
        </LinearGradient>
      </View>

      {/* Board */}
      <View style={styles.boardWrap}>
        <View style={[styles.board, { width: boardSize, height: boardSize, backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
          {[0, 1, 2].map((rowIdx) => (
            <View key={rowIdx} style={{ flexDirection: "row" }}>
              {[0, 1, 2].map((colIdx) => {
                const i = rowIdx * 3 + colIdx;
                const c = board[i];
                const highlighted = w.line?.includes(i);
                return (
                  <PressableScale
                    key={i}
                    testID={`ttt-cell-${i}`}
                    onPress={() => place(i)}
                    hapticKind="none"
                    style={{ width: cellSize, height: cellSize }}
                    scaleTo={0.92}
                  >
                    <View
                      style={[
                        styles.cell,
                        {
                          width: cellSize - 6,
                          height: cellSize - 6,
                          margin: 3,
                          backgroundColor: highlighted ? palette.accentPrimary + "22" : palette.background,
                          borderColor: highlighted ? palette.accentPrimary : palette.surfaceGlassBorder,
                        },
                      ]}
                    >
                      {c === "X" ? (
                        <Ionicons name="close" size={cellSize * 0.6} color="#FF0076" />
                      ) : c === "O" ? (
                        <Ionicons name="ellipse-outline" size={cellSize * 0.5} color="#08D9D6" />
                      ) : null}
                    </View>
                  </PressableScale>
                );
              })}
            </View>
          ))}
        </View>

        {/* Restart button */}
        <PressableScale testID="ttt-restart" onPress={restart} hapticKind="light" style={{ marginTop: SPACING.xl }}>
          <View style={[styles.restart, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name="refresh" size={16} color={palette.textPrimary} />
            <Text style={{ color: palette.textPrimary, fontWeight: "700" }}>New round</Text>
          </View>
        </PressableScale>
      </View>

      <GameOverModal
        visible={modalOpen}
        win={lastResult?.win ?? false}
        title={lastResult?.title}
        score={lastResult?.score ?? 0}
        best={data.bestScores[GAME_ID] ?? 0}
        coinsEarned={lastResult?.coins ?? 0}
        gradient={GRADIENT}
        onReplay={restart}
        onHome={() => setModalOpen(false)}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  chipRow: {
    flexDirection: "row",
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  chip: {
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    alignItems: "center",
  },
  turnRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  turnLabel: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 1.6,
  },
  turnBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  turnBadgeText: {
    color: "#fff",
    fontSize: 18,
    fontWeight: "800",
  },
  boardWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  board: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    padding: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  cell: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  restart: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
});
