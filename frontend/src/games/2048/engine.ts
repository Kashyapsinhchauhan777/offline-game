// 2048 engine - board is 4x4 matrix of numbers (0 = empty).
export type Grid = number[][];
export const SIZE = 4;

export function empty(): Grid {
  return Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
}

export function clone(g: Grid): Grid {
  return g.map((r) => r.slice());
}

export function addRandomTile(g: Grid): Grid {
  const empties: [number, number][] = [];
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) if (g[r][c] === 0) empties.push([r, c]);
  if (empties.length === 0) return g;
  const [r, c] = empties[Math.floor(Math.random() * empties.length)];
  const next = clone(g);
  next[r][c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

export function newGame(): Grid {
  return addRandomTile(addRandomTile(empty()));
}

function slideRow(row: number[]): { row: number[]; gained: number; moved: boolean } {
  const filtered = row.filter((v) => v !== 0);
  const result: number[] = [];
  let gained = 0;
  for (let i = 0; i < filtered.length; i++) {
    if (i + 1 < filtered.length && filtered[i] === filtered[i + 1]) {
      const merged = filtered[i] * 2;
      result.push(merged);
      gained += merged;
      i++;
    } else {
      result.push(filtered[i]);
    }
  }
  while (result.length < SIZE) result.push(0);
  const moved = row.some((v, i) => v !== result[i]);
  return { row: result, gained, moved };
}

export type Move = "left" | "right" | "up" | "down";

export function move(g: Grid, dir: Move): { grid: Grid; gained: number; moved: boolean } {
  let gained = 0;
  let moved = false;
  const next = clone(g);
  if (dir === "left") {
    for (let r = 0; r < SIZE; r++) {
      const res = slideRow(next[r]);
      if (res.moved) moved = true;
      gained += res.gained;
      next[r] = res.row;
    }
  } else if (dir === "right") {
    for (let r = 0; r < SIZE; r++) {
      const rev = next[r].slice().reverse();
      const res = slideRow(rev);
      if (res.moved) moved = true;
      gained += res.gained;
      next[r] = res.row.reverse();
    }
  } else if (dir === "up") {
    for (let c = 0; c < SIZE; c++) {
      const col = [next[0][c], next[1][c], next[2][c], next[3][c]];
      const res = slideRow(col);
      if (res.moved) moved = true;
      gained += res.gained;
      for (let r = 0; r < SIZE; r++) next[r][c] = res.row[r];
    }
  } else {
    for (let c = 0; c < SIZE; c++) {
      const col = [next[0][c], next[1][c], next[2][c], next[3][c]].reverse();
      const res = slideRow(col);
      if (res.moved) moved = true;
      gained += res.gained;
      const back = res.row.reverse();
      for (let r = 0; r < SIZE; r++) next[r][c] = back[r];
    }
  }
  return { grid: next, gained, moved };
}

export function canMove(g: Grid): boolean {
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    if (g[r][c] === 0) return true;
    if (c + 1 < SIZE && g[r][c] === g[r][c + 1]) return true;
    if (r + 1 < SIZE && g[r][c] === g[r + 1][c]) return true;
  }
  return false;
}

export function maxTile(g: Grid): number {
  let m = 0;
  for (const r of g) for (const v of r) if (v > m) m = v;
  return m;
}

export function TILE_COLORS(): Record<number, [string, string]> {
  return {
    2:    ["#FDECD5", "#E8D5B7"],
    4:    ["#FCE0C1", "#EAC79E"],
    8:    ["#FFB47A", "#FF8B4C"],
    16:   ["#FF9E5A", "#F76B1C"],
    32:   ["#FF7F5A", "#FF4E4E"],
    64:   ["#FF4E4E", "#D50000"],
    128:  ["#F5E97C", "#FFD54F"],
    256:  ["#F6D365", "#FDA085"],
    512:  ["#FFD200", "#FFB300"],
    1024: ["#FFB300", "#FF9100"],
    2048: ["#FF6D00", "#FF3D00"],
    4096: ["#B224EF", "#7579FF"],
    8192: ["#08D9D6", "#4FACFE"],
  };
}
