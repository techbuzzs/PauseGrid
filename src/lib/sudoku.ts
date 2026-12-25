import type { SudokuDifficulty, SudokuPuzzle } from '../types/game';
import { createSeededRng, shuffleWithRng } from './date';

export const DIFFICULTY_GIVENS: Record<SudokuDifficulty, number> = {
  easy: 40,
  medium: 32,
  hard: 26,
};

export const DIFFICULTY_LABEL: Record<SudokuDifficulty, string> = {
  easy: 'Easy',
  medium: 'Medium',
  hard: 'Hard',
};

function createEmptyGrid(): number[][] {
  return Array.from({ length: 9 }, () => Array<number>(9).fill(0));
}

export function cloneGrid(grid: number[][]): number[][] {
  return grid.map((row) => [...row]);
}

export function createEmptyNotes(): number[][][] {
  return Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => [] as number[]));
}

export function cloneNotes(notes: number[][][]): number[][][] {
  return notes.map((row) => row.map((cell) => [...cell]));
}

/** Fast row/col/box bitmask helpers */
function getPeerMasks(grid: number[][]): { rows: number[]; cols: number[]; boxes: number[] } {
  const rows = Array<number>(9).fill(0);
  const cols = Array<number>(9).fill(0);
  const boxes = Array<number>(9).fill(0);
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      const v = grid[r][c];
      if (v > 0) {
        const bit = 1 << v;
        rows[r] |= bit;
        cols[c] |= bit;
        boxes[Math.floor(r / 3) * 3 + Math.floor(c / 3)] |= bit;
      }
    }
  }
  return { rows, cols, boxes };
}

function bitCount(n: number): number {
  let c = 0;
  while (n) {
    n &= n - 1;
    c++;
  }
  return c;
}

/** Generates a complete valid 9x9 Sudoku solution deterministically from rng. */
function generateFullSolution(rng: () => number): number[][] {
  const grid = createEmptyGrid();
  const rows = Array<number>(9).fill(0);
  const cols = Array<number>(9).fill(0);
  const boxes = Array<number>(9).fill(0);

  // Fill the three independent diagonal 3x3 boxes first for instant variety & speed
  for (let boxIdx = 0; boxIdx < 3; boxIdx++) {
    const nums = shuffleWithRng([1, 2, 3, 4, 5, 6, 7, 8, 9], rng);
    const startR = boxIdx * 3;
    const startC = boxIdx * 3;
    let k = 0;
    for (let dr = 0; dr < 3; dr++) {
      for (let dc = 0; dc < 3; dc++) {
        const v = nums[k++];
        const r = startR + dr;
        const c = startC + dc;
        grid[r][c] = v;
        const bit = 1 << v;
        rows[r] |= bit;
        cols[c] |= bit;
        boxes[boxIdx * 4] |= bit;
      }
    }
  }

  const ALL_DIGITS = 0b1111111110; // bits 1..9

  function solve(): boolean {
    let bestR = -1;
    let bestC = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] !== 0) continue;
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        const avail = ALL_DIGITS & ~(rows[r] | cols[c] | boxes[b]);
        const cnt = bitCount(avail);
        if (cnt === 0) return false;
        if (cnt < bestCount) {
          bestCount = cnt;
          bestR = r;
          bestC = c;
          bestMask = avail;
          if (cnt === 1) break;
        }
      }
      if (bestCount === 1) break;
    }

    if (bestR === -1) return true;

    const candidates: number[] = [];
    for (let d = 1; d <= 9; d++) {
      if (bestMask & (1 << d)) candidates.push(d);
    }
    const order = candidates.length > 1 ? shuffleWithRng(candidates, rng) : candidates;
    const b = Math.floor(bestR / 3) * 3 + Math.floor(bestC / 3);

    for (const d of order) {
      const bit = 1 << d;
      grid[bestR][bestC] = d;
      rows[bestR] |= bit;
      cols[bestC] |= bit;
      boxes[b] |= bit;

      if (solve()) return true;

      grid[bestR][bestC] = 0;
      rows[bestR] &= ~bit;
      cols[bestC] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  }

  solve();
  return grid;
}

