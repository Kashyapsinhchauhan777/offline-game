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
import { AnimatedBird, Cloud, ScorePop, TrailDot } from "@/src/games/flappy/bird";

const GAME_ID = "flappy";
const GRADIENT: [string, string] = ["#F6D365", "#FDA085"];

const BIRD_SIZE = 40;
const GRAVITY = 0.55;
const FLAP_V = -8.5;
const PIPE_WIDTH = 62;
const GAP = 170;
const PIPE_SPEED = 2.6;
const PIPE_SPACING = 220;
const GROUND_HEIGHT = 24;
const TRAIL_LEN = 6;

interface Pipe {
  x: number;
  gapY: number; // center of gap
  scored: boolean;
  id: number;
}

interface CloudDef {
  x: number;
  y: number;
  size: number;
  opacity: number;
  speed: number; // parallax factor of PIPE_SPEED
}

let pipeId = 0;
let scorePopId = 0;

export default function FlappyScreen() {
  const { palette } = useTheme();
  const { data, recordGame } = usePlayerData();
  const { width, height } = useWindowDimensions();
  const gameH = Math.min(height - 260, 640);
  const gameW = width - SPACING.lg * 2;

  const [birdY, setBirdY] = useState(gameH / 2);
  const [velocity, setVelocity] = useState(0);
  const [pipes, setPipes] = useState<Pipe[]>([]);
  const [clouds, setClouds] = useState<CloudDef[]>(() => makeInitialClouds(gameW, gameH));
  const [groundOffset, setGroundOffset] = useState(0);
  const [trail, setTrail] = useState<{ x: number; y: number }[]>([]);
  const [running, setRunning] = useState(false);
  const [score, setScore] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [gameOver, setGameOver] = useState(false);
  const [paused, setPaused] = useState(false);
  const [flapTrigger, setFlapTrigger] = useState(0);
  const [scorePops, setScorePops] = useState<{ id: number }[]>([]);

  const rafRef = useRef<number | null>(null);
  const stateRef = useRef({
    birdY: gameH / 2,
    velocity: 0,
    pipes: [] as Pipe[],
    clouds: makeInitialClouds(gameW, gameH),
    ground: 0,
    trail: [] as { x: number; y: number }[],
    score: 0,
    gameOver: false,
    paused: false,
  });

  const restart = useCallback(() => {
    const initY = gameH / 2;
    setBirdY(initY);
    setVelocity(0);
    setPipes([]);
    setClouds(makeInitialClouds(gameW, gameH));
    setGroundOffset(0);
    setTrail([]);
    setScore(0);
    setGameOver(false);
    setModalOpen(false);
    setPaused(false);
    setRunning(true);
    setScorePops([]);
    stateRef.current = {
      birdY: initY,
      velocity: 0,
      pipes: [],
      clouds: makeInitialClouds(gameW, gameH),
      ground: 0,
      trail: [],
      score: 0,
      gameOver: false,
      paused: false,
    };
  }, [gameH, gameW]);

  const flap = () => {
    if (!running) return restart();
    if (gameOver) return restart();
    if (paused) return;
    stateRef.current.velocity = FLAP_V;
    setVelocity(FLAP_V);
    setFlapTrigger((v) => v + 1);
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
        const minGapY = 90;
        const maxGapY = gameH - GROUND_HEIGHT - 90 - GAP;
        const gapY = Math.random() * (maxGapY - minGapY) + minGapY;
        s.pipes = [...s.pipes, { x: gameW + 20, gapY, scored: false, id: pipeId }];
      }
      s.pipes = s.pipes
        .map((p) => ({ ...p, x: p.x - PIPE_SPEED * dt }))
        .filter((p) => p.x > -PIPE_WIDTH - 10);

      // Parallax clouds
      s.clouds = s.clouds.map((c) => {
        const nx = c.x - PIPE_SPEED * c.speed * dt;
        if (nx < -c.size) {
          return { ...c, x: gameW + Math.random() * 60, y: Math.random() * (gameH * 0.5) + 20 };
        }
        return { ...c, x: nx };
      });

      // Ground scroll
      s.ground = (s.ground - PIPE_SPEED * dt) % 24;

      // Trail
      const birdX = gameW / 2 - BIRD_SIZE / 2;
      s.trail = [{ x: birdX + BIRD_SIZE / 3, y: s.birdY + BIRD_SIZE / 3 }, ...s.trail].slice(0, TRAIL_LEN);

      // scoring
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
        scorePopId += 1;
        setScorePops((prev) => [...prev, { id: scorePopId }]);
      }

      // collisions
      const birdTop = s.birdY - BIRD_SIZE / 2;
      const birdBot = s.birdY + BIRD_SIZE / 2;
      const birdLeft = birdX + 4;
      const birdRight = birdX + BIRD_SIZE - 4;
      let dead = false;
      if (birdTop <= 0 || birdBot >= gameH - GROUND_HEIGHT) dead = true;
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
      setClouds(s.clouds);
      setGroundOffset(s.ground);
      setTrail(s.trail);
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

  const birdX = gameW / 2 - BIRD_SIZE / 2;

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
            colors={["#3AAFFA", "#87CEFA", "#B0E2FF"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={[styles.arena, { width: gameW, height: gameH, borderColor: palette.surfaceGlassBorder }]}
          >
            {/* Parallax clouds */}
            {clouds.map((c, i) => (
              <Cloud key={i} x={c.x} y={c.y} size={c.size} opacity={c.opacity} />
            ))}

            {/* Sun / soft light */}
            <View style={{ position: "absolute", top: 30, left: gameW / 2 - 40, width: 80, height: 80, borderRadius: 40, backgroundColor: "rgba(255,255,255,0.35)" }} pointerEvents="none" />

            {/* Pipes */}
            {pipes.map((p) => (
              <React.Fragment key={p.id}>
                <View style={{ position: "absolute", left: p.x, top: 0, width: PIPE_WIDTH, height: p.gapY - GAP / 2 }}>
                  <LinearGradient
                    colors={["#00C853", "#00E676", "#00C853"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ flex: 1, borderRadius: 6 }}
                  />
                  {/* Pipe cap */}
                  <LinearGradient
                    colors={["#00C853", "#00E676"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.pipeCap}
                  />
                </View>
                <View style={{ position: "absolute", left: p.x, top: p.gapY + GAP / 2, width: PIPE_WIDTH, height: gameH - (p.gapY + GAP / 2) - GROUND_HEIGHT }}>
                  <LinearGradient
                    colors={["#00C853", "#00E676"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[styles.pipeCap, { top: 0 }]}
                  />
                  <LinearGradient
                    colors={["#00C853", "#00E676", "#00C853"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={{ flex: 1, borderRadius: 6, marginTop: 12 }}
                  />
                </View>
              </React.Fragment>
            ))}

            {/* Trail */}
            {trail.map((t, i) => (
              <TrailDot key={i} x={t.x} y={t.y} gradient={GRADIENT} delay={i} />
            ))}

            {/* Bird */}
            <View
              testID="flappy-bird"
              style={{
                position: "absolute",
                left: birdX,
                top: birdY - BIRD_SIZE / 2,
                width: BIRD_SIZE,
                height: BIRD_SIZE,
              }}
            >
              <AnimatedBird
                size={BIRD_SIZE}
                velocity={velocity}
                flapTrigger={flapTrigger}
                gradient={GRADIENT}
              />
            </View>

            {/* Score popups */}
            {scorePops.map((p) => (
              <ScorePop key={p.id} onDone={() => setScorePops((prev) => prev.filter((x) => x.id !== p.id))} />
            ))}

            {/* Score display */}
            <Text style={styles.bigScore}>{score}</Text>

            {/* Ground */}
            <View style={[styles.ground, { width: gameW, height: GROUND_HEIGHT, top: gameH - GROUND_HEIGHT }]}>
              <LinearGradient colors={["#7B4B22", "#A0673B"]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} />
              {/* Repeating pattern */}
              {Array.from({ length: Math.ceil(gameW / 24) + 2 }).map((_, i) => (
                <View
                  key={i}
                  style={{
                    position: "absolute",
                    left: groundOffset + i * 24,
                    top: 0,
                    width: 12,
                    height: 6,
                    backgroundColor: "rgba(0,0,0,0.15)",
                    borderRadius: 3,
                  }}
                />
              ))}
              <LinearGradient
                colors={["#4FBF3A", "#3AAF2A"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 0, y: 1 }}
                style={{ position: "absolute", top: 0, left: 0, right: 0, height: 6 }}
              />
            </View>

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

function makeInitialClouds(w: number, h: number): CloudDef[] {
  return [
    { x: w * 0.1, y: h * 0.1, size: 44, opacity: 0.55, speed: 0.35 },
    { x: w * 0.55, y: h * 0.05, size: 60, opacity: 0.45, speed: 0.25 },
    { x: w * 0.8, y: h * 0.22, size: 36, opacity: 0.4, speed: 0.5 },
    { x: w * 0.3, y: h * 0.28, size: 52, opacity: 0.35, speed: 0.3 },
    { x: w * 0.15, y: h * 0.35, size: 30, opacity: 0.55, speed: 0.55 },
  ];
}

const styles = StyleSheet.create({
  iconBtn: { width: 44, height: 44, borderRadius: RADIUS.md, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  arena: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    overflow: "hidden",
  },
  pipeCap: {
    height: 12,
    borderRadius: 4,
    marginBottom: -6,
    marginHorizontal: -3,
    borderWidth: 2,
    borderColor: "#009933",
  },
  bigScore: {
    position: "absolute",
    top: 20,
    alignSelf: "center",
    fontSize: 52,
    fontWeight: "900",
    color: "#fff",
    textShadowColor: "rgba(0,0,0,0.4)",
    textShadowRadius: 8,
    textShadowOffset: { width: 0, height: 3 },
  },
  ground: {
    position: "absolute",
    left: 0,
    overflow: "hidden",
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
