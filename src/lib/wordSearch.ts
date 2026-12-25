import type { WordSearchPlacedWord, WordSearchPuzzle, WordSearchTheme } from '../types/game';
import { createSeededRng, daysSinceEpoch, hashString, shuffleWithRng } from './date';

export const WS_SIZE = 8;

export const WORD_SEARCH_THEMES: WordSearchTheme[] = [
  { id: 'morning-brew', title: 'Morning Brew', words: ['COFFEE', 'LATTE', 'STEAM', 'MUG', 'TOAST', 'HONEY'] },
  { id: 'garden-calm', title: 'Garden Calm', words: ['PETAL', 'FERN', 'MOSS', 'BLOOM', 'SAGE', 'SEED'] },
  { id: 'coastal-air', title: 'Coastal Air', words: ['SHORE', 'SHELL', 'TIDE', 'WAVE', 'SAND', 'COVE'] },
  { id: 'cozy-home', title: 'Cozy Home', words: ['QUILT', 'LAMP', 'SOFA', 'BOOK', 'RUG', 'TEA'] },
  { id: 'night-sky', title: 'Night Sky', words: ['MOON', 'STAR', 'COMET', 'ORBIT', 'GLOW', 'DUSK'] },
  { id: 'kitchen-joy', title: 'Kitchen Joy', words: ['PASTA', 'BASIL', 'LEMON', 'BREAD', 'OLIVE', 'SOUP'] },
  { id: 'forest-walk', title: 'Forest Walk', words: ['TRAIL', 'CEDAR', 'ACORN', 'CREEK', 'FERN', 'PINE'] },
  { id: 'art-studio', title: 'Art Studio', words: ['BRUSH', 'EASEL', 'PAINT', 'CLAY', 'SKETCH', 'INK'] },
  { id: 'rainy-day', title: 'Rainy Day', words: ['CLOUD', 'STORM', 'MIST', 'DROP', 'CHILL', 'COAT'] },
  { id: 'music-room', title: 'Music Room', words: ['PIANO', 'CHORD', 'FLUTE', 'TEMPO', 'CELLO', 'TUNE'] },
  { id: 'orchard-pick', title: 'Orchard Pick', words: ['APPLE', 'PEACH', 'PLUM', 'PEAR', 'BERRY', 'CIDER'] },
  { id: 'travel-bag', title: 'Travel Bag', words: ['ATLAS', 'TRAIN', 'MAP', 'CABIN', 'FERRY', 'PORT'] },
  { id: 'calm-mind', title: 'Calm Mind', words: ['PAUSE', 'QUIET', 'FOCUS', 'PEACE', 'BREATHE', 'REST'] },
  { id: 'board-night', title: 'Game Night', words: ['CHESS', 'DICE', 'TILE', 'CARD', 'CLUE', 'GRID'] },
];

const DIRECTIONS: Array<[number, number]> = [
  [0, 1],   // right
  [1, 0],   // down
  [1, 1],   // down-right
  [-1, 1],  // up-right
  [0, -1],  // left
  [-1, 0],  // up
];

// Slightly favor common readable vowels/consonants so filler looks natural & calm
const FILLER_ALPHABET = 'AAABCDEEEEFGHIIIJKLMNOOOPQRSTUUUVWXYZ';

export function getDailyWordSearchTheme(dateKey: string): WordSearchTheme {
  const day = daysSinceEpoch(dateKey);
  const offset = hashString('pausegrid-ws-v1') % WORD_SEARCH_THEMES.length;
  const idx = ((day + offset) % WORD_SEARCH_THEMES.length + WORD_SEARCH_THEMES.length) % WORD_SEARCH_THEMES.length;
  return WORD_SEARCH_THEMES[idx];
}

export function getWordSearchThemeById(id: string): WordSearchTheme {
  return WORD_SEARCH_THEMES.find((t) => t.id === id) ?? WORD_SEARCH_THEMES[0];
}

