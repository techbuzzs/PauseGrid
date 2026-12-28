import type { ColorSortColorId } from '../types/game';

export const TUBE_CAPACITY = 4;

export interface ColorSortSwatch {
  name: string;
  symbol: string;
  light: string;
  dark: string;
}

export const COLOR_SORT_PALETTE: Record<ColorSortColorId, ColorSortSwatch> = {
  0: { name: 'Sage', symbol: 'S', light: '#4E8F77', dark: '#5FB093' },
  1: { name: 'Terracotta', symbol: 'T', light: '#C86D51', dark: '#E08468' },
  2: { name: 'Slate', symbol: 'B', light: '#4C799B', dark: '#6FA1C7' },
  3: { name: 'Ochre', symbol: 'O', light: '#D19A45', dark: '#E5B261' },
  4: { name: 'Plum', symbol: 'P', light: '#8A6794', dark: '#AD88B8' },
  5: { name: 'Teal', symbol: 'C', light: '#458A8E', dark: '#62ACB0' },
  6: { name: 'Moss', symbol: 'M', light: '#7A8B51', dark: '#9AAE6A' },
};

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function cloneTubes(tubes: ColorSortColorId[][]): ColorSortColorId[][] {
  return tubes.map((t) => [...t]);
}

export function getColorCountForLevel(level: number): number {
  if (level <= 1) return 3;
  if (level <= 3) return 4;
  if (level <= 6) return 5;
  if (level <= 10) return 6;
  return 7;
}

export function generateColorSortLevel(level: number): {
  tubes: ColorSortColorId[][];
  capacity: number;
} {
  const numColors = getColorCountForLevel(level);
  const emptyTubes = 2;
  const capacity = TUBE_CAPACITY;
  const rng = mulberry32(level * 7919 + 424242);

  // Build solved state: each color fills one tube, plus 2 empty tubes
  const tubes: ColorSortColorId[][] = [];
  for (let c = 0; c < numColors; c++) {
    tubes.push(Array.from({ length: capacity }, () => c as ColorSortColorId));
  }
  for (let e = 0; e < emptyTubes; e++) {
    tubes.push([]);
  }

  // Shuffle layers cleanly using valid random swaps across filled tubes until mixed and unsolved
  const pool: ColorSortColorId[] = [];
  for (let c = 0; c < numColors; c++) {
    for (let k = 0; k < capacity; k++) {
      pool.push(c as ColorSortColorId);
    }
  }

  for (let attempt = 0; attempt < 20; attempt++) {
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (let c = 0; c < numColors; c++) {
      tubes[c] = pool.slice(c * capacity, (c + 1) * capacity);
    }
    if (!isColorSortSolved(tubes, capacity)) {
      return { tubes, capacity };
    }
  }

  return { tubes, capacity };
}

export function getTopRun(tube: ColorSortColorId[]): {
  color: ColorSortColorId;
  count: number;
} | null {
  if (tube.length === 0) return null;
  const color = tube[tube.length - 1];
  let count = 1;
  for (let i = tube.length - 2; i >= 0; i--) {
    if (tube[i] === color) count++;
    else break;
  }
  return { color, count };
}

export function canPour(
  tubes: ColorSortColorId[][],
  fromIdx: number,
  toIdx: number,
  capacity = TUBE_CAPACITY
): boolean {
  if (fromIdx === toIdx) return false;
  const from = tubes[fromIdx];
  const to = tubes[toIdx];
  if (!from || !to) return false;
  if (from.length === 0) return false;
  if (to.length >= capacity) return false;
  if (to.length === 0) return true;
  return from[from.length - 1] === to[to.length - 1];
}

export function applyPour(
  tubes: ColorSortColorId[][],
  fromIdx: number,
  toIdx: number,
  capacity = TUBE_CAPACITY
): { nextTubes: ColorSortColorId[][]; movedCount: number } | null {
  if (!canPour(tubes, fromIdx, toIdx, capacity)) return null;
  const nextTubes = cloneTubes(tubes);
  const from = nextTubes[fromIdx];
  const to = nextTubes[toIdx];
  const run = getTopRun(from);
  if (!run) return null;
  const space = capacity - to.length;
  const move = Math.min(run.count, space);
  for (let i = 0; i < move; i++) {
    to.push(from.pop()!);
  }
  return { nextTubes, movedCount: move };
}

export function isColorSortSolved(
  tubes: ColorSortColorId[][],
  capacity = TUBE_CAPACITY
): boolean {
  return tubes.every((t) => {
    if (t.length === 0) return true;
    if (t.length !== capacity) return false;
    const first = t[0];
    return t.every((c) => c === first);
  });
}

export function isTubeComplete(
  tube: ColorSortColorId[],
  capacity = TUBE_CAPACITY
): boolean {
  if (tube.length !== capacity) return false;
  return tube.every((c) => c === tube[0]);
}

export function addEmptyTube(tubes: ColorSortColorId[][]): ColorSortColorId[][] {
  return [...cloneTubes(tubes), []];
}
