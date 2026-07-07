# Arcadia Offline — Product Requirements

## Vision
A premium **offline-only** mobile arcade with 7 fully playable games and 20 placeholder titles, built in React Native + Expo. Zero backend, zero internet, everything persists locally via AsyncStorage.

## Tech
- Expo SDK 54 · Expo Router · TypeScript
- React Native Reanimated + Gesture Handler
- `@react-native-async-storage/async-storage` via the pre-shipped `@/src/utils/storage`
- `@expo/vector-icons`, `expo-linear-gradient`, `expo-blur`, `expo-haptics`

## Feature Scope (v1)

### Screens
- **Splash / Root** — icon-font prewarm + theme + player-data hydration
- **Home** (`/(tabs)/home`) — brand, coin balance, streak/games/wins chips, featured game, grid of 12 game cards, theme quick hint
- **Games** (`/(tabs)/games`) — filter chips (All/Playable/Brain/Arcade/Puzzle/Coming soon), grid of all 27 games
- **Achievements** (`/(tabs)/achievements`) — progress summary card + 17 achievement rows with progress bars
- **Settings** (`/(tabs)/settings`) — theme (Dark/Light/System), sound/music/vibration toggles, language, about links (privacy/terms/rate/share), reset progress

### Games (all fully playable)
1. **Tic Tac Toe** — Easy/Medium/Hard AI (minimax) + 2-player; winning line highlighted; session score
2. **Snake** — 20×20 grid, wall + self collision, speed ramp, pause/resume, d-pad + swipe controls
3. **Memory Match** — Easy 3×4 / Medium 4×4 / Hard 4×6; flip animation; move + match tracker; efficiency-based score
4. **2048** — Swipe (gesture-handler), 8-step undo, restart, new-tile spawn
5. **Water Sort Puzzle** — procedurally generated levels, tap-to-select-and-pour, undo, hint (5 coins), skip to next level
6. **Block Blast** — 8×8 grid, drag pieces from tray, row/column clears, combos, next preview, refill on empty
7. **Flappy Wings** — RAF loop, gravity + flap, procedural pipes, pause, tap-to-start

### Persistence
Single JSON blob at `arcadia:playerData:v1` — coins, totalGamesPlayed, totalWins, totalScore, per-game bestScores + counts + wins, unlockedAchievements[], streak, lastPlayedDate, settings.

### Achievements
17 achievements auto-check after every recorded game: first steps, first win, 25/100 games, total score milestones, 3/7-day streak, per-game milestones (Snake 50, 2048 to 1024/2048 tile, Memory completions, Flappy 10/25, Block Blast 500, etc.). Each unlock awards coins.

### Coins
- Earned per game (win / score-based)
- Spent on: hints in Water Sort (5 coins). Skins/themes wired as future upgrade path.

## Design System
Sourced from `/app/design_guidelines.json` (Luxury + Electric Neon archetype):
- Dark-first (primary) + Light mode + System
- Palette: `#05050A` bg → `#FF2E63` primary → `#08D9D6` secondary → `#FFD700` coin gold
- Per-game gradient identity (7 distinct color pairs)
- Glassmorphism floating tab bar (`expo-blur` + surface_glass)
- 8-point spacing scale; border radius pill/xl/lg/md/sm
- Reanimated micro-interactions (card press, confetti, modal enter, tile spring)

## Offline Contract
- No network calls anywhere in the app
- All game logic pure & deterministic (engines in `/app/frontend/src/games/*/engine.ts`)
- All state client-only. Reset button clears everything.

## Testing Attributes
`data-testid` on every interactive & informational element per design guidelines.

## Not in v1 (deferred)
- Bundled audio SFX / background music (settings toggles exist, sound files pending)
- Bottle/snake skin store screen
- Additional 20 games (placeholders exist with lock overlay)
- Push notifications (not requested)
