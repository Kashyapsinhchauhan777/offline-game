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

const GAME_ID = "memory_match";
const GRADIENT: [string, string] = ["#FAD961", "#F76B1C"];

type Difficulty = "easy" | "medium" | "hard";
const CONFIG: Record<Difficulty, { cols: number; rows: number }> = {
  easy: { cols: 3, rows: 4 },
  medium: { cols: 4, rows: 4 },
  hard: { cols: 4, rows: 6 },
};

const ICONS = [
  "diamond-outline", "heart", "star", "flash", "moon", "sunny",
  "rocket", "flower", "leaf", "flame", "planet", "cube",
] as const;

interface Card {
  id: number;
  icon: string;
  flipped: boolean;
  matched: boolean;
}

function makeDeck(diff: Difficulty): Card[] {
  const { cols, rows } = CONFIG[diff];
  const pairCount = (cols * rows) / 2;
  const chosen = ICONS.slice(0, pairCount);
  const deck: Card[] = [];
  chosen.forEach((icon, i) => {
    deck.push({ id: i * 2, icon, flipped: false, matched: false });
    deck.push({ id: i * 2 + 1, icon, flipped: false, matched: false });
  });
  // Fisher-Yates
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export default function MemoryMatchScreen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width } = useWindowDimensions();
  const [diff, setDiff] = useState<Difficulty>("medium");
  const [deck, setDeck] = useState<Card[]>(() => makeDeck("medium"));
  const [selected, setSelected] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [matches, setMatches] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const startedAt = useMemo(() => Date.now(), [deck]);

  const { cols, rows } = CONFIG[diff];
  const availableWidth = width - SPACING.lg * 2 - (cols - 1) * 8;
  const cardSize = Math.min(90, availableWidth / cols);

  const restart = useCallback((d: Difficulty = diff) => {
    setDiff(d);
    setDeck(makeDeck(d));
    setSelected([]);
    setMoves(0);
    setMatches(0);
    setModalOpen(false);
  }, [diff]);

  const flip = (idx: number) => {
    if (busy) return;
    const card = deck[idx];
    if (card.flipped || card.matched) return;
    if (selected.includes(idx)) return;
    haptic("selection", data.settings.vibrationEnabled);
    const next = deck.slice();
    next[idx] = { ...card, flipped: true };
    setDeck(next);
    const sel = [...selected, idx];
    setSelected(sel);
    if (sel.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = sel;
      if (next[a].icon === next[b].icon) {
        // match
        setTimeout(() => {
          setDeck((cur) => {
            const c = cur.slice();
            c[a] = { ...c[a], matched: true };
            c[b] = { ...c[b], matched: true };
            return c;
          });
          setMatches((n) => n + 1);
          setSelected([]);
          haptic("success", data.settings.vibrationEnabled);
        }, 300);
      } else {
        setBusy(true);
        setTimeout(() => {
          setDeck((cur) => {
            const c = cur.slice();
            c[a] = { ...c[a], flipped: false };
            c[b] = { ...c[b], flipped: false };
            return c;
          });
          setSelected([]);
          setBusy(false);
        }, 750);
      }
    }
  };

  useEffect(() => {
    const total = (cols * rows) / 2;
    if (matches === total && matches > 0) {
      const elapsed = Math.max(1, Math.round((Date.now() - startedAt) / 1000));
      const perfectMoves = total;
      const efficiencyBonus = Math.max(0, 200 - (moves - perfectMoves) * 10);
      const score = 500 + efficiencyBonus + Math.max(0, 200 - elapsed);
      const coins = 30 + (diff === "hard" ? 40 : diff === "medium" ? 20 : 10);
      (async () => {
        await recordGame(GAME_ID, { score, win: true, coinsEarned: coins });
        setTimeout(() => setModalOpen(true), 400);
      })();
    }
  }, [matches, cols, rows, moves, startedAt, diff, recordGame]);

  const totalPairs = (cols * rows) / 2;

  return (
    <GameShell
      testID="game-memory-match"
      title="Memory Match"
      subtitle={`${matches}/${totalPairs} pairs · ${moves} moves`}
      gradient={GRADIENT}
      right={
        <PressableScale testID="memory-restart" onPress={() => restart()} hapticKind="light">
          <View style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name="refresh" size={20} color={palette.textPrimary} />
          </View>
        </PressableScale>
      }
    >
      <View style={styles.chipRow}>
        {(["easy", "medium", "hard"] as Difficulty[]).map((m) => {
          const active = diff === m;
          return (
            <PressableScale
              key={m}
              testID={`memory-diff-${m}`}
              onPress={() => restart(m)}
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
                <Text style={{ color: active ? "#fff" : palette.textSecondary, fontWeight: "700", textTransform: "uppercase", fontSize: 12 }}>
                  {m}
                </Text>
              </View>
            </PressableScale>
          );
        })}
      </View>

      <View style={{ marginTop: SPACING.md }}>
        <ScoreStrip
          items={[
            { label: "MOVES", value: moves },
            { label: "MATCHES", value: `${matches}/${totalPairs}` },
            { label: "BEST", value: data.bestScores[GAME_ID] ?? 0, testID: "memory-best" },
          ]}
        />
      </View>

      <View style={styles.grid}>
        {deck.map((card, i) => {
          const row = Math.floor(i / cols);
          return (
            <PressableScale
              key={card.id}
              testID={`memory-card-${i}`}
              onPress={() => flip(i)}
              hapticKind="none"
              scaleTo={0.9}
              style={{ width: cardSize, height: cardSize, marginRight: (i + 1) % cols === 0 ? 0 : 8, marginBottom: 8 }}
            >
              {card.flipped || card.matched ? (
                <LinearGradient
                  colors={card.matched ? ["#00E676", "#00C853"] : GRADIENT}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={[styles.card, { width: cardSize, height: cardSize }]}
                >
                  <Ionicons name={card.icon as any} size={cardSize * 0.45} color="#fff" />
                </LinearGradient>
              ) : (
                <View style={[styles.card, { width: cardSize, height: cardSize, backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder, borderWidth: 1 }]}>
                  <Ionicons name="help" size={cardSize * 0.35} color={palette.textTertiary} />
                </View>
              )}
            </PressableScale>
          );
        })}
      </View>

      <GameOverModal
        visible={modalOpen}
        win={true}
        title="Well Done!"
        score={matches === totalPairs ? 500 : 0}
        best={data.bestScores[GAME_ID] ?? 0}
        coinsEarned={30 + (diff === "hard" ? 40 : diff === "medium" ? 20 : 10)}
        gradient={GRADIENT}
        onReplay={() => restart()}
        onHome={() => setModalOpen(false)}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  chipRow: { flexDirection: "row", gap: SPACING.sm, marginTop: SPACING.md },
  chip: { paddingVertical: 10, borderRadius: RADIUS.pill, borderWidth: 1, alignItems: "center" },
  grid: {
    marginTop: SPACING.md,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
  },
  card: {
    borderRadius: RADIUS.md,
    alignItems: "center",
    justifyContent: "center",
  },
});
