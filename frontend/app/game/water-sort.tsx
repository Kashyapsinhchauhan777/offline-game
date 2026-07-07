import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { Bottle, CAPACITY, findHint, generateLevel, isSolved, pour } from "@/src/games/water-sort/engine";
import { AnimatedBottle } from "@/src/games/water-sort/AnimatedBottle";
import { LiquidStream } from "@/src/games/water-sort/LiquidStream";

const GAME_ID = "water_sort";
const GRADIENT: [string, string] = ["#43E97B", "#38F9D7"];

function colorCountForLevel(level: number): number {
  return Math.min(9, 4 + Math.floor((level - 1) / 2));
}

function isBottleComplete(b: Bottle): boolean {
  return b.length === CAPACITY && b.every((v) => v === b[0]);
}

interface StreamState {
  id: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: number;
  amount: number;
}

let streamCounter = 0;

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
  const [pourAnim, setPourAnim] = useState<{ from: number; to: number } | null>(null);
  const [streams, setStreams] = useState<StreamState[]>([]);
  const [flashCompleted, setFlashCompleted] = useState<Set<number>>(new Set());
  const [receivingIdx, setReceivingIdx] = useState<number | null>(null);

  const numBottles = bottles.length;
  const bottleWidth = Math.max(44, Math.min(60, (width - SPACING.lg * 2) / Math.min(6, numBottles) - 10));
  const bottleHeight = bottleWidth * 3.2;
  const rowSize = numBottles <= 6 ? numBottles : Math.ceil(numBottles / 2);

  const bottlePositions = useRef<Map<number, { x: number; y: number }>>(new Map());
  const rowsRef = useRef<View>(null);

  const measureBottle = (idx: number) => (e: any) => {
    // e.nativeEvent.layout gives x,y relative to parent row. We'll use pageX,pageY via measureInWindow after mount.
    const layout = e.nativeEvent.layout;
    // Store relative x within the row wrapper — we recompute absolute in effect below.
    bottlePositions.current.set(idx, { x: layout.x + layout.width / 2, y: layout.y + layout.height / 3 });
  };

  const newLevel = useCallback((lv: number) => {
    setLevel(lv);
    setBottles(generateLevel(colorCountForLevel(lv)));
    setSelected(null);
    setHistory([]);
    setMoves(0);
    setHintPair(null);
    setModalOpen(false);
    setPourAnim(null);
    setStreams([]);
    setFlashCompleted(new Set());
    setReceivingIdx(null);
    bottlePositions.current.clear();
  }, []);

  const performPour = useCallback((fromIdx: number, toIdx: number) => {
    if (pourAnim) return; // don't interrupt
    const next = pour(bottles, fromIdx, toIdx);
    if (!next) {
      haptic("warning", data.settings.vibrationEnabled);
      return;
    }
    // Compute stream visuals
    const fromPos = bottlePositions.current.get(fromIdx);
    const toPos = bottlePositions.current.get(toIdx);
    const color = bottles[fromIdx][bottles[fromIdx].length - 1];
    const amount = bottles[fromIdx].length + next[toIdx].length - (bottles[toIdx].length + next[fromIdx].length);
    if (fromPos && toPos) {
      streamCounter += 1;
      const stream: StreamState = {
        id: streamCounter,
        fromX: fromPos.x,
        fromY: fromPos.y - bottleHeight * 0.35,
        toX: toPos.x,
        toY: toPos.y - bottleHeight * 0.1,
        color,
        amount: Math.max(1, amount),
      };
      setStreams((s) => [...s, stream]);
    }
    setPourAnim({ from: fromIdx, to: toIdx });
    setReceivingIdx(toIdx);
    setHistory((h) => [...h.slice(-15), bottles]);
    setMoves((m) => m + 1);
    haptic("light", data.settings.vibrationEnabled);
    // Commit bottles state after brief pour delay so the source visibly tilts first
    setTimeout(() => {
      setBottles(next);
      // Flash bottles that just completed
      const newlyComplete = new Set<number>();
      next.forEach((b, i) => {
        if (isBottleComplete(b) && !isBottleComplete(bottles[i])) newlyComplete.add(i);
      });
      if (newlyComplete.size) {
        setFlashCompleted(newlyComplete);
        haptic("success", data.settings.vibrationEnabled);
        setTimeout(() => setFlashCompleted(new Set()), 900);
      }
    }, 260);
    // clear pour anim + receiving flash
    setTimeout(() => {
      setPourAnim(null);
      setReceivingIdx(null);
    }, 700);
  }, [bottles, pourAnim, data.settings.vibrationEnabled, bottleHeight]);

  const tap = (idx: number) => {
    if (pourAnim) return;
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
    const from = selected;
    setSelected(null);
    performPour(from, idx);
  };

  useEffect(() => {
    if (isSolved(bottles) && bottles.some((b) => b.length > 0)) {
      const score = Math.max(20, 200 - moves * 3);
      const coins = 20 + level * 5;
      (async () => {
        await recordGame(GAME_ID, { score, win: true, coinsEarned: coins });
        setTimeout(() => setModalOpen(true), 700);
      })();
    }
  }, [bottles, moves, level, recordGame]);

  const undo = () => {
    if (history.length === 0 || pourAnim) return;
    const last = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBottles(last);
    setSelected(null);
    setHintPair(null);
    haptic("selection", data.settings.vibrationEnabled);
  };

  const hint = () => {
    if (data.coins < 5 || pourAnim) {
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

  const rows = useMemo(() => {
    const arr: Bottle[][] = [];
    for (let i = 0; i < bottles.length; i += rowSize) arr.push(bottles.slice(i, i + rowSize));
    return arr;
  }, [bottles, rowSize]);

  const targetOffsetX = (fromIdx: number, toIdx: number): number => {
    const fromPos = bottlePositions.current.get(fromIdx);
    const toPos = bottlePositions.current.get(toIdx);
    if (!fromPos || !toPos) return 0;
    return toPos.x - fromPos.x;
  };

  // Direction of tilt: +1 = pour to the right, -1 = pour to the left.
  // We prefer the actual pixel positions (stored via onLayout) when both are known,
  // and fall back to index comparison so it always resolves to a valid direction.
  const tiltDirection = (fromIdx: number, toIdx: number): 1 | -1 => {
    const fromPos = bottlePositions.current.get(fromIdx);
    const toPos = bottlePositions.current.get(toIdx);
    if (fromPos && toPos && Math.abs(toPos.x - fromPos.x) > 4) {
      return toPos.x > fromPos.x ? 1 : -1;
    }
    return toIdx > fromIdx ? 1 : -1;
  };

  const completedCount = bottles.filter(isBottleComplete).length;
  const nonEmpty = bottles.filter((b) => b.length > 0).length;

  return (
    <GameShell
      testID="game-water-sort"
      title={`Water Sort · Lv ${level}`}
      subtitle={`${moves} moves · ${completedCount}/${nonEmpty} sorted`}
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

      <View
        ref={rowsRef}
        style={{ flex: 1, justifyContent: "center", alignItems: "center", gap: SPACING.md }}
      >
        {rows.map((row, rIdx) => {
          const startIdx = rIdx * rowSize;
          return (
            <View key={rIdx} style={{ flexDirection: "row", gap: 10 }}>
              {row.map((b, i) => {
                const idx = startIdx + i;
                const isSel = selected === idx;
                const isHint = hintPair && (hintPair[0] === idx || hintPair[1] === idx);
                const complete = isBottleComplete(b);
                const flash = flashCompleted.has(idx);
                const pouringFrom = pourAnim?.from === idx;
                const pouringInto = receivingIdx === idx;
                return (
                  <View
                    key={idx}
                    onLayout={measureBottle(idx)}
                    testID={`bottle-${idx}`}
                  >
                    <AnimatedBottle
                      bottle={b}
                      index={idx}
                      width={bottleWidth}
                      height={bottleHeight}
                      selected={isSel}
                      hinted={!!isHint}
                      completed={complete}
                      onPress={() => tap(idx)}
                      pouring={pouringFrom && pourAnim ? { toIndex: pourAnim.to, direction: tiltDirection(pourAnim.from, pourAnim.to) } : null}
                      pouringInto={pouringInto}
                      isCompletedFlash={flash}
                      targetOffsetX={pouringFrom && pourAnim ? targetOffsetX(pourAnim.from, pourAnim.to) : 0}
                      borderColor={palette.textTertiary}
                      bgColor={palette.surfaceBase}
                      outlineDefault={palette.textTertiary}
                    />
                  </View>
                );
              })}
            </View>
          );
        })}

        {/* Liquid streams overlay — positioned absolutely over the rows container */}
        {streams.map((s) => (
          <View key={s.id} style={StyleSheet.absoluteFill} pointerEvents="none">
            <LiquidStream
              fromX={s.fromX}
              fromY={s.fromY}
              toX={s.toX}
              toY={s.toY}
              color={s.color}
              amount={s.amount}
              onDone={() => setStreams((all) => all.filter((x) => x.id !== s.id))}
            />
          </View>
        ))}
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
