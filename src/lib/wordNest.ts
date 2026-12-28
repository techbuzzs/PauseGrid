import type { WordNestPuzzle } from '../types/game';
import { daysSinceEpoch } from './date';

export const WORD_NEST_PUZZLES: WordNestPuzzle[] = [
  {
    id: 'wn-01',
    center: 'R',
    outer: ['G', 'A', 'N', 'T', 'E', 'S'],
    words: [
      'ANGER', 'ANTS', 'AREA', 'ARENA', 'AREAS', 'ARTS', 'EARN', 'EARNS',
      'EARS', 'EAST', 'ERASE', 'GATE', 'GEAR', 'GEARS', 'GNAT', 'GRAIN',
      'GRAN', 'GRANT', 'GRANTS', 'GRATE', 'GRATES', 'GREAT', 'GREEN', 'GREET',
      'NEAR', 'NEARS', 'NERD', 'NEST', 'RANGE', 'RANGES', 'RANT', 'RANTS',
      'RATE', 'RATES', 'REAR', 'RENT', 'RENTS', 'REST', 'RESTS', 'SAGE',
      'SANE', 'SANG', 'SEAR', 'SEAT', 'SERE', 'SNARE', 'STAG', 'STAGE',
      'STARE', 'STAR', 'STARS', 'START', 'STEER', 'STERN', 'STRANGE', 'TANG',
      'TARE', 'TEAR', 'TEARS', 'TERN', 'TREE', 'TREES',
    ],
    pangrams: ['STRANGE'],
  },
  {
    id: 'wn-02',
    center: 'A',
    outer: ['P', 'L', 'N', 'T', 'E', 'S'],
    words: [
      'ANTS', 'APES', 'EASE', 'EAST', 'EATS', 'LANE', 'LANES', 'LATE',
      'LEAN', 'LEANS', 'LEAP', 'LEAPS', 'LEAST', 'NAPE', 'NEAP', 'NEAT',
      'PALE', 'PALES', 'PANE', 'PANEL', 'PANS', 'PANT', 'PANTS', 'PAST',
      'PASTA', 'PASTE', 'PATE', 'PEAL', 'PEAS', 'PEAT', 'PLAN', 'PLANE',
      'PLANES', 'PLANET', 'PLANETS', 'PLANS', 'PLANT', 'PLANTS', 'PLATE',
      'PLATES', 'PLEA', 'PLEAS', 'PLEAT', 'SALE', 'SALT', 'SANE', 'SATE',
      'SEAL', 'SEAT', 'SLAP', 'SLAT', 'SLATE', 'SNAP', 'SPAN', 'SPAT',
      'TALE', 'TALES', 'TAPE', 'TAPES', 'TEAL', 'TEAS',
    ],
    pangrams: ['PLANETS'],
  },
  {
    id: 'wn-03',
    center: 'I',
    outer: ['G', 'L', 'N', 'T', 'H', 'S'],
    words: [
      'GILT', 'GIST', 'GLINT', 'HILL', 'HILLS', 'HILT', 'HINT', 'HINTS',
      'HITS', 'ILLS', 'INNS', 'LIGHT', 'LIGHTS', 'LILT', 'LINT', 'LIST',
      'LISTS', 'NIGH', 'NIGHT', 'NIGHTS', 'SHIN', 'SHINS', 'SIGH', 'SIGHT',
      'SIGN', 'SILL', 'SILT', 'SING', 'SINGS', 'SINS', 'SITS', 'SLING',
      'SLIT', 'SLITS', 'STILL', 'STING', 'STINGS', 'THING', 'THINGS', 'THIN',
      'THINS', 'THIS', 'TILL', 'TILT', 'TILTS', 'TING', 'TINS', 'SLIGHT',
      'SLIGHTS', 'STILTS', 'INSIGHT',
    ],
    pangrams: ['SLIGHT', 'SLIGHTS', 'NIGHTS'],
  },
  {
    id: 'wn-04',
    center: 'O',
    outer: ['C', 'L', 'M', 'P', 'A', 'S'],
    words: [
      'ALSO', 'CAMP', 'CLAM', 'CLAMP', 'COAL', 'COALS', 'COLA', 'COMA',
      'COOL', 'COOP', 'COPS', 'LOMA', 'LOOP', 'LOOPS', 'MOSS', 'MOOL',
      'OOPS', 'OPAL', 'OPALS', 'PALM', 'PALMS', 'POOL', 'POOLS', 'POPS',
      'SCALP', 'SCAM', 'SCAMP', 'SCOOP', 'SLAM', 'SLAP', 'SLOP', 'SOAP',
      'SOLO', 'SOMA', 'SOON', 'SPAM', 'COMPASS',
    ],
    pangrams: ['COMPASS'],
  },
  {
    id: 'wn-05',
    center: 'E',
    outer: ['B', 'R', 'A', 'T', 'H', 'S'],
    words: [
      'AREA', 'BARE', 'BARES', 'BASE', 'BASED', 'BEAR', 'BEARS', 'BEAT',
      'BEATS', 'BEER', 'BERTH', 'BEST', 'BETA', 'BRASS', 'BREATHE', 'BREATH',
      'BREATHS', 'EARS', 'EARTH', 'EASE', 'EAST', 'EATS', 'ERAS', 'ERASE',
      'HARE', 'HARES', 'HATE', 'HATES', 'HEAR', 'HEARS', 'HEAT', 'HEATS',
      'HERB', 'HERBS', 'HERE', 'HERS', 'RATE', 'RATES', 'REAR', 'REST',
      'SATE', 'SEAR', 'SEAT', 'SHARE', 'SHEAR', 'SHEET', 'STARE', 'STEER',
      'TARE', 'TEAR', 'TEARS', 'TEASE', 'THERE', 'THESE', 'THREE', 'TREE',
    ],
    pangrams: ['BREATHS', 'BREATHE'],
  },
  {
    id: 'wn-06',
    center: 'L',
    outer: ['C', 'A', 'M', 'E', 'D', 'S'],
    words: [
      'ACME', 'ALES', 'ALMS', 'CALM', 'CALMS', 'CAME', 'CAMEL', 'CAMELS',
      'CLAD', 'CLAM', 'CLAMS', 'DALE', 'DALES', 'DEAL', 'DEALS', 'DELL',
      'EASE', 'ELMS', 'LACE', 'LACED', 'LACES', 'LADS', 'LAME', 'LAND',
      'LEAD', 'LEADS', 'MACE', 'MALES', 'MALL', 'MEAL', 'MEALS', 'MEDAL',
      'MEDALS', 'MELD', 'SALE', 'SALES', 'SCALE', 'SCALED', 'SEAL', 'SELL',
      'SLAM', 'SLED', 'CALMED', 'DECLAIM',
    ],
    pangrams: ['CAMELS', 'MEDALS', 'CALMED'],
  },
  {
    id: 'wn-07',
    center: 'T',
    outer: ['S', 'A', 'R', 'O', 'P', 'E'],
    words: [
      'ARTS', 'ATOP', 'EAST', 'EATS', 'OATS', 'OPTS', 'PART', 'PARTS',
      'PAST', 'PASTA', 'PASTE', 'PATE', 'PATS', 'PEAT', 'PEST', 'PETS',
      'POET', 'POETS', 'PORT', 'PORTS', 'POST', 'POTS', 'PRAT', 'RATE',
      'RATES', 'RATS', 'REST', 'ROAST', 'ROOT', 'ROTA', 'ROTE', 'SATE',
      'SEAT', 'SORT', 'SPAT', 'SPORT', 'SPOT', 'STAR', 'STARE', 'START',
      'STATE', 'STEP', 'STOP', 'STRAP', 'TAPE', 'TAPER', 'TARE', 'TARP',
      'TASTE', 'TEAR', 'TEARS', 'TOAST', 'TOES', 'TOPS', 'TORE', 'TRAP',
      'POSTER', 'POSTERS', 'OPERA',
    ],
    pangrams: ['POSTERS'],
  },
  {
    id: 'wn-08',
    center: 'N',
    outer: ['M', 'A', 'R', 'I', 'E', 'D'],
    words: [
      'AMEN', 'ARID', 'DARN', 'DEAN', 'DINE', 'DINED', 'DINER', 'DRAIN',
      'EARN', 'ENDURE', 'INANE', 'INNER', 'MAIN', 'MANE', 'MEAN', 'MEND',
      'MIND', 'MINE', 'MINED', 'MINER', 'MIRE', 'NAME', 'NAMED', 'NEAR',
      'NERD', 'NINE', 'RAIN', 'RAINED', 'RAND', 'READ', 'REIN', 'REMIND',
      'REND', 'RIND', 'MARINA', 'MARINE', 'MARINER', 'MARINED', 'DREAMIN',
      'REMAIN', 'REMAINS', 'REMAINED',
    ],
    pangrams: ['MARINED', 'REMAINED'],
  },
];

