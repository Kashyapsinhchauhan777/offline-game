import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { GestureDetector, Gesture } from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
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
import { CellBurst, ComboPopup, FloatingScore } from "@/src/games/block-blast/effects";

const GAME_ID = "block_blast";
const GRADIENT: [string, string] = ["#B224EF", "#7579FF"];
// Vertical lift added while dragging so finger doesn't hide the piece.
const DRAG_LIFT = 90;

interface PieceViewProps {
  piece: Piece;
  cellSize: number;
  spacing?: number;
  filled?: boolean;
}

// Renders a piece at a given cell size — used for both tray thumbnails and the drag overlay.
function PieceView({ piece, cellSize, spacing = 3, filled = true }: PieceViewProps) {
  const maxR = Math.max(...piece.shape.map((s) => s[0])) + 1;
  const maxC = Math.max(...piece.shape.map((s) => s[1])) + 1;
  return (
    <View style={{ width: maxC * cellSize, height: maxR * cellSize }}>
      {piece.shape.map(([r, c]) => (
        <View
          key={`${r}-${c}`}
          style={{
            position: "absolute",
            left: c * cellSize,
            top: r * cellSize,
            width: cellSize - spacing,
            height: cellSize - spacing,
            borderRadius: Math.max(6, cellSize * 0.18),
            overflow: "hidden",
          }}
        >
          {filled ? (
            <LinearGradient
              colors={piece.color}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{ flex: 1 }}
            />
          ) : null}
          {/* highlight sheen */}
          <View
            style={{
              position: "absolute",
              top: 2,
              left: 2,
              right: "40%",
              bottom: "50%",
              backgroundColor: "rgba(255,255,255,0.28)",
              borderTopLeftRadius: 4,
            }}
          />
        </View>
      ))}
    </View>
  );
}

interface TrayPieceProps {
  piece: Piece;
  gridCellSize: number; // real grid cell size — used when dragging
  traySlotWidth: number;
  onDragUpdate: (piece: Piece, absX: number, absY: number) => void;
  onDragEnd: (piece: Piece) => void;
  onDragCancel: () => void;
  index: number;
  disabled?: boolean;
}

function TrayPiece({ piece, gridCellSize, traySlotWidth, onDragUpdate, onDragEnd, onDragCancel, index, disabled }: TrayPieceProps) {
  const dx = useSharedValue(0);
  const dy = useSharedValue(0);
  const scaling = useSharedValue(0); // 0..1 transitioning to full drag scale

  const maxR = Math.max(...piece.shape.map((s) => s[0])) + 1;
  const maxC = Math.max(...piece.shape.map((s) => s[1])) + 1;
  // Tray cell size — fits inside the slot with some margin
  const trayCellSize = Math.min(Math.floor(traySlotWidth / (maxC + 0.5)), 24);
  const scaleFactor = gridCellSize / trayCellSize;

  const gesture = Gesture.Pan()
    .enabled(!disabled)
    .onBegin(() => {
      "worklet";
      scaling.value = withTiming(1, { duration: 100 });
    })
    .onUpdate((e) => {
      "worklet";
      dx.value = e.translationX;
      dy.value = e.translationY - DRAG_LIFT;
      runOnJS(onDragUpdate)(piece, e.absoluteX, e.absoluteY - DRAG_LIFT);
    })
    .onEnd(() => {
      "worklet";
      runOnJS(onDragEnd)(piece);
      dx.value = withSpring(0, { damping: 15 });
      dy.value = withSpring(0, { damping: 15 });
      scaling.value = withTiming(0, { duration: 200 });
    })
    .onFinalize(() => {
      "worklet";
      runOnJS(onDragCancel)();
    });

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: dx.value },
      { translateY: dy.value },
      { scale: 1 + scaling.value * (scaleFactor - 1) },
    ],
    zIndex: scaling.value > 0 ? 100 : 0,
  }));

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.trayPiece, { opacity: disabled ? 0 : 1, width: traySlotWidth, height: traySlotWidth }, style]} testID={`tray-piece-${index}`}>
        <PieceView piece={piece} cellSize={trayCellSize} />
      </Animated.View>
    </GestureDetector>
  );
}

