import type {
  AppSettings,
  BlockPuzzleProgress,
  BlockPuzzleStats,
  BubbleShooterProgress,
  BubbleShooterStats,
  CopterStats,
  CrosswordProgress,
  CrosswordStats,
  DotsBoxesProgress,
  DotsBoxesStats,
  EggCatchStats,
  Game2048Progress,
  Game2048Stats,
  Grid2048Size,
  MemoryMatchProgress,
  MemoryMatchSize,
  MemoryMatchStats,
  MinesweeperDifficulty,
  MinesweeperProgress,
  MinesweeperStats,
  NonogramProgress,
  NonogramSize,
  NonogramStats,
  SolitaireProgress,
  SolitaireStats,
  StreakStats,
  SudokuDifficulty,
  SudokuProgress,
  SudokuStats,
  WordSearchProgress,
  WordSearchStats,
  ColorSortProgress,
  ColorSortStats,
  LudoProgress,
  LudoStats,
  WordNestProgress,
  WordNestStats,
  WordieProgress,
  WordieStats,
} from '../types/game';
import { getPreviousDateKey, getTodayKey } from './date';

const KEYS = {
  settings: 'pausegrid:settings:v1',
  crosswordProgressPrefix: 'pausegrid:cw:prog:',
  crosswordStats: 'pausegrid:cw:stats:v1',
  sudokuProgressPrefix: 'pausegrid:su:prog:',
  sudokuStats: 'pausegrid:su:stats:v1',
  hubDailyDates: 'pausegrid:hub:daily:v1',
  blockProgress: 'pausegrid:block:prog:v1',
  blockStats: 'pausegrid:block:stats:v1',
  bubbleProgress: 'pausegrid:bubble:prog:v1',
  bubbleStats: 'pausegrid:bubble:stats:v1',
  game2048Progress: 'pausegrid:2048:prog:v1',
  game2048Progress5: 'pausegrid:2048:5x5:prog:v1',
  game2048Stats: 'pausegrid:2048:stats:v1',
  wordSearchProgressPrefix: 'pausegrid:ws:prog:',
  wordSearchStats: 'pausegrid:ws:stats:v1',
  nonogramProgressPrefix: 'pausegrid:ng:prog:',
  nonogramStats: 'pausegrid:ng:stats:v1',
  minesweeperProgress: 'pausegrid:ms:prog:v1',
  minesweeperStats: 'pausegrid:ms:stats:v1',
  memoryMatchProgress: 'pausegrid:mm:prog:v1',
  memoryMatchStats: 'pausegrid:mm:stats:v1',
  solitaireProgress: 'pausegrid:sol:prog:v1',
  solitaireStats: 'pausegrid:sol:stats:v1',
  copterStats: 'pausegrid:copter:stats:v1',
  wordieProgressPrefix: 'pausegrid:wordie:prog:',
  wordieStats: 'pausegrid:wordie:stats:v1',
  dotsBoxesProgress: 'pausegrid:db:prog:v1',
  dotsBoxesStats: 'pausegrid:db:stats:v1',
  eggCatchStats: 'pausegrid:egg:stats:v1',
  wordNestProgressPrefix: 'pausegrid:wn:prog:',
  wordNestStats: 'pausegrid:wn:stats:v1',
  colorSortProgress: 'pausegrid:cs:prog:v1',
  colorSortStats: 'pausegrid:cs:stats:v1',
  ludoProgress: 'pausegrid:ludo:prog:v1',
  ludoStats: 'pausegrid:ludo:stats:v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

function updateStreak(stats: StreakStats, dateKey: string): StreakStats {
  if (stats.completedDates.includes(dateKey)) {
    return stats;
  }
  const completedDates = [...stats.completedDates, dateKey].sort();
  const prev = getPreviousDateKey(dateKey);
  let currentStreak = 1;
  if (stats.lastCompletedDate === prev || completedDates.includes(prev)) {
    let count = 0;
    let cursor = dateKey;
    const set = new Set(completedDates);
    while (set.has(cursor)) {
      count++;
      cursor = getPreviousDateKey(cursor);
    }
    currentStreak = count;
  }
  const bestStreak = Math.max(stats.bestStreak, currentStreak);
  const lastCompletedDate =
    !stats.lastCompletedDate || dateKey > stats.lastCompletedDate ? dateKey : stats.lastCompletedDate;
  return {
    currentStreak,
    bestStreak,
    lastCompletedDate,
    completedDates,
  };
}

/**
 * Returns active streak count relative to today.
 * Includes a gentle 1-day-per-week Streak Freeze so a single missed day won't wipe momentum!
 */
export function getActiveStreak(
  stats: StreakStats,
  todayKey: string = getTodayKey(),
  allowFreeze = false
): number {
  const set = new Set(stats.completedDates);
  let start = todayKey;
  if (!set.has(start)) {
    start = getPreviousDateKey(todayKey);
    if (!set.has(start)) {
      if (!allowFreeze) return 0;
      const twoDaysAgo = getPreviousDateKey(start);
      if (!set.has(twoDaysAgo)) return 0;
      start = twoDaysAgo;
    }
  }
  let count = 0;
  let cursor = start;
  let freezesLeft = allowFreeze ? 1 : 0;
  while (true) {
    if (set.has(cursor)) {
      count++;
      cursor = getPreviousDateKey(cursor);
      continue;
    }
    if (freezesLeft > 0) {
      const earlier = getPreviousDateKey(cursor);
      if (set.has(earlier)) {
        freezesLeft -= 1;
        cursor = earlier;
        continue;
      }
    }
    break;
  }
  return count;
}

/* ---------- Settings ---------- */
export function loadSettings(): AppSettings {
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return readJson<AppSettings>(KEYS.settings, {
    theme: prefersDark ? 'dark' : 'light',
    audioEnabled: true,
    hapticsEnabled: true,
    colorblindSymbols: true,
    sudokuRelaxed: false,
    reminderEnabled: false,
    reminderTime: '20:00',
  });
}

export function saveSettings(settings: AppSettings): void {
  writeJson(KEYS.settings, settings);
}

/* ---------- Crossword ---------- */
export function loadCrosswordProgress(puzzleId: string): CrosswordProgress | null {
  return readJson<CrosswordProgress | null>(`${KEYS.crosswordProgressPrefix}${puzzleId}`, null);
}

export function saveCrosswordProgress(progress: CrosswordProgress): void {
  writeJson(`${KEYS.crosswordProgressPrefix}${progress.puzzleId}`, progress);
}

export function loadCrosswordStats(): CrosswordStats {
  return readJson<CrosswordStats>(KEYS.crosswordStats, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    totalSolved: 0,
    bestTimeSeconds: null,
  });
}

