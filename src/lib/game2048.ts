import type { Grid2048Size, MoveDirection } from '../types/game';

export const GRID_2048_SIZE: Grid2048Size = 4;

export function clone2048Board(board: number[][]): number[][] {
  return board.map((row) => [...row]);
}

export function createEmpty2048Board(size: Grid2048Size = 4): number[][] {
  return Array.from({ length: size }, () => Array<number>(size).fill(0));
}

export function getEmptyCells(board: number[][]): Array<[number, number]> {
  const size = board.length;
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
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

export function createInitial2048Board(size: Grid2048Size = 4): number[][] {
  let board = createEmpty2048Board(size);
  board = spawnRandomTile(board).board;
  board = spawnRandomTile(board).board;
  return board;
}

function slideAndMergeLine(line: number[], size: number): {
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

  while (result.length < size) result.push(0);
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
  const size = input.length as Grid2048Size;
  const next = createEmpty2048Board(size);
  const mergedCells: Array<[number, number]> = [];
  let scoreGained = 0;
  let moved = false;

  for (let i = 0; i < size; i++) {
    const line: number[] = [];
    for (let j = 0; j < size; j++) {
      if (direction === 'left') line.push(input[i][j]);
      else if (direction === 'right') line.push(input[i][size - 1 - j]);
      else if (direction === 'up') line.push(input[j][i]);
      else line.push(input[size - 1 - j][i]);
    }

    const { result, gained, mergedIndices } = slideAndMergeLine(line, size);
    scoreGained += gained;

    for (let j = 0; j < size; j++) {
      let r: number;
      let c: number;
      if (direction === 'left') {
        r = i;
        c = j;
      } else if (direction === 'right') {
        r = i;
        c = size - 1 - j;
      } else if (direction === 'up') {
        r = j;
        c = i;
      } else {
        r = size - 1 - j;
        c = i;
      }
      next[r][c] = result[j];
      if (next[r][c] !== input[r][c]) moved = true;
      if (mergedIndices.includes(j)) mergedCells.push([r, c]);
    }
  }

  return { board: next, moved, scoreGained, mergedCells, highestTile: getHighestTile(next) };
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
  const size = board.length;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const v = board[r][c];
      if (v === 0) return true;
      if (c + 1 < size && board[r][c + 1] === v) return true;
      if (r + 1 < size && board[r + 1][c] === v) return true;
    }
  }
  return false;
}
