import type { MinesweeperCell, MinesweeperDifficulty } from '../types/game';

export const MINESWEEPER_CONFIG: Record<
  MinesweeperDifficulty,
  { rows: number; cols: number; mines: number; label: string }
> = {
  easy: { rows: 8, cols: 8, mines: 10, label: 'Easy 8×8' },
  medium: { rows: 10, cols: 8, mines: 16, label: 'Medium 8×10' },
};

const DIRS: Array<[number, number]> = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1],           [0, 1],
  [1, -1],  [1, 0],  [1, 1],
];

export function createEmptyMinefield(difficulty: MinesweeperDifficulty): MinesweeperCell[][] {
  const { rows, cols } = MINESWEEPER_CONFIG[difficulty];
  return Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({
      mine: false,
      adjacent: 0,
      revealed: false,
      flagged: false,
    }))
  );
}

export function cloneMinefield(grid: MinesweeperCell[][]): MinesweeperCell[][] {
  return grid.map((row) => row.map((cell) => ({ ...cell })));
}

function neighbors(rows: number, cols: number, r: number, c: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push([nr, nc]);
  }
  return out;
}

function computeAdjacents(grid: MinesweeperCell[][]): void {
  const rows = grid.length;
  const cols = grid[0].length;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c].mine) {
        grid[r][c].adjacent = 0;
        continue;
      }
      grid[r][c].adjacent = neighbors(rows, cols, r, c).filter(([nr, nc]) => grid[nr][nc].mine).length;
    }
  }
}

/**
 * Constraint-propagation solver: returns true if the board can be fully cleared
 * starting from (startR, startC) using pure deduction (zero 50/50 guessing).
 */
export function isLogicallySolvable(grid: MinesweeperCell[][], startR: number, startC: number): boolean {
  const rows = grid.length;
  const cols = grid[0].length;
  const totalSafe = rows * cols - grid.flat().filter((c) => c.mine).length;

  const knownSafe = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  const knownMine = Array.from({ length: rows }, () => Array<boolean>(cols).fill(false));
  let safeCount = 0;

  const reveal = (sr: number, sc: number) => {
    const stack: Array<[number, number]> = [[sr, sc]];
    while (stack.length > 0) {
      const [r, c] = stack.pop()!;
      if (knownSafe[r][c] || grid[r][c].mine) continue;
      knownSafe[r][c] = true;
      safeCount++;
      if (grid[r][c].adjacent === 0) {
        for (const [nr, nc] of neighbors(rows, cols, r, c)) {
          if (!knownSafe[nr][nc]) stack.push([nr, nc]);
        }
      }
    }
  };

  reveal(startR, startC);

  let changed = true;
  while (changed && safeCount < totalSafe) {
    changed = false;
    const constraints: Array<{ cells: string[]; coords: Array<[number, number]>; minesLeft: number }> = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        if (!knownSafe[r][c]) continue;
        const adj = grid[r][c].adjacent;
        if (adj === 0) continue;
        const nbs = neighbors(rows, cols, r, c);
        const hidden: Array<[number, number]> = [];
        let flagged = 0;
        for (const [nr, nc] of nbs) {
          if (knownMine[nr][nc]) flagged++;
          else if (!knownSafe[nr][nc]) hidden.push([nr, nc]);
        }
        if (hidden.length === 0) continue;
        const left = adj - flagged;
        if (left === 0) {
          for (const [hr, hc] of hidden) {
            reveal(hr, hc);
            changed = true;
          }
        } else if (left === hidden.length) {
          for (const [hr, hc] of hidden) {
            if (!knownMine[hr][hc]) {
              knownMine[hr][hc] = true;
              changed = true;
            }
          }
        } else {
          constraints.push({
            cells: hidden.map(([hr, hc]) => `${hr},${hc}`),
            coords: hidden,
            minesLeft: left,
          });
        }
      }
    }

    // Subset difference rule for harder deductions
    if (!changed && constraints.length > 1) {
      for (let i = 0; i < constraints.length && !changed; i++) {
        const a = constraints[i];
        const setA = new Set(a.cells);
        for (let j = 0; j < constraints.length && !changed; j++) {
          if (i === j) continue;
          const b = constraints[j];
          if (b.cells.length <= a.cells.length) continue;
          if (!a.cells.every((k) => b.cells.includes(k))) continue;
          const diff = b.coords.filter(([r, c]) => !setA.has(`${r},${c}`));
          const diffMines = b.minesLeft - a.minesLeft;
          if (diffMines === 0) {
            for (const [dr, dc] of diff) reveal(dr, dc);
            changed = true;
          } else if (diffMines === diff.length) {
            for (const [dr, dc] of diff) knownMine[dr][dc] = true;
            changed = true;
          }
        }
      }
    }
  }

  return safeCount === totalSafe;
}

