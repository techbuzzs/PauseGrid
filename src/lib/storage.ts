import type {
  AppSettings,
  BlockPuzzleProgress,
  BlockPuzzleStats,
  BubbleShooterProgress,
  BubbleShooterStats,
  CrosswordProgress,
  CrosswordStats,
  Game2048Progress,
  Game2048Stats,
  StreakStats,
  SudokuDifficulty,
  SudokuProgress,
  SudokuStats,
  WordSearchProgress,
  WordSearchStats,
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
  game2048Stats: 'pausegrid:2048:stats:v1',
  wordSearchProgressPrefix: 'pausegrid:ws:prog:',
  wordSearchStats: 'pausegrid:ws:stats:v1',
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
    currentStreak = stats.lastCompletedDate === prev ? stats.currentStreak + 1 : 1;
    // Recompute accurately walking backward from dateKey so out-of-order archive doesn't lie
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

/** Returns active streak count relative to today (kept alive if yesterday was completed). */
export function getActiveStreak(stats: StreakStats, todayKey: string = getTodayKey()): number {
  const set = new Set(stats.completedDates);
  const start = set.has(todayKey) ? todayKey : getPreviousDateKey(todayKey);
  if (!set.has(start)) return 0;
  let count = 0;
  let cursor = start;
  while (set.has(cursor)) {
    count++;
    cursor = getPreviousDateKey(cursor);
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
  if (isDaily) {
    recordHubDailyActivity(dateKey);
  }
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
  if (isDaily) {
    recordHubDailyActivity(dateKey);
  }
  return next;
}

/* ---------- Combined Hub Streak ---------- */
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
  const mergedDates = Array.from(
    new Set([...hub.completedDates, ...cw.completedDates, ...su.completedDates, ...ws.completedDates])
  ).sort();
  const merged: StreakStats = {
    currentStreak: hub.currentStreak,
    bestStreak: Math.max(hub.bestStreak, cw.bestStreak, su.bestStreak, ws.bestStreak),
    lastCompletedDate: mergedDates.length ? mergedDates[mergedDates.length - 1] : null,
    completedDates: mergedDates,
  };
  return {
    current: getActiveStreak(merged, todayKey),
    best: merged.bestStreak,
  };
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

/* ---------- 2048 (Wave 3) ---------- */
export function load2048Progress(): Game2048Progress | null {
  return readJson<Game2048Progress | null>(KEYS.game2048Progress, null);
}

export function save2048Progress(progress: Game2048Progress | null): void {
  if (progress === null) {
    try {
      localStorage.removeItem(KEYS.game2048Progress);
    } catch {
      // Ignore
    }
    return;
  }
  writeJson(KEYS.game2048Progress, progress);
}

export function load2048Stats(): Game2048Stats {
  return readJson<Game2048Stats>(KEYS.game2048Stats, {
    bestScore: 0,
    highestTile: 0,
    totalWins: 0,
  });
}

export function record2048Stats(score: number, highestTile: number, reached2048Now: boolean): Game2048Stats {
  const prev = load2048Stats();
  const next: Game2048Stats = {
    bestScore: Math.max(prev.bestScore, score),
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
  if (isDaily) {
    recordHubDailyActivity(dateKey);
  }
  return next;
}

/** Clears all saved game progress, streaks, and high scores while preserving theme/audio/haptics settings. */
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
    // Ignore storage access errors
  }
}