export function generateWordSearch(theme: WordSearchTheme, seedKey: string): WordSearchPuzzle {
  const rng = createSeededRng(`pausegrid-wordsearch-${seedKey}-${theme.id}`);
  const grid = Array.from({ length: WS_SIZE }, () => Array<string>(WS_SIZE).fill(''));
  const placed: WordSearchPlacedWord[] = [];

  // Place longest words first for clean high-success packing
  const sortedWords = [...theme.words].map((w) => w.toUpperCase()).sort((a, b) => b.length - a.length);

  for (let wIdx = 0; wIdx < sortedWords.length; wIdx++) {
    const word = sortedWords[wIdx];
    const dirs = shuffleWithRng(DIRECTIONS, rng);
    let didPlace = false;

    // Prefer slight forward/down directions first for pleasant mobile readability
    const allCoords = shuffleWithRng(
      Array.from({ length: WS_SIZE * WS_SIZE }, (_, i) => [Math.floor(i / WS_SIZE), i % WS_SIZE] as [number, number]),
      rng
    );

    // Try 1: allow crossing matching letters; Try 2: any empty path
    for (const [dr, dc] of dirs) {
      if (didPlace) break;
      for (const [sr, sc] of allCoords) {
        const er = sr + dr * (word.length - 1);
        const ec = sc + dc * (word.length - 1);
        if (er < 0 || er >= WS_SIZE || ec < 0 || ec >= WS_SIZE) continue;

        let ok = true;
        const cells: Array<[number, number]> = [];
        for (let i = 0; i < word.length; i++) {
          const r = sr + dr * i;
          const c = sc + dc * i;
          if (grid[r][c] !== '' && grid[r][c] !== word[i]) {
            ok = false;
            break;
          }
          cells.push([r, c]);
        }
        if (ok) {
          for (let i = 0; i < word.length; i++) {
            const [r, c] = cells[i];
            grid[r][c] = word[i];
          }
          placed.push({ word, cells, colorIdx: wIdx % 6 });
          didPlace = true;
          break;
        }
      }
    }

    if (!didPlace) {
      // Deterministic safety fallback: horizontal scan
      for (let r = 0; r < WS_SIZE && !didPlace; r++) {
        for (let c = 0; c <= WS_SIZE - word.length && !didPlace; c++) {
          const cells: Array<[number, number]> = [];
          let ok = true;
          for (let i = 0; i < word.length; i++) {
            if (grid[r][c + i] !== '' && grid[r][c + i] !== word[i]) {
              ok = false;
              break;
            }
            cells.push([r, c + i]);
          }
          if (ok) {
            cells.forEach(([rr, cc], i) => {
              grid[rr][cc] = word[i];
            });
            placed.push({ word, cells, colorIdx: wIdx % 6 });
            didPlace = true;
          }
        }
      }
    }
  }

  for (let r = 0; r < WS_SIZE; r++) {
    for (let c = 0; c < WS_SIZE; c++) {
      if (grid[r][c] === '') {
        grid[r][c] = FILLER_ALPHABET[Math.floor(rng() * FILLER_ALPHABET.length)];
      }
    }
  }

  // Restore original themed order for clean pill display while keeping unique colorIdx
  const orderedPlaced = theme.words
    .map((w) => placed.find((p) => p.word === w.toUpperCase()))
    .filter((p): p is WordSearchPlacedWord => Boolean(p));

  return {
    id: theme.id,
    title: theme.title,
    size: WS_SIZE,
    grid,
    placed: orderedPlaced,
  };
}

/** Snap start -> end pointer coordinates to a straight horizontal, vertical, or 45-degree diagonal cell line. */
export function getSelectionLine(
  start: [number, number],
  end: [number, number]
): Array<[number, number]> {
  const [sr, sc] = start;
  const [er, ec] = end;
  const dr = er - sr;
  const dc = ec - sc;
  if (dr === 0 && dc === 0) return [start];

  const absR = Math.abs(dr);
  const absC = Math.abs(dc);
  // Allow clean straight H, V, or diagonal selection
  let stepR = 0;
  let stepC = 0;
  let length = 0;

  if (absR === 0) {
    stepC = Math.sign(dc);
    length = absC;
  } else if (absC === 0) {
    stepR = Math.sign(dr);
    length = absR;
  } else if (Math.abs(absR - absC) <= Math.max(absR, absC) * 0.35) {
    // Snap forgivingly to diagonal on touch screens
    stepR = Math.sign(dr);
    stepC = Math.sign(dc);
    length = Math.min(absR, absC);
  } else if (absR > absC) {
    stepR = Math.sign(dr);
    length = absR;
  } else {
    stepC = Math.sign(dc);
    length = absC;
  }

  const cells: Array<[number, number]> = [];
  for (let i = 0; i <= length; i++) {
    const r = sr + stepR * i;
    const c = sc + stepC * i;
    if (r < 0 || r >= WS_SIZE || c < 0 || c >= WS_SIZE) break;
    cells.push([r, c]);
  }
  return cells;
}

export function matchSelectedWord(
  puzzle: WordSearchPuzzle,
  cells: Array<[number, number]>,
  alreadyFound: Set<string>
): WordSearchPlacedWord | null {
  if (cells.length < 2) return null;
  const forward = cells.map(([r, c]) => puzzle.grid[r][c]).join('');
  const reverse = forward.split('').reverse().join('');
  return (
    puzzle.placed.find(
      (p) => !alreadyFound.has(p.word) && (p.word === forward || p.word === reverse)
    ) ?? null
  );
}
