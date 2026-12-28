import type { MemoryMatchCard, MemoryMatchProgress, MemoryMatchSize } from '../types/game';

export const MEMORY_ICON_NAMES = [
  'leaf',
  'sun',
  'moon',
  'cloud',
  'coffee',
  'heart',
  'star',
  'flower',
  'anchor',
  'music',
] as const;

export function createMemoryMatchDeck(size: MemoryMatchSize = 16, seed?: number): MemoryMatchCard[] {
  const pairs = size / 2;
  const symbols: number[] = [];
  for (let i = 0; i < pairs; i++) {
    symbols.push(i, i);
  }

  let s = seed ?? (Date.now() ^ Math.floor(Math.random() * 0x7fffffff));
  const rand = () => {
    if (seed === undefined) return Math.random();
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };

  for (let i = symbols.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = symbols[i];
    symbols[i] = symbols[j];
    symbols[j] = tmp;
  }

  return symbols.map((symbolId, id) => ({
    id,
    symbolId,
    matched: false,
  }));
}

export function createMemoryMatchProgress(size: MemoryMatchSize = 16, seed?: number): MemoryMatchProgress {
  return {
    size,
    cards: createMemoryMatchDeck(size, seed),
    moves: 0,
    pairsFound: 0,
    elapsedSeconds: 0,
    completed: false,
  };
}

export function isMemoryMatchComplete(cards: MemoryMatchCard[]): boolean {
  return cards.length > 0 && cards.every((c) => c.matched);
}
