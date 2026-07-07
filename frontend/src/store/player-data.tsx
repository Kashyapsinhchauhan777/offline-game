// Player data provider — single source of truth for coins, streak, best scores,
// stats, unlocked achievements, and settings. Persisted as one JSON blob in storage.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { ACHIEVEMENTS, AchievementDef, AchievementMetric } from "@/src/constants/achievements";
import { storage } from "@/src/utils/storage";

const KEY = "arcadia:playerData:v1";

export interface PlayerSettings {
  soundEnabled: boolean;
  musicEnabled: boolean;
  vibrationEnabled: boolean;
  language: string;
}

export interface PlayerData {
  coins: number;
  totalGamesPlayed: number;
  totalWins: number;
  totalScore: number;
  bestScores: Record<string, number>;
  gameCounts: Record<string, number>;
  gameWins: Record<string, number>;
  unlockedAchievements: string[];
  streak: number;
  lastPlayedDate: string | null; // YYYY-MM-DD
  settings: PlayerSettings;
}

const DEFAULT: PlayerData = {
  coins: 100,
  totalGamesPlayed: 0,
  totalWins: 0,
  totalScore: 0,
  bestScores: {},
  gameCounts: {},
  gameWins: {},
  unlockedAchievements: [],
  streak: 0,
  lastPlayedDate: null,
  settings: {
    soundEnabled: true,
    musicEnabled: true,
    vibrationEnabled: true,
    language: "English",
  },
};

function todayISO(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  const da = new Date(ay, am - 1, ad).getTime();
  const db = new Date(by, bm - 1, bd).getTime();
  return Math.round((db - da) / 86_400_000);
}

function metricValue(data: PlayerData, metric: AchievementMetric): number {
  switch (metric) {
    case "games_played": return data.totalGamesPlayed;
    case "total_wins": return data.totalWins;
    case "total_score": return data.totalScore;
    case "streak_days": return data.streak;
    case "tic_tac_toe_wins": return data.gameWins["tic_tac_toe"] ?? 0;
    case "snake_best": return data.bestScores["snake"] ?? 0;
    case "memory_wins": return data.gameWins["memory_match"] ?? 0;
    case "2048_best": return data.bestScores["2048"] ?? 0;
    case "water_sort_wins": return data.gameWins["water_sort"] ?? 0;
    case "block_blast_best": return data.bestScores["block_blast"] ?? 0;
    case "flappy_best": return data.bestScores["flappy"] ?? 0;
  }
}

function checkAchievements(data: PlayerData): { data: PlayerData; unlocked: AchievementDef[] } {
  const newly: AchievementDef[] = [];
  let coinsBonus = 0;
  const unlockedSet = new Set(data.unlockedAchievements);
  for (const a of ACHIEVEMENTS) {
    if (unlockedSet.has(a.id)) continue;
    if (metricValue(data, a.metric) >= a.target) {
      unlockedSet.add(a.id);
      coinsBonus += a.reward;
      newly.push(a);
    }
  }
  if (newly.length === 0) return { data, unlocked: [] };
  return {
    data: {
      ...data,
      coins: data.coins + coinsBonus,
      unlockedAchievements: Array.from(unlockedSet),
    },
    unlocked: newly,
  };
}

export interface RecordGameOptions {
  score?: number;
  win?: boolean;
  coinsEarned?: number;
}

interface Ctx {
  data: PlayerData;
  ready: boolean;
  recordGame: (gameId: string, opts: RecordGameOptions) => Promise<AchievementDef[]>;
  updateSettings: (partial: Partial<PlayerSettings>) => void;
  addCoins: (n: number) => void;
  resetAll: () => void;
  touchStreak: () => void;
  metricValue: (metric: AchievementMetric) => number;
}

const PlayerCtx = createContext<Ctx | null>(null);

