// Achievements definitions. Progress is computed from player stats.

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  icon: string;
  target: number;
  reward: number; // coins
  metric: AchievementMetric;
}

export type AchievementMetric =
  | "games_played"
  | "total_wins"
  | "total_score"
  | "tic_tac_toe_wins"
  | "snake_best"
  | "memory_wins"
  | "2048_best"
  | "water_sort_wins"
  | "block_blast_best"
  | "flappy_best"
  | "streak_days";

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: "first_steps", title: "First Steps", description: "Play your first game", icon: "footsteps-outline", target: 1, reward: 20, metric: "games_played" },
  { id: "regular_player", title: "Regular", description: "Play 25 games", icon: "trophy-outline", target: 25, reward: 50, metric: "games_played" },
  { id: "century", title: "Century", description: "Play 100 games", icon: "medal-outline", target: 100, reward: 200, metric: "games_played" },
  { id: "first_win", title: "First Win", description: "Win your first game", icon: "ribbon-outline", target: 1, reward: 30, metric: "total_wins" },
  { id: "scorer", title: "Scorer", description: "Reach 1,000 total score", icon: "star-outline", target: 1000, reward: 75, metric: "total_score" },
  { id: "big_scorer", title: "Big Scorer", description: "Reach 10,000 total score", icon: "star", target: 10000, reward: 300, metric: "total_score" },
  { id: "streak_3", title: "3-Day Streak", description: "Play 3 days in a row", icon: "flame-outline", target: 3, reward: 50, metric: "streak_days" },
  { id: "streak_7", title: "Week Warrior", description: "7-day streak", icon: "flame", target: 7, reward: 150, metric: "streak_days" },
  { id: "ttt_master", title: "Tactician", description: "Win 5 Tic Tac Toe games", icon: "grid-outline", target: 5, reward: 60, metric: "tic_tac_toe_wins" },
  { id: "snake_50", title: "Snake Charmer", description: "Score 50 in Snake", icon: "git-commit-outline", target: 50, reward: 100, metric: "snake_best" },
  { id: "memory_genius", title: "Memory Genius", description: "Complete 3 Memory games", icon: "apps-outline", target: 3, reward: 70, metric: "memory_wins" },
  { id: "reach_1024", title: "Merge Adept", description: "Reach 1024 tile", icon: "calculator-outline", target: 1024, reward: 150, metric: "2048_best" },
  { id: "reach_2048", title: "2048 Champion", description: "Reach the 2048 tile", icon: "trophy", target: 2048, reward: 500, metric: "2048_best" },
  { id: "water_expert", title: "Water Sort Expert", description: "Solve 5 levels", icon: "water-outline", target: 5, reward: 80, metric: "water_sort_wins" },
  { id: "block_champ", title: "Block Champion", description: "Score 500 in Block Blast", icon: "cube-outline", target: 500, reward: 100, metric: "block_blast_best" },
  { id: "flappy_10", title: "Flappy Rookie", description: "Score 10 in Flappy", icon: "airplane-outline", target: 10, reward: 60, metric: "flappy_best" },
  { id: "flappy_25", title: "Sky High", description: "Score 25 in Flappy", icon: "cloud-outline", target: 25, reward: 150, metric: "flappy_best" },
];