export function recordCrosswordWin(
  elapsedSeconds: number,
  isDaily: boolean,
  dateKey: string = getTodayKey()
): CrosswordStats {
  const prev = loadCrosswordStats();
  const baseStreak = isDaily ? updateStreak(prev, dateKey) : prev;
  const bestTimeSeconds =
    prev.bestTimeSeconds === null ? elapsedSeconds : Math.min(prev.bestTimeSeconds, elapsedSeconds);
  const next: CrosswordStats = {
    ...baseStreak,
    totalSolved: prev.totalSolved + 1,
    bestTimeSeconds,
  };
  writeJson(KEYS.crosswordStats, next);
  if (isDaily) recordHubDailyActivity(dateKey);
  return next;
}

/* ---------- Sudoku ---------- */
export function sudokuProgressKey(dateKey: string, difficulty: SudokuDifficulty): string {
  return `${KEYS.sudokuProgressPrefix}${dateKey}:${difficulty}`;
}

export function loadSudokuProgress(dateKey: string, difficulty: SudokuDifficulty): SudokuProgress | null {
  return readJson<SudokuProgress | null>(sudokuProgressKey(dateKey, difficulty), null);
}

export function saveSudokuProgress(progress: SudokuProgress): void {
  writeJson(sudokuProgressKey(progress.dateKey, progress.difficulty), progress);
}

export function loadSudokuStats(): SudokuStats {
  return readJson<SudokuStats>(KEYS.sudokuStats, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    totalSolved: 0,
    bestTimes: {},
  });
}

export function recordSudokuWin(
  difficulty: SudokuDifficulty,
  elapsedSeconds: number,
  dateKey: string = getTodayKey(),
  isDaily: boolean = true
): SudokuStats {
  const prev = loadSudokuStats();
  const baseStreak = isDaily ? updateStreak(prev, dateKey) : prev;
  const prevBest = prev.bestTimes[difficulty];
  const bestTimes: Partial<Record<SudokuDifficulty, number>> = {
    ...prev.bestTimes,
    [difficulty]: prevBest === undefined ? elapsedSeconds : Math.min(prevBest, elapsedSeconds),
  };
  const next: SudokuStats = {
    ...baseStreak,
    totalSolved: prev.totalSolved + 1,
    bestTimes,
  };
  writeJson(KEYS.sudokuStats, next);
  if (isDaily) recordHubDailyActivity(dateKey);
  return next;
}

