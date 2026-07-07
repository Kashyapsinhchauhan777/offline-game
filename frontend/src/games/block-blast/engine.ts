// Block Blast engine (Wood-block style).
// Grid: 8x8. Player has a tray of 3 pieces. Place → check line clears.

export const GRID_SIZE = 8;

export type Piece = {
  id: string;
  shape: [number, number][]; // list of (row, col) offsets from origin
  color: [string, string];
};

// Predefined piece pool
const P: Piece[] = [
  { id: "dot", shape: [[0, 0]], color: ["#FF2E63", "#7B1F52"] },
  { id: "d2h", shape: [[0, 0], [0, 1]], color: ["#4FACFE", "#00F2FE"] },
  { id: "d2v", shape: [[0, 0], [1, 0]], color: ["#4FACFE", "#00F2FE"] },
  { id: "d3h", shape: [[0, 0], [0, 1], [0, 2]], color: ["#43E97B", "#38F9D7"] },
  { id: "d3v", shape: [[0, 0], [1, 0], [2, 0]], color: ["#43E97B", "#38F9D7"] },
  { id: "d4h", shape: [[0, 0], [0, 1], [0, 2], [0, 3]], color: ["#F76B1C", "#FAD961"] },
  { id: "d4v", shape: [[0, 0], [1, 0], [2, 0], [3, 0]], color: ["#F76B1C", "#FAD961"] },
  { id: "sq2", shape: [[0, 0], [0, 1], [1, 0], [1, 1]], color: ["#B224EF", "#7579FF"] },
  { id: "l3a", shape: [[0, 0], [1, 0], [1, 1]], color: ["#FF6B00", "#FF2E63"] },
  { id: "l3b", shape: [[0, 0], [0, 1], [1, 0]], color: ["#FF6B00", "#FF2E63"] },
  { id: "l3c", shape: [[0, 0], [0, 1], [1, 1]], color: ["#FF6B00", "#FF2E63"] },
  { id: "l3d", shape: [[0, 1], [1, 0], [1, 1]], color: ["#FF6B00", "#FF2E63"] },
  { id: "t3", shape: [[0, 0], [0, 1], [0, 2], [1, 1]], color: ["#08D9D6", "#4FACFE"] },
  { id: "z", shape: [[0, 0], [0, 1], [1, 1], [1, 2]], color: ["#FF0844", "#FFB199"] },
  { id: "s", shape: [[0, 1], [0, 2], [1, 0], [1, 1]], color: ["#FF0844", "#FFB199"] },
  { id: "d5h", shape: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], color: ["#00E676", "#00C853"] },
  { id: "d5v", shape: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], color: ["#00E676", "#00C853"] },
  { id: "L3", shape: [[0, 0], [1, 0], [2, 0], [2, 1]], color: ["#FFD700", "#F5A100"] },
];

let idCounter = 0;
export function randomPiece(): Piece {
  const base = P[Math.floor(Math.random() * P.length)];
  idCounter += 1;
  return { ...base, id: `${base.id}-${idCounter}` };
}

export function emptyBoard(): number[][] {
  return Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(0));
}

// Board cell values: 0 empty, else a color-index (we store 1..N; we lookup color via helper)
// For simplicity we store `1` for filled and track colors separately, but since we don't
// need per-cell coloring we just track occupation. Filled = 1.

export function fits(board: number[][], piece: Piece, row: number, col: number): boolean {
  for (const [dr, dc] of piece.shape) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || c < 0 || r >= GRID_SIZE || c >= GRID_SIZE) return false;
    if (board[r][c] !== 0) return false;
  }
  return true;
}

export function place(board: number[][], piece: Piece, row: number, col: number): { board: number[][]; cleared: number; lines: number } {
  const next = board.map((r) => r.slice());
  for (const [dr, dc] of piece.shape) next[row + dr][col + dc] = 1;
  // Clear full rows and cols
  const fullRows: number[] = [];
  const fullCols: number[] = [];
  for (let r = 0; r < GRID_SIZE; r++) if (next[r].every((v) => v === 1)) fullRows.push(r);
  for (let c = 0; c < GRID_SIZE; c++) {
    let full = true;
    for (let r = 0; r < GRID_SIZE; r++) if (next[r][c] !== 1) { full = false; break; }
    if (full) fullCols.push(c);
  }
  fullRows.forEach((r) => { for (let c = 0; c < GRID_SIZE; c++) next[r][c] = 0; });
  fullCols.forEach((c) => { for (let r = 0; r < GRID_SIZE; r++) next[r][c] = 0; });
  const cleared = fullRows.length * GRID_SIZE + fullCols.length * GRID_SIZE - fullRows.length * fullCols.length; // approximate
  return { board: next, cleared, lines: fullRows.length + fullCols.length };
}

export function anyMove(board: number[][], pieces: Piece[]): boolean {
  for (const p of pieces) {
    if (!p) continue;
    for (let r = 0; r < GRID_SIZE; r++) for (let c = 0; c < GRID_SIZE; c++) {
      if (fits(board, p, r, c)) return true;
    }
  }
  return false;
}
