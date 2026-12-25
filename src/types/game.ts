export type ThemeMode = 'light' | 'dark';

export type Screen =
  | { view: 'home' }
  | { view: 'crossword'; puzzleId?: string; isDaily?: boolean }
  | { view: 'crossword-archive' }
  | { view: 'sudoku'; difficulty?: SudokuDifficulty; dateKey?: string }
  | { view: 'block-puzzle' }
  | { view: 'bubble-shooter' }
  | { view: '2048' }
  | { view: 'word-search'; themeId?: string; isDaily?: boolean };

export interface AppSettings {
  theme: ThemeMode;
  audioEnabled: boolean;
  hapticsEnabled: boolean;
}

export type ClueDirection = 'across' | 'down';

export type PuzzleDifficulty = 'Easy' | 'Medium' | 'Hard';

export interface CrosswordClue {
  number: number;
  clue: string;
  answer: string;
  row: number;
  col: number;
  length: number;
}

export interface CrosswordPuzzle {
  id: string;
  index: number;
  title: string;
  difficulty: PuzzleDifficulty;
  layout: string;
  grid: string[];
  clues: {
    across: CrosswordClue[];
    down: CrosswordClue[];
  };
}

export interface CrosswordCellStatus {
  checkedCorrect?: boolean;
  checkedWrong?: boolean;
  revealed?: boolean;
}

export interface CrosswordProgress {
  puzzleId: string;
  entries: string[][];
  cellStatus: CrosswordCellStatus[][];
  elapsedSeconds: number;
  completed: boolean;
  completedAt?: number;
  assistsUsed: number;
  isDaily?: boolean;
  dateKey?: string;
}

export interface StreakStats {
  currentStreak: number;
  bestStreak: number;
  lastCompletedDate: string | null;
  completedDates: string[];
}

export interface CrosswordStats extends StreakStats {
  totalSolved: number;
  bestTimeSeconds: number | null;
}

export type SudokuDifficulty = 'easy' | 'medium' | 'hard';

export interface SudokuPuzzle {
  dateKey: string;
  difficulty: SudokuDifficulty;
  puzzle: number[][]; // 0 for empty
  solution: number[][];
  givensCount: number;
}

export interface SudokuMove {
  row: number;
  col: number;
  prevValue: number;
  nextValue: number;
  prevNotes: number[];
  nextNotes: number[];
  clearedNotes: Array<{ row: number; col: number; digit: number }>;
}

export interface SudokuProgress {
  dateKey: string;
  difficulty: SudokuDifficulty;
  board: number[][];
  notes: number[][][]; // 9x9 array of sorted candidate digits
  elapsedSeconds: number;
  completed: boolean;
  completedAt?: number;
  mistakes: number;
  hintsUsed: number;
  history: SudokuMove[];
}

export interface SudokuStats extends StreakStats {
  totalSolved: number;
  bestTimes: Partial<Record<SudokuDifficulty, number>>;
}

/* ---------- Block Puzzle (Wave 2) ---------- */
export type BlockColorId = 'sage' | 'slate' | 'amber' | 'terracotta' | 'teal' | 'olive';

export interface BlockPiece {
  id: string;
  shape: Array<[number, number]>; // [row, col] offsets normalized from (0,0)
  rows: number;
  cols: number;
  color: BlockColorId;
}

export interface BlockPuzzleProgress {
  board: Array<Array<BlockColorId | null>>; // 8x8
  tray: Array<BlockPiece | null>; // 3 slots
  score: number;
  combo: number;
  linesCleared: number;
  gameOver: boolean;
}

export interface BlockPuzzleStats {
  bestScore: number;
  totalGames: number;
  totalLinesCleared: number;
}

/* ---------- Bubble Shooter (Wave 2) ---------- */
export type BubbleColorId = 0 | 1 | 2 | 3 | 4;

export interface BubbleShooterProgress {
  level: number;
  score: number;
  grid: Array<Array<BubbleColorId | null>>;
  currentColor: BubbleColorId;
  nextColor: BubbleColorId;
  shotsUntilDrop: number;
  gameOver: boolean;
}

export interface BubbleShooterStats {
  bestScore: number;
  bestLevel: number;
  totalPopped: number;
}

/* ---------- 2048 (Wave 3) ---------- */
export type MoveDirection = 'up' | 'down' | 'left' | 'right';

export interface Game2048Snapshot {
  board: number[][]; // 4x4 (0 = empty)
  score: number;
}

export interface Game2048Progress {
  board: number[][];
  score: number;
  history: Game2048Snapshot[];
  won: boolean;
  keepPlaying: boolean;
  gameOver: boolean;
}

export interface Game2048Stats {
  bestScore: number;
  highestTile: number;
  totalWins: number;
}

/* ---------- Word Search (Wave 3) ---------- */
export interface WordSearchTheme {
  id: string;
  title: string;
  words: string[];
}

export interface WordSearchPlacedWord {
  word: string;
  cells: Array<[number, number]>;
  colorIdx: number;
}

export interface WordSearchPuzzle {
  id: string;
  title: string;
  size: number;
  grid: string[][];
  placed: WordSearchPlacedWord[];
}

export interface WordSearchProgress {
  puzzleKey: string;
  foundWords: string[];
  elapsedSeconds: number;
  hintsUsed: number;
  completed: boolean;
  isDaily: boolean;
  dateKey?: string;
}

export interface WordSearchStats extends StreakStats {
  totalSolved: number;
  bestTimeSeconds: number | null;
}