export function PlayerDataProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<PlayerData>(DEFAULT);
  const [ready, setReady] = useState(false);

  // Persistence helpers
  const persist = useCallback((next: PlayerData) => {
    storage.setItem(KEY, JSON.stringify(next));
  }, []);

  const update = useCallback((updater: (prev: PlayerData) => PlayerData) => {
    setData((prev) => {
      const next = updater(prev);
      persist(next);
      return next;
    });
  }, [persist]);

  // Load
  useEffect(() => {
    (async () => {
      const raw = await storage.getItem(KEY, "");
      if (typeof raw === "string" && raw.length) {
        try {
          const parsed = JSON.parse(raw) as PlayerData;
          setData({ ...DEFAULT, ...parsed, settings: { ...DEFAULT.settings, ...(parsed.settings || {}) } });
        } catch { /* ignore */ }
      }
      setReady(true);
    })();
  }, []);

  const touchStreak = useCallback(() => {
    update((prev) => {
      const today = todayISO();
      if (prev.lastPlayedDate === today) return prev;
      let newStreak = 1;
      if (prev.lastPlayedDate) {
        const gap = daysBetween(prev.lastPlayedDate, today);
        if (gap === 1) newStreak = prev.streak + 1;
        else if (gap === 0) newStreak = prev.streak;
        else newStreak = 1;
      }
      const next = { ...prev, streak: newStreak, lastPlayedDate: today };
      return checkAchievements(next).data;
    });
  }, [update]);

  const recordGame = useCallback(async (gameId: string, opts: RecordGameOptions): Promise<AchievementDef[]> => {
    return await new Promise<AchievementDef[]>((resolve) => {
      update((prev) => {
        const score = opts.score ?? 0;
        const win = !!opts.win;
        const coinsEarned = opts.coinsEarned ?? 0;
        const today = todayISO();

        // Streak logic
        let newStreak = prev.streak;
        let lastPlayed = prev.lastPlayedDate;
        if (lastPlayed !== today) {
          if (lastPlayed) {
            const gap = daysBetween(lastPlayed, today);
            newStreak = gap === 1 ? prev.streak + 1 : 1;
          } else {
            newStreak = 1;
          }
          lastPlayed = today;
        }

        const next: PlayerData = {
          ...prev,
          totalGamesPlayed: prev.totalGamesPlayed + 1,
          totalWins: prev.totalWins + (win ? 1 : 0),
          totalScore: prev.totalScore + score,
          coins: prev.coins + coinsEarned,
          streak: newStreak,
          lastPlayedDate: lastPlayed,
          bestScores: {
            ...prev.bestScores,
            [gameId]: Math.max(prev.bestScores[gameId] ?? 0, score),
          },
          gameCounts: {
            ...prev.gameCounts,
            [gameId]: (prev.gameCounts[gameId] ?? 0) + 1,
          },
          gameWins: {
            ...prev.gameWins,
            [gameId]: (prev.gameWins[gameId] ?? 0) + (win ? 1 : 0),
          },
        };
        const checked = checkAchievements(next);
        resolve(checked.unlocked);
        return checked.data;
      });
    });
  }, [update]);

  const updateSettings = useCallback((partial: Partial<PlayerSettings>) => {
    update((prev) => ({ ...prev, settings: { ...prev.settings, ...partial } }));
  }, [update]);

  const addCoins = useCallback((n: number) => {
    update((prev) => ({ ...prev, coins: Math.max(0, prev.coins + n) }));
  }, [update]);

  const resetAll = useCallback(() => {
    setData(DEFAULT);
    persist(DEFAULT);
  }, [persist]);

  const value = useMemo<Ctx>(() => ({
    data,
    ready,
    recordGame,
    updateSettings,
    addCoins,
    resetAll,
    touchStreak,
    metricValue: (m) => metricValue(data, m),
  }), [data, ready, recordGame, updateSettings, addCoins, resetAll, touchStreak]);

  if (!ready) return null;
  return <PlayerCtx.Provider value={value}>{children}</PlayerCtx.Provider>;
}

export function usePlayerData(): Ctx {
  const ctx = useContext(PlayerCtx);
  if (!ctx) throw new Error("usePlayerData must be used inside PlayerDataProvider");
  return ctx;
}
