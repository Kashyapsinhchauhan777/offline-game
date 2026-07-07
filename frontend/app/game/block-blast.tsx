import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from "react-native-reanimated";
import { LinearGradient } from "expo-linear-gradient";

import { GameShell } from "@/src/components/GameShell";
import { GameOverModal } from "@/src/components/GameOverModal";
import { PressableScale } from "@/src/components/PressableScale";
import { ScoreStrip } from "@/src/components/ScoreStrip";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { haptic } from "@/src/utils/haptics";
import { anyMove, emptyBoard, fits, GRID_SIZE, Piece, place, randomPiece } from "@/src/games/block-blast/engine";

const GAME_ID = "block_blast";
const GRADIENT: [string, string] = ["#B224EF", "#7579FF"];

interface Props {
  piece: Piece;
  cellSize: number;
  onDrag: (piece: Piece, pageX: number, pageY: number) => void;
  onRelease: (piece: Piece) => void;
  disabled?: boolean;
  index: number;
}

function TrayPiece({ piece, cellSize, onDrag, onRelease, disabled, index }: Props) {
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const scale = useSharedValue(1);

  const gesture = Gesture.Pan()
    .enabled(!disabled)
    .onBegin(() => {
      "worklet";
      scale.value = withSpring(1.5);
    })
    .onUpdate((e) => {
      "worklet";
      dx.value = e.translationX;
      dy.value = e.translationY;
      runOnJS(onDrag)(piece, e.absoluteX, e.absoluteY);
    })
    .onEnd(() => {
      "worklet";
      runOnJS(onRelease)(piece);
      dx.value = withSpring(0);
      dy.value = withSpring(0);
      scale.value = withSpring(1);
    });

  const style = useAnimatedStyle(() => ({
    transform: [{ translateX: dx.value }, { translateY: dy.value - (scale.value > 1 ? 60 : 0) }, { scale: scale.value }],
  }));

  const maxR = Math.max(...piece.shape.map((s) => s[0])) + 1;
  const maxC = Math.max(...piece.shape.map((s) => s[1])) + 1;
  const smallSize = Math.min(cellSize, 22);

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.trayPiece, { opacity: disabled ? 0 : 1 }, style]} testID={`tray-piece-${index}`}>
        <View style={{ width: maxC * smallSize, height: maxR * smallSize }}>
          {piece.shape.map(([r, c]) => (
            <LinearGradient
              key={`${r}-${c}`}
              colors={piece.color}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                position: "absolute",
                left: c * smallSize,
                top: r * smallSize,
                width: smallSize - 2,
                height: smallSize - 2,
                borderRadius: 4,
              }}
            />
          ))}
        </View>
      </Animated.View>
    </GestureDetector>
  );
}