// Clean each puzzle strictly against its allowed 7 letters & minimum length 4
function sanitizePuzzle(p: WordNestPuzzle): WordNestPuzzle {
  const allowed = new Set([p.center, ...p.outer].map((ch) => ch.toUpperCase()));
  const center = p.center.toUpperCase();
  const validWords = Array.from(
    new Set(
      p.words
        .map((w) => w.toUpperCase())
        .filter(
          (w) =>
            w.length >= 4 &&
            w.includes(center) &&
            [...w].every((ch) => allowed.has(ch))
        )
    )
  ).sort();
  const pangrams = validWords.filter((w) =>
    [...allowed].every((ch) => w.includes(ch))
  );
  return {
    ...p,
    center,
    outer: p.outer.map((c) => c.toUpperCase()) as WordNestPuzzle['outer'],
    words: validWords,
    pangrams,
  };
}

export const CLEAN_WORD_NEST_PUZZLES: WordNestPuzzle[] = WORD_NEST_PUZZLES.map(sanitizePuzzle);

export function getDailyWordNestPuzzle(dateKey: string): WordNestPuzzle {
  const day = daysSinceEpoch(dateKey);
  const len = CLEAN_WORD_NEST_PUZZLES.length;
  const idx = ((day % len) + len) % len;
  return CLEAN_WORD_NEST_PUZZLES[idx];
}