/** Generate a Minesweeper board guaranteeing a safe opening around (safeR, safeC) and aiming for no-guess solvability. */
export function generateNoGuessMinefield(
  difficulty: MinesweeperDifficulty,
  safeR: number,
  safeC: number
): MinesweeperCell[][] {
  const { rows, cols, mines } = MINESWEEPER_CONFIG[difficulty];
  const forbidden = new Set<string>([`${safeR},${safeC}`]);
  for (const [nr, nc] of neighbors(rows, cols, safeR, safeC)) {
    forbidden.add(`${nr},${nc}`);
  }

  const candidates: Array<[number, number]> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (!forbidden.has(`${r},${c}`)) candidates.push([r, c]);
    }
  }

  let fallback: MinesweeperCell[][] | null = null;

  for (let attempt = 0; attempt < 80; attempt++) {
    const grid = createEmptyMinefield(difficulty);
    const pool = [...candidates];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    for (let m = 0; m < mines; m++) {
      const [mr, mc] = pool[m];
      grid[mr][mc].mine = true;
    }
    computeAdjacents(grid);
    if (!fallback) fallback = grid;
    if (isLogicallySolvable(grid, safeR, safeC)) {
      return grid;
    }
  }

  return fallback!;
}

export function revealMineCell(
  input: MinesweeperCell[][],
  startR: number,
  startC: number
): { grid: MinesweeperCell[][]; hitMine: boolean; revealedCount: number } {
  const grid = cloneMinefield(input);
  const rows = grid.length;
  const cols = grid[0].length;
  const target = grid[startR][startC];
  if (target.revealed || target.flagged) {
    return { grid, hitMine: false, revealedCount: 0 };
  }
  if (target.mine) {
    for (const row of grid) {
      for (const cell of row) {
        if (cell.mine) cell.revealed = true;
      }
    }
    return { grid, hitMine: true, revealedCount: 1 };
  }

  let revealedCount = 0;
  const stack: Array<[number, number]> = [[startR, startC]];
  while (stack.length > 0) {
    const [r, c] = stack.pop()!;
    const cell = grid[r][c];
    if (cell.revealed || cell.flagged || cell.mine) continue;
    cell.revealed = true;
    revealedCount++;
    if (cell.adjacent === 0) {
      for (const [nr, nc] of neighbors(rows, cols, r, c)) {
        if (!grid[nr][nc].revealed && !grid[nr][nc].flagged) stack.push([nr, nc]);
      }
    }
  }
  return { grid, hitMine: false, revealedCount };
}

export function chordMineCell(
  input: MinesweeperCell[][],
  r: number,
  c: number
): { grid: MinesweeperCell[][]; hitMine: boolean; revealedCount: number } {
  const cell = input[r][c];
  if (!cell.revealed || cell.adjacent === 0) {
    return { grid: input, hitMine: false, revealedCount: 0 };
  }
  const nbs = neighbors(input.length, input[0].length, r, c);
  const flagged = nbs.filter(([nr, nc]) => input[nr][nc].flagged).length;
  if (flagged !== cell.adjacent) {
    return { grid: input, hitMine: false, revealedCount: 0 };
  }
  let grid = input;
  let hitMine = false;
  let total = 0;
  for (const [nr, nc] of nbs) {
    if (!grid[nr][nc].revealed && !grid[nr][nc].flagged) {
      const res = revealMineCell(grid, nr, nc);
      grid = res.grid;
      total += res.revealedCount;
      if (res.hitMine) {
        hitMine = true;
        break;
      }
    }
  }
  return { grid, hitMine, revealedCount: total };
}

export function isMinesweeperWon(grid: MinesweeperCell[][]): boolean {
  for (const row of grid) {
    for (const cell of row) {
      if (!cell.mine && !cell.revealed) return false;
    }
  }
  return true;
}

export function countFlags(grid: MinesweeperCell[][]): number {
  let flags = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell.flagged) flags++;
    }
  }
  return flags;
}
