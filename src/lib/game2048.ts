import type { MoveDirection } from '../types/game';

export const GRID_2048_SIZE = 4;

export function clone2048Board(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

export function createEmpty2048Board(): number[][] {
  return Array.from({ length: GRID_2048_SIZE }, () => Array<number>(GRID_2048_SIZE).fill(0));
}

export function getEmptyCells(board: number[][]): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    for (let c = 0; c < GRID_2048_SIZE; c++) {
      if (board[r][c] === 0) cells.push([r, c]);
    }
  }
  return cells;
}

export function spawnRandomTile(
  board: number[][]
): { board: number[][]; spawned: { row: number; col: number; value: number } | null } {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return { board, spawned: null };
  const [row, col] = empty[Math.floor(Math.random() * empty.length)];
  const value = Math.random() < 0.9 ? 2 : 4;
  const next = clone2048Board(board);
  next[row][col] = value;
  return { board: next, spawned: { row, col, value } };
}

export function createInitial2048Board(): number[][] {
  let board = createEmpty2048Board();
  board = spawnRandomTile(board).board;
  board = spawnRandomTile(board).board;
  return board;
}

function slideAndMergeLine(line: number[]): {
  result: number[];
  gained: number;
  mergedIndices: number[];
} {
  const compact = line.filter((v) => v !== 0);
  const result: number[] = [];
  const mergedIndices: number[] = [];
  let gained = 0;
  let i = 0;

  while (i < compact.length) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const merged = compact[i] * 2;
      mergedIndices.push(result.length);
      result.push(merged);
      gained += merged;
      i += 2;
    } else {
      result.push(compact[i]);
      i += 1;
    }
  }

  while (result.length < GRID_2048_SIZE) result.push(0);
  return { result, gained, mergedIndices };
}

export interface Move2048Result {
  board: number[][];
  moved: boolean;
  scoreGained: number;
  mergedCells: Array<[number, number]>;
  highestTile: number;
}

export function move2048(input: number[][], direction: MoveDirection): Move2048Result {
  const next = createEmpty2048Board();
  const mergedCells: Array<[number, number]> = [];
  let scoreGained = 0;
  let moved = false;

  for (let i = 0; i < GRID_2048_SIZE; i++) {
    let line: number[];
    if (direction === 'left') {
      line = [input[i][0], input[i][1], input[i][2], input[i][3]];
    } else if (direction === 'right') {
      line = [input[i][3], input[i][2], input[i][1], input[i][0]];
    } else if (direction === 'up') {
      line = [input[0][i], input[1][i], input[2][i], input[3][i]];
    } else {
      line = [input[3][i], input[2][i], input[1][i], input[0][i]];
    }

    const { result, gained, mergedIndices } = slideAndMergeLine(line);
    scoreGained += gained;

    for (let j = 0; j < GRID_2048_SIZE; j++) {
      let r: number;
      let c: number;
      if (direction === 'left') {
        r = i;
        c = j;
      } else if (direction === 'right') {
        r = i;
        c = GRID_2048_SIZE - 1 - j;
      } else if (direction === 'up') {
        r = j;
        c = i;
      } else {
        r = GRID_2048_SIZE - 1 - j;
        c = i;
      }
      next[r][c] = result[j];
      if (next[r][c] !== input[r][c]) moved = true;
      if (mergedIndices.includes(j)) mergedCells.push([r, c]);
    }
  }

  let highestTile = 0;
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    for (let c = 0; c < GRID_2048_SIZE; c++) {
      if (next[r][c] > highestTile) highestTile = next[r][c];
    }
  }

  return { board: next, moved, scoreGained, mergedCells, highestTile };
}

export function getHighestTile(board: number[][]): number {
  let max = 0;
  for (const row of board) {
    for (const v of row) {
      if (v > max) max = v;
    }
  }
  return max;
}

export function canMove2048(board: number[][]): boolean {
  for (let r = 0; r < GRID_2048_SIZE; r++) {
    for (let c = 0; c < GRID_2048_SIZE; c++) {
      const v = board[r][c];
      if (v === 0) return true;
      if (c + 1 < GRID_2048_SIZE && board[r][c + 1] === v) return true;
      if (r + 1 < GRID_2048_SIZE && board[r + 1][c] === v) return true;
    }
  }
  return false;
}