export function getPracticeWordNestPuzzle(excludeId?: string): WordNestPuzzle {
  const pool = excludeId
    ? CLEAN_WORD_NEST_PUZZLES.filter((p) => p.id !== excludeId)
    : CLEAN_WORD_NEST_PUZZLES;
  return pool[Math.floor(Math.random() * pool.length)] ?? CLEAN_WORD_NEST_PUZZLES[0];
}

export function isWordNestPangram(puzzle: WordNestPuzzle, word: string): boolean {
  const upper = word.toUpperCase();
  const allowed = [puzzle.center, ...puzzle.outer];
  return allowed.every((ch) => upper.includes(ch));
}

export function scoreWordNestWord(puzzle: WordNestPuzzle, word: string): number {
  const upper = word.toUpperCase();
  if (upper.length < 4) return 0;
  const base = upper.length === 4 ? 1 : upper.length;
  return base + (isWordNestPangram(puzzle, upper) ? 7 : 0);
}

export function getWordNestMaxScore(puzzle: WordNestPuzzle): number {
  return puzzle.words.reduce((sum, w) => sum + scoreWordNestWord(puzzle, w), 0);
}

export function getWordNestRank(score: number, maxScore: number): string {
  if (maxScore <= 0) return 'Seedling';
  const pct = score / maxScore;
  if (pct >= 0.85) return 'Queen Bee';
  if (pct >= 0.6) return 'Golden Hive';
  if (pct >= 0.35) return 'Bloom';
  if (pct >= 0.15) return 'Sprout';
  return 'Seedling';
}

export function validateWordNestGuess(
  puzzle: WordNestPuzzle,
  rawGuess: string,
  foundWords: string[]
): { ok: true; word: string; points: number; isPangram: boolean } | { ok: false; reason: string } {
  const word = rawGuess.trim().toUpperCase();
  if (word.length < 4) return { ok: false, reason: 'Too short (min 4 letters)' };
  const allowed = new Set([puzzle.center, ...puzzle.outer]);
  if (![...word].every((ch) => allowed.has(ch))) {
    return { ok: false, reason: 'Use only hive letters' };
  }
  if (!word.includes(puzzle.center)) {
    return { ok: false, reason: `Missing center letter ${puzzle.center}` };
  }
  if (foundWords.includes(word)) {
    return { ok: false, reason: 'Already found' };
  }
  if (!puzzle.words.includes(word)) {
    return { ok: false, reason: 'Not in word list' };
  }
  const isPangram = isWordNestPangram(puzzle, word);
  return {
    ok: true,
    word,
    points: scoreWordNestWord(puzzle, word),
    isPangram,
  };
}