/* ---------- Block Puzzle (Wave 2) ---------- */
export function loadBlockProgress(): BlockPuzzleProgress | null {
  return readJson<BlockPuzzleProgress | null>(KEYS.blockProgress, null);
}

export function saveBlockProgress(progress: BlockPuzzleProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.blockProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.blockProgress, progress);
}

export function loadBlockStats(): BlockPuzzleStats {
  return readJson<BlockPuzzleStats>(KEYS.blockStats, {
    bestScore: 0,
    totalGames: 0,
    totalLinesCleared: 0,
  });
}

export function recordBlockScore(score: number, linesClearedAdded: number, finishedGame: boolean): BlockPuzzleStats {
  const prev = loadBlockStats();
  const next: BlockPuzzleStats = {
    bestScore: Math.max(prev.bestScore, score),
    totalGames: prev.totalGames + (finishedGame ? 1 : 0),
    totalLinesCleared: prev.totalLinesCleared + linesClearedAdded,
  };
  writeJson(KEYS.blockStats, next);
  return next;
}

/* ---------- Bubble Shooter (Wave 2) ---------- */
export function loadBubbleProgress(): BubbleShooterProgress | null {
  return readJson<BubbleShooterProgress | null>(KEYS.bubbleProgress, null);
}

export function saveBubbleProgress(progress: BubbleShooterProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.bubbleProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.bubbleProgress, progress);
}

export function loadBubbleStats(): BubbleShooterStats {
  return readJson<BubbleShooterStats>(KEYS.bubbleStats, {
    bestScore: 0,
    bestLevel: 1,
    totalPopped: 0,
  });
}

export function recordBubbleStats(score: number, level: number, poppedAdded: number): BubbleShooterStats {
  const prev = loadBubbleStats();
  const next: BubbleShooterStats = {
    bestScore: Math.max(prev.bestScore, score),
    bestLevel: Math.max(prev.bestLevel, level),
    totalPopped: prev.totalPopped + poppedAdded,
  };
  writeJson(KEYS.bubbleStats, next);
  return next;
}

/* ---------- 2048 (Wave 3 + 5x5 Zen) ---------- */
export function load2048Progress(size: Grid2048Size = 4): Game2048Progress | null {
  const key = size === 5 ? KEYS.game2048Progress5 : KEYS.game2048Progress;
  return readJson<Game2048Progress | null>(key, null);
}

export function save2048Progress(progress: Game2048Progress | null, size: Grid2048Size = 4): void {
  const key = size === 5 ? KEYS.game2048Progress5 : KEYS.game2048Progress;
  if (progress === null) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(key, progress);
}

export function load2048Stats(): Game2048Stats {
  return readJson<Game2048Stats>(KEYS.game2048Stats, {
    bestScore: 0,
    highestTile: 0,
    totalWins: 0,
    bestScore5x5: 0,
  });
}

export function record2048Stats(
  score: number,
  highestTile: number,
  reached2048Now: boolean,
  size: Grid2048Size = 4
): Game2048Stats {
  const prev = load2048Stats();
  const next: Game2048Stats = {
    bestScore: size === 4 ? Math.max(prev.bestScore, score) : prev.bestScore,
    bestScore5x5: size === 5 ? Math.max(prev.bestScore5x5 ?? 0, score) : prev.bestScore5x5 ?? 0,
    highestTile: Math.max(prev.highestTile, highestTile),
    totalWins: prev.totalWins + (reached2048Now ? 1 : 0),
  };
  writeJson(KEYS.game2048Stats, next);
  return next;
}

/* ---------- Word Search (Wave 3) ---------- */
export function loadWordSearchProgress(puzzleKey: string): WordSearchProgress | null {
  return readJson<WordSearchProgress | null>(`${KEYS.wordSearchProgressPrefix}${puzzleKey}`, null);
}

export function saveWordSearchProgress(progress: WordSearchProgress): void {
  writeJson(`${KEYS.wordSearchProgressPrefix}${progress.puzzleKey}`, progress);
}