/** Counts solutions up to `limit` (pass 2 to prove uniqueness). */
export function countSolutions(puzzle: number[][], limit = 2): number {
  const grid = cloneGrid(puzzle);
  const { rows, cols, boxes } = getPeerMasks(grid);
  const ALL_DIGITS = 0b1111111110;
  let count = 0;

  function dfs(): void {
    if (count >= limit) return;

    let bestR = -1;
    let bestC = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] !== 0) continue;
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        const avail = ALL_DIGITS & ~(rows[r] | cols[c] | boxes[b]);
        const cnt = bitCount(avail);
        if (cnt === 0) return;
        if (cnt < bestCount) {
          bestCount = cnt;
          bestR = r;
          bestC = c;
          bestMask = avail;
          if (cnt === 1) break;
        }
      }
      if (bestCount === 1) break;
    }

    if (bestR === -1) {
      count++;
      return;
    }

    const b = Math.floor(bestR / 3) * 3 + Math.floor(bestC / 3);
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      if (!(bestMask & bit)) continue;
      grid[bestR][bestC] = d;
      rows[bestR] |= bit;
      cols[bestC] |= bit;
      boxes[b] |= bit;

      dfs();

      grid[bestR][bestC] = 0;
      rows[bestR] &= ~bit;
      cols[bestC] &= ~bit;
      boxes[b] &= ~bit;

      if (count >= limit) return;
    }
  }

  dfs();
  return count;
}

/** Solves a puzzle and returns the solved grid or null if unsolvable. */
export function solveSudoku(input: number[][]): number[][] | null {
  const grid = cloneGrid(input);
  const { rows, cols, boxes } = getPeerMasks(grid);
  const ALL_DIGITS = 0b1111111110;

  function dfs(): boolean {
    let bestR = -1;
    let bestC = -1;
    let bestMask = 0;
    let bestCount = 10;

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (grid[r][c] !== 0) continue;
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        const avail = ALL_DIGITS & ~(rows[r] | cols[c] | boxes[b]);
        const cnt = bitCount(avail);
        if (cnt === 0) return false;
        if (cnt < bestCount) {
          bestCount = cnt;
          bestR = r;
          bestC = c;
          bestMask = avail;
          if (cnt === 1) break;
        }
      }
      if (bestCount === 1) break;
    }

    if (bestR === -1) return true;
    const b = Math.floor(bestR / 3) * 3 + Math.floor(bestC / 3);
    for (let d = 1; d <= 9; d++) {
      const bit = 1 << d;
      if (!(bestMask & bit)) continue;
      grid[bestR][bestC] = d;
      rows[bestR] |= bit;
      cols[bestC] |= bit;
      boxes[b] |= bit;
      if (dfs()) return true;
      grid[bestR][bestC] = 0;
      rows[bestR] &= ~bit;
      cols[bestC] &= ~bit;
      boxes[b] &= ~bit;
    }
    return false;
  }

  return dfs() ? grid : null;
}

