// Tic Tac Toe engine — pure functions, easy to unit test.
export type Cell = "X" | "O" | null;
export type Board = Cell[];

export const LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
];

export function winner(board: Board): { player: Cell; line: number[] | null } {
  for (const line of LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { player: board[a], line };
    }
  }
  return { player: null, line: null };
}

export function isFull(board: Board): boolean {
  return board.every((c) => c !== null);
}

export function emptyIndices(board: Board): number[] {
  const out: number[] = [];
  for (let i = 0; i < 9; i++) if (!board[i]) out.push(i);
  return out;
}

// Minimax with alpha-beta for the AI. "ai" is the AI's symbol; "human" opposing.
function scoreTerminal(board: Board, ai: Cell, depth: number): number | null {
  const { player } = winner(board);
  if (player === ai) return 10 - depth;
  if (player && player !== ai) return depth - 10;
  if (isFull(board)) return 0;
  return null;
}

function minimax(board: Board, ai: Cell, current: Cell, depth: number, alpha: number, beta: number): number {
  const term = scoreTerminal(board, ai, depth);
  if (term !== null) return term;
  const empties = emptyIndices(board);
  const maxing = current === ai;
  let best = maxing ? -Infinity : Infinity;
  for (const i of empties) {
    board[i] = current;
    const score = minimax(board, ai, current === "X" ? "O" : "X", depth + 1, alpha, beta);
    board[i] = null;
    if (maxing) {
      best = Math.max(best, score);
      alpha = Math.max(alpha, score);
    } else {
      best = Math.min(best, score);
      beta = Math.min(beta, score);
    }
    if (beta <= alpha) break;
  }
  return best;
}

// difficulty: "easy" = random, "medium" = 50% best move, "hard" = full minimax
export function chooseAiMove(board: Board, ai: Cell, difficulty: "easy" | "medium" | "hard"): number {
  const empties = emptyIndices(board);
  if (empties.length === 0) return -1;
  if (difficulty === "easy") return empties[Math.floor(Math.random() * empties.length)];
  if (difficulty === "medium" && Math.random() < 0.5) return empties[Math.floor(Math.random() * empties.length)];

  let bestScore = -Infinity;
  let bestMove = empties[0];
  const board2 = board.slice();
  for (const i of empties) {
    board2[i] = ai;
    const s = minimax(board2, ai, ai === "X" ? "O" : "X", 0, -Infinity, Infinity);
    board2[i] = null;
    if (s > bestScore) {
      bestScore = s;
      bestMove = i;
    }
  }
  return bestMove;
}