export function loadWordSearchStats(): WordSearchStats {
  return readJson<WordSearchStats>(KEYS.wordSearchStats, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    totalSolved: 0,
    bestTimeSeconds: null,
  });
}

export function recordWordSearchWin(
  elapsedSeconds: number,
  isDaily: boolean,
  dateKey: string = getTodayKey()
): WordSearchStats {
  const prev = loadWordSearchStats();
  const baseStreak = isDaily ? updateStreak(prev, dateKey) : prev;
  const bestTimeSeconds =
    prev.bestTimeSeconds === null ? elapsedSeconds : Math.min(prev.bestTimeSeconds, elapsedSeconds);
  const next: WordSearchStats = {
    ...baseStreak,
    totalSolved: prev.totalSolved + 1,
    bestTimeSeconds,
  };
  writeJson(KEYS.wordSearchStats, next);
  if (isDaily) recordHubDailyActivity(dateKey);
  return next;
}

/* ---------- Nonogram (Wave 4) ---------- */
export function loadNonogramProgress(puzzleKey: string): NonogramProgress | null {
  return readJson<NonogramProgress | null>(`${KEYS.nonogramProgressPrefix}${puzzleKey}`, null);
}

export function saveNonogramProgress(progress: NonogramProgress): void {
  writeJson(`${KEYS.nonogramProgressPrefix}${progress.puzzleKey}`, progress);
}

export function loadNonogramStats(): NonogramStats {
  return readJson<NonogramStats>(KEYS.nonogramStats, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    totalSolved: 0,
    bestTimes: {},
  });
}

export function recordNonogramWin(
  size: NonogramSize,
  elapsedSeconds: number,
  isDaily: boolean,
  dateKey: string = getTodayKey()
): NonogramStats {
  const prev = loadNonogramStats();
  const baseStreak = isDaily ? updateStreak(prev, dateKey) : prev;
  const prevBest = prev.bestTimes[size];
  const next: NonogramStats = {
    ...baseStreak,
    totalSolved: prev.totalSolved + 1,
    bestTimes: {
      ...prev.bestTimes,
      [size]: prevBest === undefined ? elapsedSeconds : Math.min(prevBest, elapsedSeconds),
    },
  };
  writeJson(KEYS.nonogramStats, next);
  if (isDaily) recordHubDailyActivity(dateKey);
  return next;
}

/* ---------- Minesweeper (Wave 4) ---------- */
export function loadMinesweeperProgress(): MinesweeperProgress | null {
  return readJson<MinesweeperProgress | null>(KEYS.minesweeperProgress, null);
}

export function saveMinesweeperProgress(progress: MinesweeperProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.minesweeperProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.minesweeperProgress, progress);
}

export function loadMinesweeperStats(): MinesweeperStats {
  return readJson<MinesweeperStats>(KEYS.minesweeperStats, {
    totalWins: 0,
    totalGames: 0,
    bestTimes: {},
  });
}

export function recordMinesweeperResult(
  difficulty: MinesweeperDifficulty,
  won: boolean,
  elapsedSeconds: number
): MinesweeperStats {
  const prev = loadMinesweeperStats();
  const prevBest = prev.bestTimes[difficulty];
  const next: MinesweeperStats = {
    totalWins: prev.totalWins + (won ? 1 : 0),
    totalGames: prev.totalGames + 1,
    bestTimes: won
      ? {
          ...prev.bestTimes,
          [difficulty]: prevBest === undefined ? elapsedSeconds : Math.min(prevBest, elapsedSeconds),
        }
      : prev.bestTimes,
  };
  writeJson(KEYS.minesweeperStats, next);
  return next;
}

/* ---------- Memory Match (Wave 5) ---------- */
export function loadMemoryMatchProgress(): MemoryMatchProgress | null {
  return readJson<MemoryMatchProgress | null>(KEYS.memoryMatchProgress, null);
}

export function saveMemoryMatchProgress(progress: MemoryMatchProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.memoryMatchProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.memoryMatchProgress, progress);
}

export function loadMemoryMatchStats(): MemoryMatchStats {
  return readJson<MemoryMatchStats>(KEYS.memoryMatchStats, {
    totalWins: 0,
    bestMoves: {},
    bestTimes: {},
  });
}

