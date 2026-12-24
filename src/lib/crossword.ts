import puzzlesData from '../data/crosswords.json';
import type { ClueDirection, CrosswordClue, CrosswordPuzzle } from '../types/game';
import { daysSinceEpoch, hashString } from './date';

export const CROSSWORD_PUZZLES: CrosswordPuzzle[] = puzzlesData as CrosswordPuzzle[];

/** Deterministic daily puzzle pick based on YYYYMMDD date string. */
export function getDailyCrossword(dateKey: string): CrosswordPuzzle {
  const total = CROSSWORD_PUZZLES.length;
  // Combine calendar day progression with a stable shuffle offset so consecutive days never repeat
  const day = daysSinceEpoch(dateKey);
  const offset = hashString('pausegrid-daily-v1') % total;
  const idx = ((day + offset) % total + total) % total;
  return CROSSWORD_PUZZLES[idx];
}

export function getCrosswordById(id: string): CrosswordPuzzle {
  return CROSSWORD_PUZZLES.find((p) => p.id === id) ?? CROSSWORD_PUZZLES[0];
}

export function getCellNumbers(puzzle: CrosswordPuzzle): number[][] {
  const nums = Array.from({ length: 5 }, () => Array<number>(5).fill(0));
  for (const clue of puzzle.clues.across) {
    nums[clue.row][clue.col] = clue.number;
  }
  for (const clue of puzzle.clues.down) {
    nums[clue.row][clue.col] = clue.number;
  }
  return nums;
}

export function isBlackCell(puzzle: CrosswordPuzzle, row: number, col: number): boolean {
  return puzzle.grid[row]?.[col] === '#';
}

export function getClueCells(clue: CrosswordClue, direction: ClueDirection): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let i = 0; i < clue.length; i++) {
    cells.push([
      clue.row + (direction === 'down' ? i : 0),
      clue.col + (direction === 'across' ? i : 0),
    ]);
  }
  return cells;
}

export function findClueForCell(
  puzzle: CrosswordPuzzle,
  row: number,
  col: number,
  direction: ClueDirection
): CrosswordClue | null {
  const list = puzzle.clues[direction];
  return (
    list.find((clue) => {
      if (direction === 'across') {
        return row === clue.row && col >= clue.col && col < clue.col + clue.length;
      }
      return col === clue.col && row >= clue.row && row < clue.row + clue.length;
    }) ?? null
  );
}

/** Ordered list of all clues for prev/next navigation: all Across then all Down. */
export function getOrderedClues(
  puzzle: CrosswordPuzzle
): Array<{ direction: ClueDirection; clue: CrosswordClue }> {
  return [
    ...puzzle.clues.across.map((clue) => ({ direction: 'across' as ClueDirection, clue })),
    ...puzzle.clues.down.map((clue) => ({ direction: 'down' as ClueDirection, clue })),
  ];
}

export function isClueFilled(clue: CrosswordClue, direction: ClueDirection, entries: string[][]): boolean {
  for (let i = 0; i < clue.length; i++) {
    const r = clue.row + (direction === 'down' ? i : 0);
    const c = clue.col + (direction === 'across' ? i : 0);
    if (!entries[r]?.[c]) return false;
  }
  return true;
}

export function isPuzzleSolved(puzzle: CrosswordPuzzle, entries: string[][]): boolean {
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 5; c++) {
      if (puzzle.grid[r][c] === '#') continue;
      if ((entries[r]?.[c] ?? '').toUpperCase() !== puzzle.grid[r][c]) return false;
    }
  }
  return true;
}

export function createEmptyEntries(): string[][] {
  return Array.from({ length: 5 }, () => Array<string>(5).fill(''));
}

export function createEmptyCellStatus() {
  return Array.from({ length: 5 }, () => Array.from({ length: 5 }, () => ({})));
}