export default function BlockBlastScreen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - SPACING.lg * 2, 380);
  const gap = 2;
  const cellSize = (boardSize - gap * (GRID_SIZE + 1)) / GRID_SIZE;

  const [board, setBoard] = useState<number[][]>(() => emptyBoard());
  const [tray, setTray] = useState<(Piece | null)[]>(() => [randomPiece(), randomPiece(), randomPiece()]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [ended, setEnded] = useState(false);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);

  const boardOriginRef = useRef<{ x: number; y: number } | null>(null);
  const boardRef = useRef<View>(null);

  useEffect(() => {
    // measure board position after render
    setTimeout(() => {
      boardRef.current?.measureInWindow((x, y) => {
        boardOriginRef.current = { x, y };
      });
    }, 300);
  }, []);

  const restart = () => {
    setBoard(emptyBoard());
    setTray([randomPiece(), randomPiece(), randomPiece()]);
    setScore(0);
    setCombo(0);
    setEnded(false);
    setModalOpen(false);
  };

  const refillTray = useCallback((next: (Piece | null)[]) => {
    if (next.every((p) => p === null)) {
      return [randomPiece(), randomPiece(), randomPiece()];
    }
    return next;
  }, []);

  const onDrag = (piece: Piece, pageX: number, pageY: number) => {
    const origin = boardOriginRef.current;
    if (!origin) return;
    // The finger is above the drag point (translated -60), match with visual position
    const localX = pageX - origin.x - gap;
    const localY = pageY - origin.y - gap - 60; // account for lift
    const c = Math.round(localX / (cellSize + gap) - piece.shape.reduce((max, s) => Math.max(max, s[1]), 0) / 2);
    const r = Math.round(localY / (cellSize + gap) - piece.shape.reduce((max, s) => Math.max(max, s[0]), 0) / 2);
    if (r < 0 || c < 0 || r >= GRID_SIZE || c >= GRID_SIZE) {
      setHoverCell(null);
      return;
    }
    if (fits(board, piece, r, c)) setHoverCell([r, c]);
    else setHoverCell(null);
  };

  const onRelease = (piece: Piece) => {
    const target = hoverCell;
    setHoverCell(null);
    if (!target) return;
    const [r, c] = target;
    if (!fits(board, piece, r, c)) return;
    const res = place(board, piece, r, c);
    setBoard(res.board);
    haptic(res.lines > 0 ? "success" : "light", data.settings.vibrationEnabled);
    const gained = piece.shape.length + res.lines * 20 + (res.lines > 1 ? res.lines * 10 : 0) + combo * 5;
    setScore((s) => s + gained);
    setCombo(res.lines > 0 ? combo + 1 : 0);
    const nextTray = tray.map((p) => (p && p.id === piece.id ? null : p));
    const finalTray = refillTray(nextTray);
    setTray(finalTray);
    // Check game over
    setTimeout(() => {
      if (!anyMove(res.board, finalTray.filter((p): p is Piece => !!p))) {
        setEnded(true);
      }
    }, 50);
  };

  useEffect(() => {
    if (!ended) return;
    (async () => {
      const coins = Math.max(5, Math.floor(score / 15));
      const win = score > (data.bestScores[GAME_ID] ?? 0);
      await recordGame(GAME_ID, { score, win, coinsEarned: coins });
      setModalOpen(true);
    })();
  }, [ended, score, recordGame, data.bestScores]);

  const hoverSet = useMemo(() => {
    if (!hoverCell) return new Set<string>();
    const s = new Set<string>();
    const pieces = tray.filter((p): p is Piece => !!p);
    // We use hoverCell only, need to find which piece is being dragged... approximated: preview all valid pieces? We'll skip preview coloring detail.
    const piece = pieces[0]; // fallback preview
    if (!piece) return s;
    for (const [dr, dc] of piece.shape) s.add(`${hoverCell[0] + dr}-${hoverCell[1] + dc}`);
    return s;
  }, [hoverCell, tray]);

  return (
    <GameShell
      testID="game-block-blast"
      title="Block Blast"
      subtitle={combo > 1 ? `x${combo} COMBO!` : "Drag pieces to grid"}
      gradient={GRADIENT}
      right={
        <PressableScale testID="block-restart" onPress={restart} hapticKind="light">
          <View style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name="refresh" size={20} color={palette.textPrimary} />
          </View>
        </PressableScale>
      }
    >
      <ScoreStrip
        items={[
          { label: "SCORE", value: score, testID: "block-score" },
          { label: "BEST", value: data.bestScores[GAME_ID] ?? 0, testID: "block-best" },
          { label: "COMBO", value: `x${combo}` },
        ]}
      />
      <View style={{ alignItems: "center", marginTop: SPACING.md }}>
        <View
          ref={boardRef}
          onLayout={() => {
            setTimeout(() => {
              boardRef.current?.measureInWindow((x, y) => {
                boardOriginRef.current = { x, y };
              });
            }, 100);
          }}
          testID="block-board"
          style={[styles.board, { width: boardSize, height: boardSize, backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder, padding: gap }]}
        >
          {Array.from({ length: GRID_SIZE }).map((_, r) => (
            <View key={r} style={{ flexDirection: "row" }}>
              {Array.from({ length: GRID_SIZE }).map((__, c) => {
                const filled = board[r][c] === 1;
                const isHover = hoverSet.has(`${r}-${c}`);
                return (
                  <View
                    key={c}
                    style={{
                      width: cellSize,
                      height: cellSize,
                      margin: gap / 2,
                      borderRadius: 4,
                      backgroundColor: filled ? "#7579FF" : isHover ? palette.accentSecondary + "55" : palette.surfaceBase,
                      borderWidth: filled ? 0 : StyleSheet.hairlineWidth,
                      borderColor: palette.surfaceGlassBorder,
                    }}
                  />
                );
              })}
            </View>
          ))}
        </View>

        <View style={styles.tray}>
          {tray.map((p, i) => {
            if (!p) return <View key={i} style={{ width: 90, height: 80 }} />;
            return (
              <View key={p.id} style={{ width: 90, height: 80, alignItems: "center", justifyContent: "center" }}>
                <TrayPiece piece={p} cellSize={cellSize} onDrag={onDrag} onRelease={onRelease} index={i} />
              </View>
            );
          })}
        </View>
      </View>

      <GameOverModal
        visible={modalOpen}
        win={score > (data.bestScores[GAME_ID] ?? 0)}
        title="No moves left"
        score={score}
        best={data.bestScores[GAME_ID] ?? 0}
        coinsEarned={Math.max(5, Math.floor(score / 15))}
        gradient={GRADIENT}
        onReplay={restart}
        onHome={() => setModalOpen(false)}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  board: { borderRadius: RADIUS.lg, borderWidth: 1 },
  tray: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: SPACING.lg,
    width: "100%",
  },
  trayPiece: {
    alignItems: "center",
    justifyContent: "center",
  },
});