export function recordMemoryMatchWin(
  size: MemoryMatchSize,
  moves: number,
  elapsedSeconds: number
): MemoryMatchStats {
  const prev = loadMemoryMatchStats();
  const prevMoves = prev.bestMoves[size];
  const prevTime = prev.bestTimes[size];
  const next: MemoryMatchStats = {
    totalWins: prev.totalWins + 1,
    bestMoves: {
      ...prev.bestMoves,
      [size]: prevMoves === undefined ? moves : Math.min(prevMoves, moves),
    },
    bestTimes: {
      ...prev.bestTimes,
      [size]: prevTime === undefined ? elapsedSeconds : Math.min(prevTime, elapsedSeconds),
    },
  };
  writeJson(KEYS.memoryMatchStats, next);
  return next;
}

/* ---------- Klondike Solitaire (Wave 5) ---------- */
export function loadSolitaireProgress(): SolitaireProgress | null {
  return readJson<SolitaireProgress | null>(KEYS.solitaireProgress, null);
}

export function saveSolitaireProgress(progress: SolitaireProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.solitaireProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.solitaireProgress, progress);
}

export function loadSolitaireStats(): SolitaireStats {
  return readJson<SolitaireStats>(KEYS.solitaireStats, {
    totalWins: 0,
    totalGames: 0,
    bestScore: 0,
    bestTimeSeconds: null,
  });
}

export function recordSolitaireResult(
  won: boolean,
  score: number,
  elapsedSeconds: number
): SolitaireStats {
  const prev = loadSolitaireStats();
  const next: SolitaireStats = {
    totalWins: prev.totalWins + (won ? 1 : 0),
    totalGames: prev.totalGames + 1,
    bestScore: Math.max(prev.bestScore, score),
    bestTimeSeconds: won
      ? prev.bestTimeSeconds === null
        ? elapsedSeconds
        : Math.min(prev.bestTimeSeconds, elapsedSeconds)
      : prev.bestTimeSeconds,
  };
  writeJson(KEYS.solitaireStats, next);
  return next;
}

/* ---------- Copter ---------- */
export function loadCopterStats(): CopterStats {
  return readJson<CopterStats>(KEYS.copterStats, {
    bestScore: 0,
    totalFlights: 0,
    totalDistance: 0,
  });
}

export function recordCopterResult(distance: number): CopterStats {
  const prev = loadCopterStats();
  const next: CopterStats = {
    bestScore: Math.max(prev.bestScore, distance),
    totalFlights: prev.totalFlights + 1,
    totalDistance: prev.totalDistance + distance,
  };
  writeJson(KEYS.copterStats, next);
  return next;
}

/* ---------- Wordie (5-letter Daily Word) ---------- */
export function loadWordieProgress(puzzleKey: string): WordieProgress | null {
  return readJson<WordieProgress | null>(`${KEYS.wordieProgressPrefix}${puzzleKey}`, null);
}

export function saveWordieProgress(progress: WordieProgress): void {
  writeJson(`${KEYS.wordieProgressPrefix}${progress.puzzleKey}`, progress);
}

export function loadWordieStats(): WordieStats {
  return readJson<WordieStats>(KEYS.wordieStats, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    totalPlayed: 0,
    totalWins: 0,
    distribution: [0, 0, 0, 0, 0, 0],
  });
}

export function recordWordieResult(
  won: boolean,
  guessCount: number,
  isDaily: boolean,
  dateKey: string = getTodayKey()
): WordieStats {
  const prev = loadWordieStats();
  const baseStreak = isDaily && won ? updateStreak(prev, dateKey) : prev;
  const distribution: [number, number, number, number, number, number] = [...prev.distribution];
  if (won && guessCount >= 1 && guessCount <= 6) {
    distribution[guessCount - 1] += 1;
  }
  const next: WordieStats = {
    ...baseStreak,
    totalPlayed: prev.totalPlayed + 1,
    totalWins: prev.totalWins + (won ? 1 : 0),
    distribution,
  };
  writeJson(KEYS.wordieStats, next);
  if (isDaily && won) recordHubDailyActivity(dateKey);
  return next;
}

/* ---------- Dots & Boxes ---------- */
export function loadDotsBoxesProgress(): DotsBoxesProgress | null {
  return readJson<DotsBoxesProgress | null>(KEYS.dotsBoxesProgress, null);
}

export function saveDotsBoxesProgress(progress: DotsBoxesProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.dotsBoxesProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.dotsBoxesProgress, progress);
}

