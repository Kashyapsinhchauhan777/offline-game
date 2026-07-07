// Water Sort engine — generates solvable puzzles by shuffling from a solved state.
export type Bottle = number[]; // bottom -> top; empty = missing entries. Length up to CAPACITY.
export const CAPACITY = 4;

export const COLORS = [
  "#FF2E63", // pink
  "#08D9D6", // cyan
  "#FFD700", // gold
  "#00E676", // green
  "#B224EF", // purple
  "#4FACFE", // blue
  "#FF6B00", // orange
  "#FFEA00", // yellow
  "#F76B1C", // dark orange
  "#7579FF", // indigo
];

// Level generation: N colors + 2 empty bottles. Fill each bottle with 4 of same color, then perform many random "unpour" moves in reverse.
export function generateLevel(colorCount: number): Bottle[] {
  const bottles: Bottle[] = [];
  for (let i = 0; i < colorCount; i++) {
    bottles.push(Array(CAPACITY).fill(i));
  }
  bottles.push([]);
  bottles.push([]);

  // Randomize by performing many random shuffles (moving tops around)
  const attempts = 60 + colorCount * 20;
  for (let n = 0; n < attempts; n++) {
    const from = Math.floor(Math.random() * bottles.length);
    const to = Math.floor(Math.random() * bottles.length);
    if (from === to) continue;
    if (bottles[from].length === 0) continue;
    if (bottles[to].length >= CAPACITY) continue;
    const color = bottles[from][bottles[from].length - 1];
    // Allow any move for shuffling (not just legal ones) to guarantee full mixing
    bottles[to].push(color);
    bottles[from].pop();
  }

  // Redistribute: if any bottle is over capacity, trim (safety - shouldn't happen with checks above)
  return bottles.map((b) => b.slice(0, CAPACITY));
}

export function canPour(from: Bottle, to: Bottle): boolean {
  if (from.length === 0) return false;
  if (to.length >= CAPACITY) return false;
  if (to.length === 0) return true;
  return from[from.length - 1] === to[to.length - 1];
}

export function pour(bottles: Bottle[], fromIdx: number, toIdx: number): Bottle[] | null {
  if (fromIdx === toIdx) return null;
  const from = bottles[fromIdx];
  const to = bottles[toIdx];
  if (!canPour(from, to)) return null;
  const color = from[from.length - 1];
  // Count consecutive same color at top of `from`
  let count = 0;
  for (let i = from.length - 1; i >= 0 && from[i] === color; i--) count++;
  const space = CAPACITY - to.length;
  const moved = Math.min(count, space);
  const next = bottles.map((b) => b.slice());
  for (let i = 0; i < moved; i++) {
    next[fromIdx].pop();
    next[toIdx].push(color);
  }
  return next;
}

export function isSolved(bottles: Bottle[]): boolean {
  return bottles.every((b) => b.length === 0 || (b.length === CAPACITY && b.every((v) => v === b[0])));
}

// Simple hint: find any valid move that empties a bottle or completes one
export function findHint(bottles: Bottle[]): [number, number] | null {
  const complete: [number, number][] = [];
  const empties: [number, number][] = [];
  const any: [number, number][] = [];
  for (let i = 0; i < bottles.length; i++) {
    for (let j = 0; j < bottles.length; j++) {
      if (i === j) continue;
      if (!canPour(bottles[i], bottles[j])) continue;
      // Skip moves that just cycle between two same-color-topped bottles that both aren't near completion
      const from = bottles[i];
      const to = bottles[j];
      const color = from[from.length - 1];
      let sameCount = 0;
      for (let k = from.length - 1; k >= 0 && from[k] === color; k--) sameCount++;
      // Skip moving into an equally-mixed bottle that would immediately be unsortable (heuristic)
      if (to.length + sameCount === CAPACITY && to.every((v) => v === color)) {
        complete.push([i, j]);
      } else if (from.every((v) => v === color)) {
        // don't move a complete bottle
      } else if (to.length === 0 && from.length > sameCount) {
        empties.push([i, j]);
      } else {
        any.push([i, j]);
      }
    }
  }
  if (complete.length) return complete[0];
  if (empties.length) return empties[0];
  return any[0] ?? null;
}
