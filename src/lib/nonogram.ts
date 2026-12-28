import type { NonogramCellState, NonogramPuzzle, NonogramSize } from '../types/game';
import { daysSinceEpoch, hashString } from './date';

interface RawArt {
  id: string;
  title: string;
  size: NonogramSize;
  rows: string[]; // '#' = filled, '.' = empty
}

const ART_5X5: RawArt[] = [
  { id: 'ng5-heart', title: 'Kind Heart', size: 5, rows: ['.#.#.', '#####', '#####', '.###.', '..#..'] },
  { id: 'ng5-house', title: 'Tiny Cabin', size: 5, rows: ['..#..', '.###.', '#####', '#...#', '###.#'] },
  { id: 'ng5-cup', title: 'Warm Mug', size: 5, rows: ['.#.#.', '#####', '####.', '###..', '.###.'] },
  { id: 'ng5-star', title: 'North Star', size: 5, rows: ['..#..', '.###.', '#####', '.#.#.', '#...#'] },
  { id: 'ng5-smile', title: 'Calm Smile', size: 5, rows: ['.#.#.', '.#.#.', '.....', '#...#', '.###.'] },
  { id: 'ng5-leaf', title: 'Garden Leaf', size: 5, rows: ['..###', '.####', '###.#', '##...', '#....'] },
  { id: 'ng5-boat', title: 'Paper Boat', size: 5, rows: ['..#..', '..##.', '..#..', '#####', '.###.'] },
  { id: 'ng5-crown', title: 'Gold Crown', size: 5, rows: ['#.#.#', '#####', '#####', '.###.', '#####'] },
  { id: 'ng5-note', title: 'Soft Note', size: 5, rows: ['..###', '..#.#', '..#..', '.##..', '.##..'] },
  { id: 'ng5-arrow', title: 'Way Forward', size: 5, rows: ['..#..', '...#.', '#####', '...#.', '..#..'] },
  { id: 'ng5-tree', title: 'Pine Tree', size: 5, rows: ['..#..', '.###.', '#####', '..#..', '.###.'] },
  { id: 'ng5-moon', title: 'Crescent', size: 5, rows: ['.###.', '##...', '##...', '##...', '.###.'] },
  { id: 'ng5-key', title: 'Quiet Key', size: 5, rows: ['.###.', '.#.#.', '..#..', '..##.', '..#.#'] },
  { id: 'ng5-lamp', title: 'Desk Lamp', size: 5, rows: ['.###.', '#####', '..#..', '..#..', '.###.'] },
  { id: 'ng5-gem', title: 'Clear Gem', size: 5, rows: ['.###.', '#####', '.###.', '..#..', '.....'] },
  { id: 'ng5-bell', title: 'Soft Bell', size: 5, rows: ['..#..', '.###.', '.###.', '#####', '..#..'] },
  { id: 'ng5-cross', title: 'Calm Plus', size: 5, rows: ['..#..', '..#..', '#####', '..#..', '..#..'] },
  { id: 'ng5-bird', title: 'Little Bird', size: 5, rows: ['.#...', '###..', '.####', '.###.', '..#.#'] },
  { id: 'ng5-kite', title: 'Paper Kite', size: 5, rows: ['..#..', '.###.', '#.#.#', '.###.', '..#.#'] },
  { id: 'ng5-lock', title: 'Safe Lock', size: 5, rows: ['.###.', '.#.#.', '#####', '##.##', '#####'] },
];

