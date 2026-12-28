import type { SolitaireCard, SolitaireState, SolitaireSuit } from '../types/game';

export const SOLITAIRE_SUITS: SolitaireSuit[] = ['spades', 'hearts', 'clubs', 'diamonds'];

export function isRedSuit(suit: SolitaireSuit): boolean {
  return suit === 'hearts' || suit === 'diamonds';
}

export function rankLabel(rank: number): string {
  if (rank === 1) return 'A';
  if (rank === 11) return 'J';
  if (rank === 12) return 'Q';
  if (rank === 13) return 'K';
  return String(rank);
}

export function suitGlyph(suit: SolitaireSuit): string {
  switch (suit) {
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
    case 'spades':
      return '♠';
  }
}

export function cloneSolitaireState(state: SolitaireState): SolitaireState {
  return {
    stock: state.stock.map((c) => ({ ...c })),
    waste: state.waste.map((c) => ({ ...c })),
    foundations: state.foundations.map((p) => p.map((c) => ({ ...c }))),
    tableau: state.tableau.map((p) => p.map((c) => ({ ...c }))),
    score: state.score,
    moves: state.moves,
  };
}

export function createDeck(): SolitaireCard[] {
  const deck: SolitaireCard[] = [];
  for (const suit of SOLITAIRE_SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({
        id: `${suit}-${rank}`,
        suit,
        rank,
        faceUp: false,
      });
    }
  }
  return deck;
}

export function dealSolitaire(seed?: number): SolitaireState {
  const deck = createDeck();
  let s = seed ?? (Date.now() ^ Math.floor(Math.random() * 0x7fffffff));
  const rand = () => {
    if (seed === undefined) return Math.random();
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = deck[i];
    deck[i] = deck[j];
    deck[j] = tmp;
  }

  const tableau: SolitaireCard[][] = Array.from({ length: 7 }, () => []);
  let cursor = 0;
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      const card = { ...deck[cursor++], faceUp: row === col };
      tableau[col].push(card);
    }
  }
  const stock = deck.slice(cursor).map((c) => ({ ...c, faceUp: false }));

  return {
    stock,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    score: 0,
    moves: 0,
  };
}

export function canPlaceOnFoundation(card: SolitaireCard, pile: SolitaireCard[]): boolean {
  if (pile.length === 0) return card.rank === 1;
  const top = pile[pile.length - 1];
  return top.suit === card.suit && card.rank === top.rank + 1;
}

export function canPlaceOnTableau(card: SolitaireCard, pile: SolitaireCard[]): boolean {
  if (pile.length === 0) return card.rank === 13;
  const top = pile[pile.length - 1];
  if (!top.faceUp) return false;
  return isRedSuit(top.suit) !== isRedSuit(card.suit) && card.rank === top.rank - 1;
}

export function findFoundationTarget(card: SolitaireCard, foundations: SolitaireCard[][]): number {
  for (let i = 0; i < 4; i++) {
    if (canPlaceOnFoundation(card, foundations[i])) return i;
  }
  return -1;
}

export type SolitaireSource =
  | { zone: 'waste' }
  | { zone: 'foundation'; index: number }
  | { zone: 'tableau'; col: number; cardIndex: number };

export function drawFromStock(state: SolitaireState): SolitaireState | null {
  const next = cloneSolitaireState(state);
  if (next.stock.length > 0) {
    const card = next.stock.pop()!;
    card.faceUp = true;
    next.waste.push(card);
    next.moves += 1;
    return next;
  }
  if (next.waste.length > 0) {
    // Recycle waste back to stock keeping order
    next.stock = next.waste.reverse().map((c) => ({ ...c, faceUp: false }));
    next.waste = [];
    next.score = Math.max(0, next.score - 20);
    next.moves += 1;
    return next;
  }
  return null;
}

function flipTopIfNeeded(col: SolitaireCard[]): boolean {
  if (col.length > 0 && !col[col.length - 1].faceUp) {
    col[col.length - 1].faceUp = true;
    return true;
  }
  return false;
}

