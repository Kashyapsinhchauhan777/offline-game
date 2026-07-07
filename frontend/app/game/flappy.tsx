import React, { useCallback, useEffect, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";

import { GameShell } from "@/src/components/GameShell";
import { GameOverModal } from "@/src/components/GameOverModal";
import { PressableScale } from "@/src/components/PressableScale";
import { useTheme } from "@/src/theme/ThemeContext";
import { RADIUS, SPACING } from "@/src/theme/colors";
import { usePlayerData } from "@/src/store/player-data";
import { haptic } from "@/src/utils/haptics";

const GAME_ID = "flappy";
const GRADIENT: [string, string] = ["#F6D365", "#FDA085"];

const BIRD_SIZE = 34;
const GRAVITY = 0.55;
const FLAP_V = -8.5;
const PIPE_WIDTH = 62;
const GAP = 170;
const PIPE_SPEED = 2.6;
const PIPE_SPACING = 220;

interface Pipe {
  x: number;
  gapY: number; // center of gap
  scored: boolean;
  id: number;
}

let pipeId = 0;

export default function FlappyScreen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width, height } = useWindowDimensions();
  const gameH = Math.min(height - 260, 640);
  const gameW = width - SPACING.lg * 2;

  const [birdY, setBirdY] = useState(gameH / 2);
  const [velocity, setVelocity] = useState(0);
  const [pipes, setPipes] = useState<Pipe[]>([]);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);

  const rafRef = useRef<number | null>(null);
  const stateRef = useRef({ birdY: gameH / 2, velocity: 0, pipes: [] as Pipe[], score: 0, gameOver: false, paused: false });

  const restart = useCallback(() => {
    const initY = gameH / 2;
    setBirdY(initY);
    setVelocity(0);
    setPipes([]);
    setScore(0);
    setGameOver(false);
    setModalOpen(false);
    setPaused(false);
    setRunning(true);
    stateRef.current = { birdY: initY, velocity: 0, pipes: [], score: 0, gameOver: false, paused: false };
  }, [gameH]);

  const flap = () => {
    if (!running) return restart();
    if (gameOver) return restart();
    if (paused) return;
    stateRef.current.velocity = FLAP_V;
    setVelocity(FLAP_V);
    haptic("light", data.settings.vibrationEnabled);
  };

  const togglePause = () => {
    if (!running || gameOver) return;
    setPaused((p) => {
      stateRef.current.paused = !p;
      return !p;
    });
  };

  useEffect(() => {
    if (!running || gameOver) return;

    let last = Date.now();
    let pipeAccumulator = 0;

    const loop = () => {
      const now = Date.now();
      const dt = Math.min(48, now - last) / 16.6; // frames
      last = now;
      const s = stateRef.current;
      if (s.paused) {
        rafRef.current = requestAnimationFrame(loop);
        return;
      }
      // physics
      s.velocity += GRAVITY * dt;
      s.birdY += s.velocity * dt;

      // pipes
      pipeAccumulator += dt * PIPE_SPEED;
      if (pipeAccumulator >= PIPE_SPACING || s.pipes.length === 0) {
        pipeAccumulator = 0;
        pipeId += 1;
        const minGapY = 80;
        const maxGapY = gameH - 80 - GAP;
        const gapY = Math.random() * (maxGapY - minGapY) + minGapY;
        s.pipes = [...s.pipes, { x: gameW + 20, gapY, scored: false, id: pipeId }];
      }
      s.pipes = s.pipes
        .map((p) => ({ ...p, x: p.x - PIPE_SPEED * dt }))
        .filter((p) => p.x > -PIPE_WIDTH - 10);

      // scoring
      const birdX = gameW / 2 - BIRD_SIZE / 2;
      let scoreDelta = 0;
      s.pipes = s.pipes.map((p) => {
        if (!p.scored && p.x + PIPE_WIDTH < birdX) {
          scoreDelta += 1;
          return { ...p, scored: true };
        }
        return p;
      });
      if (scoreDelta) {
        s.score += scoreDelta;
        haptic("light", data.settings.vibrationEnabled);
      }

      // collisions
      const birdTop = s.birdY - BIRD_SIZE / 2;
      const birdBot = s.birdY + BIRD_SIZE / 2;
      const birdLeft = birdX;
      const birdRight = birdX + BIRD_SIZE;
      let dead = false;
      if (birdTop <= 0 || birdBot >= gameH) dead = true;
      for (const p of s.pipes) {
        if (birdRight < p.x || birdLeft > p.x + PIPE_WIDTH) continue;
        if (birdTop < p.gapY - GAP / 2 || birdBot > p.gapY + GAP / 2) {
          dead = true;
          break;
        }
      }

      // commit to react state
      setBirdY(s.birdY);
      setVelocity(s.velocity);
      setPipes(s.pipes);
      setScore(s.score);

      if (dead) {
        s.gameOver = true;
        setGameOver(true);
        haptic("error", data.settings.vibrationEnabled);
        return;
      }
      rafRef.current = requestAnimationFrame(loop);
    };
    rafRef.current = requestAnimationFrame(loop);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [running, gameOver, gameH, gameW, data.settings.vibrationEnabled]);

  useEffect(() => {
    if (!gameOver) return;
    (async () => {
      const win = score > (data.bestScores[GAME_ID] ?? 0);
      const coins = 5 + score * 3;
      await recordGame(GAME_ID, { score, win, coinsEarned: coins });
      setModalOpen(true);
    })();
  }, [gameOver, score, recordGame, data.bestScores]);

  const rotation = Math.max(-25, Math.min(90, velocity * 4));

  return (
    <GameShell
      testID="game-flappy"
      title="Flappy Wings"
      subtitle={running && !gameOver ? (paused ? "Paused" : `Score: ${score}`) : "Tap to fly"}
      gradient={GRADIENT}
      right={
        <PressableScale testID="flappy-pause" onPress={togglePause} hapticKind="light">
          <View style={[styles.iconBtn, { backgroundColor: palette.surfaceElevated, borderColor: palette.surfaceGlassBorder }]}>
            <Ionicons name={paused ? "play" : "pause"} size={20} color={palette.textPrimary} />
          </View>
        </PressableScale>
      }
    >
      <View style={{ alignItems: "center", flex: 1, justifyContent: "center" }}>
        <Pressable testID="flappy-tap-area" onPress={flap}>
          <LinearGradient
            colors={["#4FACFE", "#00F2FE"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.arena, { width: gameW, height: gameH, borderColor: palette.surfaceGlassBorder }]}
          >
            {/* Clouds decor */}
            <View style={{ position: "absolute", top: 20, left: 20, opacity: 0.5 }}>
              <Ionicons name="cloud" size={40} color="#fff" />
            </View>
            <View style={{ position: "absolute", top: 60, right: 30, opacity: 0.35 }}>
              <Ionicons name="cloud" size={60} color="#fff" />
            </View>

            {/* Pipes */}
            {pipes.map((p) => (
              <React.Fragment key={p.id}>
                <LinearGradient
                  colors={["#00E676", "#00C853"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    position: "absolute",
                    left: p.x,
                    top: 0,
                    width: PIPE_WIDTH,
                    height: p.gapY - GAP / 2,
                    borderRadius: 6,
                  }}
                />
                <LinearGradient
                  colors={["#00C853", "#00E676"]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={{
                    position: "absolute",
                    left: p.x,
                    top: p.gapY + GAP / 2,
                    width: PIPE_WIDTH,
                    height: gameH - (p.gapY + GAP / 2),
                    borderRadius: 6,
                  }}
                />
              </React.Fragment>
            ))}

            {/* Bird */}
            <View
              testID="flappy-bird"
              style={{
                position: "absolute",
                left: gameW / 2 - BIRD_SIZE / 2,
                top: birdY - BIRD_SIZE / 2,
                width: BIRD_SIZE,
                height: BIRD_SIZE,
                transform: [{ rotate: `${rotation}deg` }],
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <LinearGradient
                colors={GRADIENT}
                style={{ width: BIRD_SIZE, height: BIRD_SIZE, borderRadius: BIRD_SIZE / 2, alignItems: "center", justifyContent: "center" }}
              >
                <Ionicons name="airplane" size={20} color="#fff" />
              </LinearGradient>
            </View>

            {/* Score overlay */}
            <Text style={styles.bigScore}>{score}</Text>

            {!running || gameOver ? (
              <View style={styles.tapHint} pointerEvents="none">
                <Ionicons name={gameOver ? "refresh" : "hand-left-outline"} size={40} color="#fff" />
                <Text style={styles.tapHintText}>{gameOver ? "Tap to restart" : "Tap to fly"}</Text>
              </View>
            ) : null}
          </LinearGradient>
        </Pressable>
      </View>

      <GameOverModal
        visible={modalOpen}
        win={score > (data.bestScores[GAME_ID] ?? 0)}
        title="Game Over"
        score={score}
        best={data.bestScores[GAME_ID] ?? 0}
        coinsEarned={5 + score * 3}
        gradient={GRADIENT}
        onReplay={restart}
        onHome={() => setModalOpen(false)}
      />
    </GameShell>
  );
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  arena: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  bigScore: {
    position: "absolute",
    top: 20,
    alignSelf: "center",
    fontSize: 48,
    fontWeight: "900",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 2 },
  },
  tapHint: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.25)",
    gap: 10,
  },
  tapHintText: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 18,
    letterSpacing: 0.5,
  },
});