const ART_10X10: RawArt[] = [
  {
    id: 'ng10-pine',
    title: 'Pine Ridge',
    size: 10,
    rows: [
      '....##....',
      '...####...',
      '..######..',
      '...####...',
      '..######..',
      '.########.',
      '##########',
      '....##....',
      '....##....',
      '...####...',
    ],
  },
  {
    id: 'ng10-mug',
    title: 'Morning Cup',
    size: 10,
    rows: [
      '..#..#..#.',
      '.#..#..#..',
      '..........',
      '.######...',
      '.######.##',
      '.######..#',
      '.######.##',
      '.######...',
      '..####....',
      '.######...',
    ],
  },
  {
    id: 'ng10-heart',
    title: 'Calm Heart',
    size: 10,
    rows: [
      '..........',
      '.###..###.',
      '#####.####',
      '##########',
      '##########',
      '.########.',
      '..######..',
      '...####...',
      '....##....',
      '..........',
    ],
  },
  {
    id: 'ng10-cat',
    title: 'Quiet Cat',
    size: 10,
    rows: [
      '.#......#.',
      '.##....##.',
      '.########.',
      '.##.##.##.',
      '.########.',
      '.###..###.',
      '..######..',
      '.########.',
      '.##.##.##.',
      '.########.',
    ],
  },
  {
    id: 'ng10-sail',
    title: 'Harbor Sail',
    size: 10,
    rows: [
      '....#.....',
      '....##....',
      '....###...',
      '....####..',
      '....#####.',
      '....#.....',
      '.########.',
      '..######..',
      '..........',
      '#.#.##.#.#',
    ],
  },
  {
    id: 'ng10-flower',
    title: 'Spring Bloom',
    size: 10,
    rows: [
      '...####...',
      '..##..##..',
      '.##.##.##.',
      '.##.##.##.',
      '..##..##..',
      '...####...',
      '....##..#.',
      '....##.##.',
      '..#.##.#..',
      '...####...',
    ],
  },
  {
    id: 'ng10-house',
    title: 'Cedar Cabin',
    size: 10,
    rows: [
      '....##....',
      '...####...',
      '..######..',
      '.########.',
      '##########',
      '.##.##.##.',
      '.##....##.',
      '.##.##.##.',
      '.##.##.##.',
      '.########.',
    ],
  },
  {
    id: 'ng10-moon',
    title: 'Night Moon',
    size: 10,
    rows: [
      '...####...',
      '..####....',
      '.###...#..',
      '###...###.',
      '###....#..',
      '###.......',
      '###...#...',
      '.###.###..',
      '..####.#..',
      '...####...',
    ],
  },
  {
    id: 'ng10-owl',
    title: 'Sleepy Owl',
    size: 10,
    rows: [
      '.##....##.',
      '.########.',
      '#.##..##.#',
      '##..##..##',
      '##########',
      '.##.##.##.',
      '.########.',
      '.###..###.',
      '..######..',
      '..#.##.#..',
    ],
  },
  {
    id: 'ng10-teapot',
    title: 'Tea Kettle',
    size: 10,
    rows: [
      '....##....',
      '...####...',
      '..######..',
      '##.####.##',
      '#..####..#',
      '#.##..##.#',
      '#.######.#',
      '..######..',
      '...####...',
      '..######..',
    ],
  },
  {
    id: 'ng10-lantern',
    title: 'Paper Lantern',
    size: 10,
    rows: [
      '....##....',
      '...####...',
      '..#.##.#..',
      '.########.',
      '.#.#..#.#.',
      '.#.#..#.#.',
      '.########.',
      '..#.##.#..',
      '...####...',
      '....##....',
    ],
  },
  {
    id: 'ng10-bird',
    title: 'Songbird',
    size: 10,
    rows: [
      '.....###..',
      '....##.##.',
      '....#####.',
      '..#######.',
      '.######...',
      '#######...',
      '.#####....',
      '..####....',
      '...#..#...',
      '..##..##..',
    ],
  },
];

export function computeLineClues(line: number[]): number[] {
  const clues: number[] = [];
  let run = 0;
  for (const cell of line) {
    if (cell === 1) {
      run++;
    } else if (run > 0) {
      clues.push(run);
      run = 0;
    }
  }
  if (run > 0) clues.push(run);
  return clues.length > 0 ? clues : [0];
}

export function isLineClueSatisfied(line: NonogramCellState[], expectedClues: number[]): boolean {
  const normalized = line.map((c) => (c === 1 ? 1 : 0));
  const actual = computeLineClues(normalized);
  if (actual.length !== expectedClues.length) return false;
  return actual.every((v, idx) => v === expectedClues[idx]);
}

function buildPuzzle(raw: RawArt): NonogramPuzzle {
  const solution = raw.rows.map((row) => row.split('').map((ch) => (ch === '#' ? 1 : 0)));
  const rowClues = solution.map((row) => computeLineClues(row));
  const colClues = Array.from({ length: raw.size }, (_, c) =>
    computeLineClues(solution.map((row) => row[c]))
  );
  return {
    id: raw.id,
    title: raw.title,
    size: raw.size,
    solution,
    rowClues,
    colClues,
  };
}

export const NONOGRAM_5X5: NonogramPuzzle[] = ART_5X5.map(buildPuzzle);
export const NONOGRAM_10X10: NonogramPuzzle[] = ART_10X10.map(buildPuzzle);

export function getDailyNonogram(dateKey: string, size: NonogramSize): NonogramPuzzle {
  const pool = size === 5 ? NONOGRAM_5X5 : NONOGRAM_10X10;
  const day = daysSinceEpoch(dateKey);
  const offset = hashString(`pausegrid-ng-${size}`) % pool.length;
  const idx = ((day + offset) % pool.length + pool.length) % pool.length;
  return pool[idx];
}

export function createEmptyNonogramBoard(size: NonogramSize): NonogramCellState[][] {
  return Array.from({ length: size }, () => Array<NonogramCellState>(size).fill(0));
}

export function isNonogramSolved(board: NonogramCellState[][], puzzle: NonogramPuzzle): boolean {
  for (let r = 0; r < puzzle.size; r++) {
    for (let c = 0; c < puzzle.size; c++) {
      const filled = board[r][c] === 1 ? 1 : 0;
      if (filled !== puzzle.solution[r][c]) return false;
    }
  }
  return true;
}