export default function BlockBlastScreen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width } = useWindowDimensions();
  const boardSize = Math.min(width - SPACING.lg * 2, 360);
  const gap = 3;
  const cellSize = Math.floor((boardSize - gap * (GRID_SIZE + 1)) / GRID_SIZE);
  const actualBoardSize = cellSize * GRID_SIZE + gap * (GRID_SIZE + 1);
  const traySlotWidth = Math.min(96, (width - SPACING.lg * 2 - 32) / 3);

  const [board, setBoard] = useState<number[][]>(() => emptyBoard());
  const [tray, setTray] = useState<(Piece | null)[]>(() => [randomPiece(), randomPiece(), randomPiece()]);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [ended, setEnded] = useState(false);
  const [hoverCell, setHoverCell] = useState<[number, number] | null>(null);
  const [draggingPiece, setDraggingPiece] = useState<Piece | null>(null);

  const [bursts, setBursts] = useState<{ id: number; row: number; col: number; color: [string, string]; delay: number }[]>([]);
  const [comboAnim, setComboAnim] = useState<{ id: number; count: number } | null>(null);
  const [floatingScores, setFloatingScores] = useState<{ id: number; x: number; y: number; value: string; color: string }[]>([]);
  const effectIdRef = useRef(0);
  const shake = useSharedValue(0);
  const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));

  const boardOriginRef = useRef<{ x: number; y: number } | null>(null);
  const boardRef = useRef<View>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      boardRef.current?.measureInWindow((x, y) => {
        boardOriginRef.current = { x, y };
      });
    }, 250);
    return () => clearTimeout(t);
  }, []);

  const restart = () => {
    setBoard(emptyBoard());
    setTray([randomPiece(), randomPiece(), randomPiece()]);
    setScore(0);
    setCombo(0);
    setEnded(false);
    setModalOpen(false);
    setBursts([]);
    setComboAnim(null);
    setFloatingScores([]);
    setHoverCell(null);
    setDraggingPiece(null);
  };

  const refillTray = useCallback((next: (Piece | null)[]) => {
    if (next.every((p) => p === null)) return [randomPiece(), randomPiece(), randomPiece()];
    return next;
  }, []);

  const onDragUpdate = (piece: Piece, absX: number, absY: number) => {
    setDraggingPiece(piece);
    const origin = boardOriginRef.current;
    if (!origin) {
      setHoverCell(null);
      return;
    }
    // Position of the piece's TOP-LEFT visual corner relative to board top-left.
    // Since PieceView origin is top-left of its bounding box, and the transform scale
    // is centered on the tray piece (which is centered in its slot), the top-left of
    // the visual piece equals: pointer_position - (piece_visual_width / 2).
    const maxC = Math.max(...piece.shape.map((s) => s[1])) + 1;
    const maxR = Math.max(...piece.shape.map((s) => s[0])) + 1;
    const pieceW = maxC * cellSize;
    const pieceH = maxR * cellSize;
    const topLeftX = absX - origin.x - pieceW / 2;
    const topLeftY = absY - origin.y - pieceH / 2;
    const col = Math.round((topLeftX - gap) / (cellSize + gap - gap));
    const row = Math.round((topLeftY - gap) / (cellSize + gap - gap));
    // Simpler snap: divide by (cellSize + gap) treating gap uniformly.
    const c = Math.round((topLeftX - gap) / cellSize);
    const r = Math.round((topLeftY - gap) / cellSize);
    void col; void row;

    if (r < 0 || c < 0 || r + maxR > GRID_SIZE || c + maxC > GRID_SIZE) {
      setHoverCell(null);
      return;
    }
    if (fits(board, piece, r, c)) setHoverCell([r, c]);
    else setHoverCell(null);
  };

  const onDragCancel = () => {
    setDraggingPiece(null);
  };

  const onRelease = (piece: Piece) => {
    const target = hoverCell;
    setHoverCell(null);
    setDraggingPiece(null);
    if (!target) return;
    const [r, c] = target;
    if (!fits(board, piece, r, c)) return;
    const res = place(board, piece, r, c);

    // Compute cleared cells
    const clearedCells: [number, number][] = [];
    if (res.lines > 0) {
      for (let rr = 0; rr < GRID_SIZE; rr++) {
        for (let cc = 0; cc < GRID_SIZE; cc++) {
          if (board[rr][cc] === 1 && res.board[rr][cc] === 0) clearedCells.push([rr, cc]);
        }
      }
      for (const [dr, dc] of piece.shape) {
        if (res.board[r + dr][c + dc] === 0) clearedCells.push([r + dr, c + dc]);
      }
    }

    setBoard(res.board);
    haptic(res.lines > 0 ? "success" : "light", data.settings.vibrationEnabled);
    const gained = piece.shape.length + res.lines * 20 + (res.lines > 1 ? res.lines * 10 : 0) + combo * 5;
    setScore((s) => s + gained);
    const newCombo = res.lines > 0 ? combo + 1 : 0;
    setCombo(newCombo);

    if (clearedCells.length > 0) {
      const seen = new Set<string>();
      const newBursts = clearedCells.filter(([rr, cc]) => {
        const k = `${rr}-${cc}`;
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).map(([rr, cc]) => ({
        id: ++effectIdRef.current,
        row: rr,
        col: cc,
        color: piece.color,
        delay: (Math.abs(rr - r) + Math.abs(cc - c)) * 15,
      }));
      setBursts((prev) => [...prev, ...newBursts]);
      if (res.lines >= 2 || newCombo >= 2) {
        shake.value = withSequence(
          withTiming(-6, { duration: 60 }),
          withTiming(6, { duration: 60 }),
          withTiming(-4, { duration: 50 }),
          withTiming(0, { duration: 50 }),
        );
      }
    }
    if (newCombo >= 2) setComboAnim({ id: ++effectIdRef.current, count: newCombo });
    if (gained > 0) {
      setFloatingScores((prev) => [...prev, {
        id: ++effectIdRef.current,
        x: gap + c * (cellSize + gap) + cellSize / 2 - 16,
        y: gap + r * (cellSize + gap),
        value: `+${gained}`,
        color: res.lines > 0 ? "#FFD700" : "#4FACFE",
      }]);
    }

    const nextTray = tray.map((p) => (p && p.id === piece.id ? null : p));
    const finalTray = refillTray(nextTray);
    setTray(finalTray);
    setTimeout(() => {
      if (!anyMove(res.board, finalTray.filter((p): p is Piece => !!p))) setEnded(true);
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
    if (!hoverCell || !draggingPiece) return new Set<string>();
    const s = new Set<string>();
    for (const [dr, dc] of draggingPiece.shape) {
      s.add(`${hoverCell[0] + dr}-${hoverCell[1] + dc}`);
    }
    return s;
  }, [hoverCell, draggingPiece]);

  const hoverColor = draggingPiece?.color ?? GRADIENT;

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
        <Animated.View style={shakeStyle}>
          <View
            ref={boardRef}
            onLayout={() => {
              setTimeout(() => {
                boardRef.current?.measureInWindow((x, y) => {
                  boardOriginRef.current = { x, y };
                });
              }, 60);
            }}
            testID="block-board"
            style={[
              styles.board,
              {
                width: actualBoardSize,
                height: actualBoardSize,
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.surfaceGlassBorder,
                padding: gap,
              },
            ]}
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
                        marginRight: c < GRID_SIZE - 1 ? gap : 0,
                        marginBottom: r < GRID_SIZE - 1 ? gap : 0,
                        borderRadius: Math.max(4, cellSize * 0.14),
                        overflow: "hidden",
                        backgroundColor: palette.surfaceBase,
                      }}
                    >
                      {filled ? (
                        <LinearGradient
                          colors={["#B224EF", "#7579FF"]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={{ flex: 1 }}
                        />
                      ) : isHover ? (
                        <LinearGradient
                          colors={hoverColor}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={{ flex: 1, opacity: 0.55 }}
                        />
                      ) : null}
                    </View>
                  );
                })}
              </View>
            ))}
            {/* Line clear bursts */}
            {bursts.map((b) => (
              <CellBurst
                key={b.id}
                x={gap + b.col * (cellSize + gap)}
                y={gap + b.row * (cellSize + gap)}
                size={cellSize}
                color={b.color}
                delay={b.delay}
                onDone={() => setBursts((prev) => prev.filter((x) => x.id !== b.id))}
              />
            ))}
            {floatingScores.map((f) => (
              <FloatingScore
                key={f.id}
                x={f.x}
                y={f.y}
                value={f.value}
                color={f.color}
                onDone={() => setFloatingScores((prev) => prev.filter((x) => x.id !== f.id))}
              />
            ))}
            {comboAnim ? (
              <ComboPopup
                key={comboAnim.id}
                count={comboAnim.count}
                boardWidth={actualBoardSize}
                onDone={() => setComboAnim(null)}
              />
            ) : null}
          </View>
        </Animated.View>

        <View style={styles.tray}>
          {tray.map((p, i) => {
            if (!p) return <View key={i} style={{ width: traySlotWidth, height: traySlotWidth }} />;
            return (
              <View key={p.id} style={{ width: traySlotWidth, height: traySlotWidth, alignItems: "center", justifyContent: "center" }}>
                <TrayPiece
                  piece={p}
                  gridCellSize={cellSize}
                  traySlotWidth={traySlotWidth}
                  onDragUpdate={onDragUpdate}
                  onDragEnd={onRelease}
                  onDragCancel={onDragCancel}
                  index={i}
                />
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
  board: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
  },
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