export function loadDotsBoxesStats(): DotsBoxesStats {
  return readJson<DotsBoxesStats>(KEYS.dotsBoxesStats, {
    totalWins: 0,
    totalGames: 0,
    pvpGames: 0,
  });
}

export function recordDotsBoxesResult(wonVsAi: boolean, isPvp: boolean): DotsBoxesStats {
  const prev = loadDotsBoxesStats();
  const next: DotsBoxesStats = {
    totalWins: prev.totalWins + (wonVsAi ? 1 : 0),
    totalGames: prev.totalGames + 1,
    pvpGames: prev.pvpGames + (isPvp ? 1 : 0),
  };
  writeJson(KEYS.dotsBoxesStats, next);
  return next;
}

/* ---------- Easter Egg Catch ---------- */
export function loadEggCatchStats(): EggCatchStats {
  return readJson<EggCatchStats>(KEYS.eggCatchStats, {
    bestScore: 0,
    bestLevel: 1,
    totalCaught: 0,
  });
}

export function recordEggCatchResult(
  score: number,
  level: number,
  caughtAdded: number
): EggCatchStats {
  const prev = loadEggCatchStats();
  const next: EggCatchStats = {
    bestScore: Math.max(prev.bestScore, score),
    bestLevel: Math.max(prev.bestLevel, level),
    totalCaught: prev.totalCaught + caughtAdded,
  };
  writeJson(KEYS.eggCatchStats, next);
  return next;
}

/* ---------- Combined Hub Streak & Heatmap ---------- */
function recordHubDailyActivity(dateKey: string): void {
  const prev = readJson<StreakStats>(KEYS.hubDailyDates, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
  });
  const next = updateStreak(prev, dateKey);
  writeJson(KEYS.hubDailyDates, next);
}

export function loadCombinedStreak(todayKey: string = getTodayKey()): {
  current: number;
  best: number;
  freezeActive: boolean;
} {
  const hub = readJson<StreakStats>(KEYS.hubDailyDates, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
  });
  const cw = loadCrosswordStats();
  const su = loadSudokuStats();
  const ws = loadWordSearchStats();
  const ng = loadNonogramStats();
  const wd = loadWordieStats();
  const wn = loadWordNestStats();
  const mergedDates = Array.from(
    new Set([
      ...hub.completedDates,
      ...cw.completedDates,
      ...su.completedDates,
      ...ws.completedDates,
      ...ng.completedDates,
      ...wd.completedDates,
      ...wn.completedDates,
    ])
  ).sort();
  const merged: StreakStats = {
    currentStreak: hub.currentStreak,
    bestStreak: Math.max(
      hub.bestStreak,
      cw.bestStreak,
      su.bestStreak,
      ws.bestStreak,
      ng.bestStreak,
      wd.bestStreak,
      wn.bestStreak
    ),
    lastCompletedDate: mergedDates.length ? mergedDates[mergedDates.length - 1] : null,
    completedDates: mergedDates,
  };
  const strict = getActiveStreak(merged, todayKey, false);
  const withFreeze = getActiveStreak(merged, todayKey, true);
  return {
    current: withFreeze,
    best: Math.max(merged.bestStreak, withFreeze),
    freezeActive: withFreeze > strict,
  };
}

/** Returns count (0..6) of daily games completed on each dateKey for the 28-day heatmap. */
export function getDailyCompletionCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  const lists = [
    loadCrosswordStats().completedDates,
    loadSudokuStats().completedDates,
    loadWordSearchStats().completedDates,
    loadNonogramStats().completedDates,
    loadWordieStats().completedDates,
    loadWordNestStats().completedDates,
  ];
  for (const list of lists) {
    for (const d of list) {
      counts[d] = (counts[d] ?? 0) + 1;
    }
  }
  return counts;
}

/* ---------- Backup / Restore / Reset ---------- */
export function exportAllDataJson(): string {
  const data: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('pausegrid:')) {
        const val = localStorage.getItem(key);
        if (val !== null) data[key] = val;
      }
    }
  } catch {
    // Ignore
  }
  return JSON.stringify(
    {
      app: 'PauseGrid',
      version: '5.0.0',
      exportedAt: new Date().toISOString(),
      data,
    },
    null,
    2
  );
}

