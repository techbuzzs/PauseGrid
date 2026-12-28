import { WORDIE_TARGETS, WORDIE_VALID_SET } from '../data/wordieWords';
import type { WordieLetterState } from '../types/game';
import { daysSinceEpoch, hashString } from './date';

export function getDailyWordieTarget(dateKey: string): string {
  const day = daysSinceEpoch(dateKey);
  const offset = hashString('pausegrid-wordie-v1') % WORDIE_TARGETS.length;
  const idx = ((day + offset) % WORDIE_TARGETS.length + WORDIE_TARGETS.length) % WORDIE_TARGETS.length;
  return WORDIE_TARGETS[idx];
}

export function getPracticeWordieTarget(seed: number = Date.now()): string {
  const idx = Math.abs(Math.floor(seed * 2654435761)) % WORDIE_TARGETS.length;
  return WORDIE_TARGETS[idx];
}

export function isValidWordieGuess(guess: string): boolean {
  const upper = guess.toUpperCase();
  return upper.length === 5 && WORDIE_VALID_SET.has(upper);
}

/**
 * Evaluates a 5-letter guess against the target using standard duplicate-safe Wordle rules:
 * 1. Exact matches get 'correct' first.
 * 2. Remaining target letters are counted; misplaced matches get 'present' up to remaining count.
 * 3. Everything else gets 'absent'.
 */
export function evaluateWordieGuess(guess: string, target: string): WordieLetterState[] {
  const g = guess.toUpperCase();
  const t = target.toUpperCase();
  const res: WordieLetterState[] = Array<WordieLetterState>(5).fill('absent');
  const remaining: Record<string, number> = {};

  for (let i = 0; i < 5; i++) {
    if (g[i] === t[i]) {
      res[i] = 'correct';
    } else {
      remaining[t[i]] = (remaining[t[i]] ?? 0) + 1;
    }
  }

  for (let i = 0; i < 5; i++) {
    if (res[i] === 'correct') continue;
    const ch = g[i];
    if ((remaining[ch] ?? 0) > 0) {
      res[i] = 'present';
      remaining[ch] -= 1;
    }
  }

  return res;
}

export function getWordieKeyStates(
  guesses: string[],
  target: string
): Record<string, WordieLetterState> {
  const map: Record<string, WordieLetterState> = {};
  const rank: Record<WordieLetterState, number> = {
    empty: 0,
    absent: 1,
    present: 2,
    correct: 3,
  };

  for (const guess of guesses) {
    const evals = evaluateWordieGuess(guess, target);
    for (let i = 0; i < 5; i++) {
      const ch = guess[i].toUpperCase();
      const nextState = evals[i];
      const prev = map[ch] ?? 'empty';
      if (rank[nextState] > rank[prev]) {
        map[ch] = nextState;
      }
    }
  }
  return map;
}

export function buildWordieShareText(
  guesses: string[],
  target: string,
  won: boolean,
  label: string
): string {
  const score = won ? `${guesses.length}/6` : 'X/6';
  const rows = guesses.map((g) =>
    evaluateWordieGuess(g, target)
      .map((s) => (s === 'correct' ? '🟩' : s === 'present' ? '🟨' : '⬜'))
      .join('')
  );
  return `PauseGrid Wordie (${label}) ${score}\n${rows.join('\n')}`;
}