export function moveToFoundation(
  state: SolitaireState,
  source: SolitaireSource,
  targetFoundation?: number
): SolitaireState | null {
  if (source.zone === 'foundation') return null;
  const next = cloneSolitaireState(state);

  let card: SolitaireCard | undefined;
  if (source.zone === 'waste') {
    card = next.waste[next.waste.length - 1];
  } else {
    const col = next.tableau[source.col];
    if (source.cardIndex !== col.length - 1) return null;
    card = col[col.length - 1];
  }
  if (!card || !card.faceUp) return null;

  const fIdx =
    targetFoundation !== undefined
      ? canPlaceOnFoundation(card, next.foundations[targetFoundation])
        ? targetFoundation
        : -1
      : findFoundationTarget(card, next.foundations);
  if (fIdx === -1) return null;

  if (source.zone === 'waste') {
    next.waste.pop();
  } else {
    next.tableau[source.col].pop();
    if (flipTopIfNeeded(next.tableau[source.col])) {
      next.score += 5;
    }
  }
  next.foundations[fIdx].push(card);
  next.score += 10;
  next.moves += 1;
  return next;
}

export function moveToTableau(
  state: SolitaireState,
  source: SolitaireSource,
  targetCol: number
): SolitaireState | null {
  if (source.zone === 'tableau' && source.col === targetCol) return null;
  const next = cloneSolitaireState(state);

  let moving: SolitaireCard[] = [];
  if (source.zone === 'waste') {
    const top = next.waste[next.waste.length - 1];
    if (!top) return null;
    moving = [top];
  } else if (source.zone === 'foundation') {
    const pile = next.foundations[source.index];
    const top = pile[pile.length - 1];
    if (!top) return null;
    moving = [top];
  } else {
    const col = next.tableau[source.col];
    moving = col.slice(source.cardIndex);
    if (moving.length === 0 || !moving[0].faceUp) return null;
  }

  if (!canPlaceOnTableau(moving[0], next.tableau[targetCol])) return null;

  if (source.zone === 'waste') {
    next.waste.pop();
    next.score += 5;
  } else if (source.zone === 'foundation') {
    next.foundations[source.index].pop();
    next.score = Math.max(0, next.score - 15);
  } else {
    next.tableau[source.col] = next.tableau[source.col].slice(0, source.cardIndex);
    if (flipTopIfNeeded(next.tableau[source.col])) {
      next.score += 5;
    }
  }

  next.tableau[targetCol].push(...moving);
  next.moves += 1;
  return next;
}

/** Smart tap-to-auto-move: tries Foundation first, then a non-redundant Tableau column. */
export function autoMoveCard(state: SolitaireState, source: SolitaireSource): SolitaireState | null {
  // 1. Try Foundation for single cards
  const toF = moveToFoundation(state, source);
  if (toF) return toF;

  // 2. Try Tableau columns (prefer non-empty targets before moving a King to empty)
  const isKingAtBottom =
    source.zone === 'tableau' &&
    source.cardIndex === 0 &&
    state.tableau[source.col][0]?.rank === 13;

  const nonEmptyTargets: number[] = [];
  const emptyTargets: number[] = [];
  for (let c = 0; c < 7; c++) {
    if (source.zone === 'tableau' && source.col === c) continue;
    if (state.tableau[c].length > 0) nonEmptyTargets.push(c);
    else emptyTargets.push(c);
  }

  for (const c of nonEmptyTargets) {
    const moved = moveToTableau(state, source, c);
    if (moved) return moved;
  }
  if (!isKingAtBottom) {
    for (const c of emptyTargets) {
      const moved = moveToTableau(state, source, c);
      if (moved) return moved;
    }
  }
  return null;
}

export function isSolitaireWon(state: SolitaireState): boolean {
  return state.foundations.every((p) => p.length === 13);
}

export function canAutoFinish(state: SolitaireState): boolean {
  if (isSolitaireWon(state)) return false;
  if (state.stock.length > 0 || state.waste.length > 0) return false;
  return state.tableau.every((col) => col.every((card) => card.faceUp));
}

export function stepAutoFinish(state: SolitaireState): SolitaireState | null {
  for (let c = 0; c < 7; c++) {
    const col = state.tableau[c];
    if (col.length === 0) continue;
    const moved = moveToFoundation(state, { zone: 'tableau', col: c, cardIndex: col.length - 1 });
    if (moved) return moved;
  }
  return null;
}
