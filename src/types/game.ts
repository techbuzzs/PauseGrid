export type ThemeMode = 'light' | 'dark';
export type AudioTheme = 'soft' | 'wood' | 'marimba';
export type AudioVolume = 'low' | 'medium' | 'full';

export type Screen =
  | { view: 'home' }
  | { view: 'crossword'; puzzleId?: string; isDaily?: boolean }
  | { view: 'crossword-archive' }
  | { view: 'sudoku'; difficulty?: SudokuDifficulty; dateKey?: string }
  | { view: 'block-puzzle' }
  | { view: 'bubble-shooter' }
  | { view: '2048' }
  | { view: 'word-search'; themeId?: string; isDaily?: boolean }
  | { view: 'word-search-archive' }
  | { view: 'nonogram'; size?: NonogramSize; dateKey?: string }
  | { view: 'minesweeper'; difficulty?: MinesweeperDifficulty }
  | { view: 'memory-match'; size?: MemoryMatchSize }
  | { view: 'solitaire' }
  | { view: 'copter' }
  | { view: 'wordie'; dateKey?: string; mode?: 'daily' | 'practice' }
  | { view: 'dots-boxes' }
  | { view: 'egg-catch' }
  | { view: 'word-nest'; dateKey?: string; mode?: 'daily' | 'practice' }
  | { view: 'color-sort' }
  | { view: 'ludo' };

export interface AppSettings {
  theme: ThemeMode;
  audioEnabled: boolean;
  audioTheme?: AudioTheme;
  audioVolume?: AudioVolume;
  hapticsEnabled: boolean;
  colorblindSymbols?: boolean;
  sudokuRelaxed?: boolean;
  reminderEnabled?: boolean;
  reminderTime?: string; // "HH:MM"
  reduceMotion?: boolean;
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
  notes: number[][][];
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
  shape: Array<[number, number]>;
  rows: number;
  cols: number;
  color: BlockColorId;
}

export interface BlockSnapshot {
  board: Array<Array<BlockColorId | null>>;
  tray: Array<BlockPiece | null>;
  score: number;
  combo: number;
  linesCleared: number;
}

