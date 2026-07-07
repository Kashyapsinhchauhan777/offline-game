// Game catalog for Arcadia Offline.
// Each active game has a route; locked games render a "coming soon" state.

export type GameCategory = "brain" | "arcade" | "puzzle";

export interface GameDef {
  id: string;
  name: string;
  icon: string; // Ionicons name
  gradient: [string, string];
  category: GameCategory;
  tagline: string;
  route: string | null; // null = locked / coming soon
  locked: boolean;
}

export const ACTIVE_GAMES: GameDef[] = [
  {
    id: "tic_tac_toe",
    name: "Tic Tac Toe",
    icon: "grid-outline",
    gradient: ["#FF0076", "#590FB7"],
    category: "brain",
    tagline: "Outthink the AI",
    route: "/game/tic-tac-toe",
    locked: false,
  },
  {
    id: "snake",
    name: "Snake",
    icon: "git-commit-outline",
    gradient: ["#00F2FE", "#4FACFE"],
    category: "arcade",
    tagline: "Classic. Endless.",
    route: "/game/snake",
    locked: false,
  },
  {
    id: "memory_match",
    name: "Memory Match",
    icon: "apps-outline",
    gradient: ["#FAD961", "#F76B1C"],
    category: "brain",
    tagline: "Train your recall",
    route: "/game/memory-match",
    locked: false,
  },
  {
    id: "2048",
    name: "2048",
    icon: "calculator-outline",
    gradient: ["#FF0844", "#FFB199"],
    category: "puzzle",
    tagline: "Merge to the top",
    route: "/game/2048",
    locked: false,
  },
  {
    id: "water_sort",
    name: "Water Sort",
    icon: "water-outline",
    gradient: ["#43E97B", "#38F9D7"],
    category: "puzzle",
    tagline: "Pour & solve",
    route: "/game/water-sort",
    locked: false,
  },
  {
    id: "block_blast",
    name: "Block Blast",
    icon: "cube-outline",
    gradient: ["#B224EF", "#7579FF"],
    category: "puzzle",
    tagline: "Drop. Clear. Combo.",
    route: "/game/block-blast",
    locked: false,
  },
  {
    id: "flappy",
    name: "Flappy Wings",
    icon: "airplane-outline",
    gradient: ["#F6D365", "#FDA085"],
    category: "arcade",
    tagline: "Tap. Fly. Survive.",
    route: "/game/flappy",
    locked: false,
  },
];

export const FUTURE_GAMES: GameDef[] = [
  { id: "sudoku", name: "Sudoku", icon: "keypad-outline", gradient: ["#667eea", "#764ba2"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "minesweeper", name: "Minesweeper", icon: "flag-outline", gradient: ["#f093fb", "#f5576c"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "chess", name: "Chess", icon: "shield-outline", gradient: ["#4facfe", "#00f2fe"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "checkers", name: "Checkers", icon: "ellipse-outline", gradient: ["#fa709a", "#fee140"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "connect4", name: "Connect 4", icon: "reorder-four-outline", gradient: ["#30cfd0", "#330867"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "bubble_shooter", name: "Bubble Shooter", icon: "aperture-outline", gradient: ["#a8edea", "#fed6e3"], category: "arcade", tagline: "Coming soon", route: null, locked: true },
  { id: "word_search", name: "Word Search", icon: "search-outline", gradient: ["#ff9a9e", "#fecfef"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "hangman", name: "Hangman", icon: "text-outline", gradient: ["#ffecd2", "#fcb69f"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "dots_boxes", name: "Dots & Boxes", icon: "ellipsis-horizontal-outline", gradient: ["#84fab0", "#8fd3f4"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "hex2048", name: "2048 Hex", icon: "hexagon-outline", gradient: ["#a1c4fd", "#c2e9fb"], category: "puzzle", tagline: "Coming soon", route: null, locked: true },
  { id: "brick_breaker", name: "Brick Breaker", icon: "browsers-outline", gradient: ["#d4fc79", "#96e6a1"], category: "arcade", tagline: "Coming soon", route: null, locked: true },
  { id: "color_match", name: "Color Match", icon: "color-palette-outline", gradient: ["#f6d365", "#fda085"], category: "puzzle", tagline: "Coming soon", route: null, locked: true },
  { id: "ball_sort", name: "Ball Sort", icon: "tennisball-outline", gradient: ["#5ee7df", "#b490ca"], category: "puzzle", tagline: "Coming soon", route: null, locked: true },
  { id: "knife_hit", name: "Knife Hit", icon: "cut-outline", gradient: ["#ff5858", "#f09819"], category: "arcade", tagline: "Coming soon", route: null, locked: true },
  { id: "crossword", name: "Crossword", icon: "list-outline", gradient: ["#c471f5", "#fa71cd"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "merge2048", name: "2048 Merge", icon: "layers-outline", gradient: ["#48c6ef", "#6f86d6"], category: "puzzle", tagline: "Coming soon", route: null, locked: true },
  { id: "sliding_puzzle", name: "Sliding Puzzle", icon: "swap-horizontal-outline", gradient: ["#feada6", "#f5efef"], category: "puzzle", tagline: "Coming soon", route: null, locked: true },
  { id: "fruit_merge", name: "Fruit Merge", icon: "nutrition-outline", gradient: ["#fccb90", "#d57eeb"], category: "puzzle", tagline: "Coming soon", route: null, locked: true },
  { id: "number_match", name: "Number Match", icon: "grid-outline", gradient: ["#e0c3fc", "#8ec5fc"], category: "brain", tagline: "Coming soon", route: null, locked: true },
  { id: "maze_runner", name: "Maze Runner", icon: "map-outline", gradient: ["#fdcbf1", "#e6dee9"], category: "arcade", tagline: "Coming soon", route: null, locked: true },
];

export const ALL_GAMES: GameDef[] = [...ACTIVE_GAMES, ...FUTURE_GAMES];