/** Deterministic YYYYMMDD + difficulty Sudoku generator guaranteeing a unique solution. */
export function generateDailySudoku(dateKey: string, difficulty: SudokuDifficulty): SudokuPuzzle {
  const rng = createSeededRng(`pausegrid-sudoku-${dateKey}-${difficulty}`);
  const solution = generateFullSolution(rng);
  const puzzle = cloneGrid(solution);
  const targetGivens = DIFFICULTY_GIVENS[difficulty];
  let givens = 81;

  // Symmetric cell-pair removal for classic visual balance
  const pairs: Array<Array<[number, number]>> = [];
  for (let i = 0; i < 41; i++) {
    const r = Math.floor(i / 9);
    const c = i % 9;
    const mr = 8 - r;
    const mc = 8 - c;
    if (r === mr && c === mc) {
      pairs.push([[r, c]]);
    } else {
      pairs.push([
        [r, c],
        [mr, mc],
      ]);
    }
  }
  const shuffledPairs = shuffleWithRng(pairs, rng);

  for (const group of shuffledPairs) {
    if (givens <= targetGivens) break;
    const saved = group.map(([r, c]) => puzzle[r][c]);
    if (saved.some((v) => v === 0)) continue;
    for (const [r, c] of group) {
      puzzle[r][c] = 0;
    }
    if (countSolutions(puzzle, 2) === 1) {
      givens -= group.length;
    } else {
      group.forEach(([r, c], idx) => {
        puzzle[r][c] = saved[idx];
      });
    }
  }

  // Fine-tune with single removals if symmetric pass couldn't quite hit hard target
  if (givens > targetGivens) {
    const singles: Array<[number, number]> = [];
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (puzzle[r][c] !== 0) singles.push([r, c]);
      }
    }
    for (const [r, c] of shuffleWithRng(singles, rng)) {
      if (givens <= targetGivens) break;
      const saved = puzzle[r][c];
      puzzle[r][c] = 0;
      if (countSolutions(puzzle, 2) === 1) {
        givens--;
      } else {
        puzzle[r][c] = saved;
      }
    }
  }

  return {
    dateKey,
    difficulty,
    puzzle,
    solution,
    givensCount: givens,
  };
}

/** Returns set of "r,c" keys that conflict with any peer (same row, col, or 3x3 box). */
export function findConflicts(board: number[][]): Set<string> {
  const conflicts = new Set<string>();
  const addGroup = (cells: Array<[number, number]>) => {
    const seen = new Map<number, Array<[number, number]>>();
    for (const [r, c] of cells) {
      const v = board[r][c];
      if (!v) continue;
      const list = seen.get(v) ?? [];
      list.push([r, c]);
      seen.set(v, list);
    }
    for (const list of seen.values()) {
      if (list.length > 1) {
        for (const [r, c] of list) conflicts.add(`${r},${c}`);
      }
    }
  };

  for (let i = 0; i < 9; i++) {
    addGroup(Array.from({ length: 9 }, (_, c) => [i, c]));
    addGroup(Array.from({ length: 9 }, (_, r) => [r, i]));
    const br = Math.floor(i / 3) * 3;
    const bc = (i % 3) * 3;
    addGroup(
      Array.from({ length: 9 }, (_, k) => [br + Math.floor(k / 3), bc + (k % 3)])
    );
  }
  return conflicts;
}

export function isBoardSolved(board: number[][], solution: number[][]): boolean {
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== solution[r][c]) return false;
    }
  }
  return true;
}

export function countDigitOnBoard(board: number[][], digit: number): number {
  let count = 0;
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] === digit) count++;
    }
  }
  return count;
}

export function arePeers(r1: number, c1: number, r2: number, c2: number): boolean {
  if (r1 === r2 && c1 === c2) return false;
  return (
    r1 === r2 ||
    c1 === c2 ||
    (Math.floor(r1 / 3) === Math.floor(r2 / 3) && Math.floor(c1 / 3) === Math.floor(c2 / 3))
  );
}

/** Computes legal candidate digits (1..9) for every empty cell on the board. */
export function computeAllCandidates(board: number[][]): number[][][] {
  const { rows, cols, boxes } = getPeerMasks(board);
  const notes = createEmptyNotes();
  for (let r = 0; r < 9; r++) {
    for (let c = 0; c < 9; c++) {
      if (board[r][c] !== 0) continue;
      const used = rows[r] | cols[c] | boxes[Math.floor(r / 3) * 3 + Math.floor(c / 3)];
      const cands: number[] = [];
      for (let d = 1; d <= 9; d++) {
        if (!(used & (1 << d))) cands.push(d);
      }
      notes[r][c] = cands;
    }
  }
  return notes;
}