export function importAllDataJson(raw: string): { ok: boolean; count: number; error?: string } {
  try {
    const parsed = JSON.parse(raw) as { app?: string; data?: Record<string, unknown> };
    if (!parsed || parsed.app !== 'PauseGrid' || typeof parsed.data !== 'object' || !parsed.data) {
      return { ok: false, count: 0, error: 'Invalid PauseGrid backup file' };
    }
    let count = 0;
    for (const [k, v] of Object.entries(parsed.data)) {
      if (k.startsWith('pausegrid:') && typeof v === 'string') {
        localStorage.setItem(k, v);
        count++;
      }
    }
    return { ok: true, count };
  } catch {
    return { ok: false, count: 0, error: 'Could not read backup JSON' };
  }
}

export function resetAllGameData(): void {
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('pausegrid:') && key !== KEYS.settings) {
        keysToRemove.push(key);
      }
    }
    for (const key of keysToRemove) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore
  }
}

/* ---------- Word Nest (Daily #6) ---------- */
export function loadWordNestProgress(puzzleKey: string): WordNestProgress | null {
  return readJson<WordNestProgress | null>(`${KEYS.wordNestProgressPrefix}${puzzleKey}`, null);
}

export function saveWordNestProgress(progress: WordNestProgress): void {
  writeJson(`${KEYS.wordNestProgressPrefix}${progress.puzzleKey}`, progress);
}

export function loadWordNestStats(): WordNestStats {
  return readJson<WordNestStats>(KEYS.wordNestStats, {
    currentStreak: 0,
    bestStreak: 0,
    lastCompletedDate: null,
    completedDates: [],
    totalPlayed: 0,
    totalCompleted: 0,
    bestScore: 0,
    totalWordsFound: 0,
  });
}

export function recordWordNestScore(
  score: number,
  wordsAdded: number,
  markDailyDone: boolean,
  isDaily: boolean,
  dateKey: string = getTodayKey()
): WordNestStats {
  const prev = loadWordNestStats();
  const baseStreak = isDaily && markDailyDone ? updateStreak(prev, dateKey) : prev;
  const newlyCompleted = markDailyDone && !prev.completedDates.includes(dateKey);
  const next: WordNestStats = {
    ...baseStreak,
    totalPlayed: prev.totalPlayed + (prev.totalWordsFound === 0 && wordsAdded > 0 ? 1 : 0),
    totalCompleted: prev.totalCompleted + (newlyCompleted ? 1 : 0),
    bestScore: Math.max(prev.bestScore, score),
    totalWordsFound: prev.totalWordsFound + wordsAdded,
  };
  writeJson(KEYS.wordNestStats, next);
  if (isDaily && markDailyDone) recordHubDailyActivity(dateKey);
  return next;
}

/* ---------- Color Sort ---------- */
export function loadColorSortProgress(): ColorSortProgress | null {
  return readJson<ColorSortProgress | null>(KEYS.colorSortProgress, null);
}

export function saveColorSortProgress(progress: ColorSortProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.colorSortProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.colorSortProgress, progress);
}

export function loadColorSortStats(): ColorSortStats {
  return readJson<ColorSortStats>(KEYS.colorSortStats, {
    bestLevel: 1,
    totalCleared: 0,
    totalMoves: 0,
  });
}

export function recordColorSortClear(level: number, moves: number): ColorSortStats {
  const prev = loadColorSortStats();
  const next: ColorSortStats = {
    bestLevel: Math.max(prev.bestLevel, level + 1),
    totalCleared: prev.totalCleared + 1,
    totalMoves: prev.totalMoves + moves,
  };
  writeJson(KEYS.colorSortStats, next);
  return next;
}

/* ---------- Ludo ---------- */
export function loadLudoProgress(): LudoProgress | null {
  return readJson<LudoProgress | null>(KEYS.ludoProgress, null);
}

export function saveLudoProgress(progress: LudoProgress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.ludoProgress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.ludoProgress, progress);
}

export function loadLudoStats(): LudoStats {
  return readJson<LudoStats>(KEYS.ludoStats, {
    totalGames: 0,
    totalWinsVsAi: 0,
    pvpGames: 0,
  });
}

export function recordLudoResult(wonVsAi: boolean, isPvp: boolean): LudoStats {
  const prev = loadLudoStats();
  const next: LudoStats = {
    totalGames: prev.totalGames + 1,
    totalWinsVsAi: prev.totalWinsVsAi + (wonVsAi ? 1 : 0),
    pvpGames: prev.pvpGames + (isPvp ? 1 : 0),
  };
  writeJson(KEYS.ludoStats, next);
  return next;
}