export interface BlockPuzzleProgress {
  board: Array<Array<BlockColorId | null>>;
  tray: Array<BlockPiece | null>;
  score: number;
  combo: number;
  linesCleared: number;
  gameOver: boolean;
  lastSnapshot?: BlockSnapshot | null;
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
export type Grid2048Size = 4 | 5;

export interface Game2048Snapshot {
  board: number[][];
  score: number;
}

export interface Game2048Progress {
  size?: Grid2048Size;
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
  bestScore5x5?: number;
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

/* ---------- Nonogram / Picross (Wave 4) ---------- */
export type NonogramSize = 5 | 10;
export type NonogramCellState = 0 | 1 | 2; // 0 = empty, 1 = filled, 2 = marked X

export interface NonogramPuzzle {
  id: string;
  title: string;
  size: NonogramSize;
  solution: number[][]; // 0 or 1
  rowClues: number[][];
  colClues: number[][];
}

export interface NonogramProgress {
  puzzleKey: string;
  size: NonogramSize;
  board: NonogramCellState[][];
  elapsedSeconds: number;
  hintsUsed: number;
  completed: boolean;
  isDaily: boolean;
  dateKey?: string;
}

export interface NonogramStats extends StreakStats {
  totalSolved: number;
  bestTimes: Partial<Record<NonogramSize, number>>;
}

/* ---------- No-Guess Minesweeper (Wave 4) ---------- */
export type MinesweeperDifficulty = 'easy' | 'medium';

export interface MinesweeperCell {
  mine: boolean;
  adjacent: number;
  revealed: boolean;
  flagged: boolean;
}

export interface MinesweeperProgress {
  difficulty: MinesweeperDifficulty;
  rows: number;
  cols: number;
  mines: number;
  grid: MinesweeperCell[][];
  initialized: boolean;
  elapsedSeconds: number;
  won: boolean;
  lost: boolean;
}

export interface MinesweeperStats {
  totalWins: number;
  totalGames: number;
  bestTimes: Partial<Record<MinesweeperDifficulty, number>>;
}

/* ---------- Memory Match (Wave 5) ---------- */
export type MemoryMatchSize = 16 | 20; // 4x4 (8 pairs) or 4x5 (10 pairs)

export interface MemoryMatchCard {
  id: number;
  symbolId: number;
  matched: boolean;
}

export interface MemoryMatchProgress {
  size: MemoryMatchSize;
  cards: MemoryMatchCard[];
  moves: number;
  pairsFound: number;
  elapsedSeconds: number;
  completed: boolean;
}

export interface MemoryMatchStats {
  totalWins: number;
  bestMoves: Partial<Record<MemoryMatchSize, number>>;
  bestTimes: Partial<Record<MemoryMatchSize, number>>;
}

/* ---------- Klondike Solitaire (Wave 5) ---------- */
export type SolitaireSuit = 'hearts' | 'diamonds' | 'clubs' | 'spades';

export interface SolitaireCard {
  id: string;
  suit: SolitaireSuit;
  rank: number; // 1 = A, 11 = J, 12 = Q, 13 = K
  faceUp: boolean;
}

export interface SolitaireState {
  stock: SolitaireCard[];
  waste: SolitaireCard[];
  foundations: SolitaireCard[][]; // 4 piles
  tableau: SolitaireCard[][]; // 7 columns
  score: number;
  moves: number;
}

export interface SolitaireProgress extends SolitaireState {
  elapsedSeconds: number;
  won: boolean;
  history: SolitaireState[];
}

export interface SolitaireStats {
  totalWins: number;
  totalGames: number;
  bestScore: number;
  bestTimeSeconds: number | null;
}

/* ---------- Copter (Classic Cave Flier) ---------- */
export interface CopterStats {
  bestScore: number;
  totalFlights: number;
  totalDistance: number;
}

/* ---------- Wordie (5-letter Daily Word) ---------- */
export type WordieLetterState = 'correct' | 'present' | 'absent' | 'empty';

export interface WordieProgress {
  puzzleKey: string;
  target: string;
  guesses: string[];
  completed: boolean;
  won: boolean;
  isDaily: boolean;
  dateKey?: string;
}

export interface WordieStats extends StreakStats {
  totalPlayed: number;
  totalWins: number;
  distribution: [number, number, number, number, number, number];
}

/* ---------- Dots & Boxes ---------- */
export type DotsBoxesSize = 4 | 5; // 4x4 or 5x5 boxes
export type DotsBoxesMode = 'ai' | 'pvp';
export type DotsBoxesOwner = 1 | 2;

export interface DotsBoxesProgress {
  size: DotsBoxesSize;
  mode: DotsBoxesMode;
  hEdges: number[][]; // (size+1) x size: 0 = empty, 1 or 2 = owner
  vEdges: number[][]; // size x (size+1): 0 = empty, 1 or 2 = owner
  boxes: number[][]; // size x size: 0 = empty, 1 or 2 = owner
  currentPlayer: DotsBoxesOwner;
  scores: [number, number];
  gameOver: boolean;
}

export interface DotsBoxesStats {
  totalWins: number;
  totalGames: number;
  pvpGames: number;
}

/* ---------- Easter Egg Catch ---------- */
export interface EggCatchStats {
  bestScore: number;
  bestLevel: number;
  totalCaught: number;
}

/* ---------- Word Nest (7-Letter Hex Hive Daily) ---------- */
export interface WordNestPuzzle {
  id: string;
  center: string;
  outer: [string, string, string, string, string, string];
  words: string[];
  pangrams: string[];
}

export interface WordNestProgress {
  puzzleKey: string;
  puzzleId: string;
  foundWords: string[];
  score: number;
  completed: boolean;
  isDaily: boolean;
  dateKey?: string;
}

export interface WordNestStats extends StreakStats {
  totalPlayed: number;
  totalCompleted: number;
  bestScore: number;
  totalWordsFound: number;
}

/* ---------- Color Sort (Botanical Tubes) ---------- */
export type ColorSortColorId = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface ColorSortProgress {
  level: number;
  tubes: ColorSortColorId[][];
  capacity: number;
  moves: number;
  history: ColorSortColorId[][][];
  extraTubeUsed: boolean;
  won: boolean;
}

export interface ColorSortStats {
  bestLevel: number;
  totalCleared: number;
  totalMoves: number;
}

/* ---------- Ludo (Pass-and-Play & AI) ---------- */
export type LudoMode = 'ai' | 'pvp2' | 'pvp3' | 'pvp4';
export type LudoColorId = 0 | 1 | 2 | 3; // 0=sage, 1=terracotta, 2=amber, 3=slate

export interface LudoProgress {
  mode: LudoMode;
  // Each player has 4 tokens: -1 = yard, 0..50 = track steps from own start, 51..56 = home lane, 57 = finished
  tokens: [number[], number[], number[], number[]];
  activePlayers: LudoColorId[];
  currentTurnIdx: number;
  dice: number | null;
  phase: 'roll' | 'move' | 'over';
  consecutiveSixes: number;
  winner: LudoColorId | null;
}

export interface LudoStats {
  totalGames: number;
  totalWinsVsAi: number;
  pvpGames: number;
}
