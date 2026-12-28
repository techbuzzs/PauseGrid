import type { LudoColorId, LudoMode, LudoProgress } from '../types/game';

export interface LudoTeamStyle {
  name: string;
  light: string;
  dark: string;
  softLight: string;
  softDark: string;
}

export const LUDO_TEAMS: Record<LudoColorId, LudoTeamStyle> = {
  0: { name: 'Sage', light: '#3A7D65', dark: '#5FB093', softLight: '#E1EFEA', softDark: '#1F332C' },
  1: { name: 'Coral', light: '#C3634B', dark: '#DF8068', softLight: '#F7E6E2', softDark: '#38221D' },
  2: { name: 'Amber', light: '#C98F36', dark: '#E2AC55', softLight: '#F9EFE0', softDark: '#382C18' },
  3: { name: 'Slate', light: '#436E8F', dark: '#6FA1C7', softLight: '#E2ECF4', softDark: '#1D2D3B' },
};

// Classic 52-step shared outer track coordinates on a 15x15 grid (row, col)
export const LUDO_TRACK: Array<[number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7],
  [0, 8], [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14],
  [8, 14], [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7],
  [14, 6], [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0],
  [6, 0],
];

// Each color's entry index on LUDO_TRACK
export const LUDO_START_INDEX: Record<LudoColorId, number> = {
  0: 0,   // Top-left (Sage)
  1: 13,  // Top-right (Coral)
  2: 26,  // Bottom-right (Amber)
  3: 39,  // Bottom-left (Slate)
};

// Safe outer track indices (4 start squares + 4 star squares)
export const LUDO_SAFE_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

// 6-cell home lanes (steps 51..56, where 56 is the center edge; 57 is finished inside triangle)
export const LUDO_HOME_LANES: Record<LudoColorId, Array<[number, number]>> = {
  0: [[7, 1], [7, 2], [7, 3], [7, 4], [7, 5], [7, 6]],
  1: [[1, 7], [2, 7], [3, 7], [4, 7], [5, 7], [6, 7]],
  2: [[7, 13], [7, 12], [7, 11], [7, 10], [7, 9], [7, 8]],
  3: [[13, 7], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7]],
};

// Yard coordinates for the 4 tokens of each player
export const LUDO_YARDS: Record<LudoColorId, Array<[number, number]>> = {
  0: [[2, 2], [2, 3], [3, 2], [3, 3]],
  1: [[2, 11], [2, 12], [3, 11], [3, 12]],
  2: [[11, 11], [11, 12], [12, 11], [12, 12]],
  3: [[11, 2], [11, 3], [12, 2], [12, 3]],
};

export const LUDO_FINISH_STEP = 57;

export function createInitialLudoState(mode: LudoMode): LudoProgress {
  const activePlayers: LudoColorId[] =
    mode === 'pvp4' ? [0, 1, 2, 3] : mode === 'pvp3' ? [0, 1, 2] : [0, 2]; // 2P & AI sit diagonally opposite
  return {
    mode,
    tokens: [
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
      [-1, -1, -1, -1],
    ],
    activePlayers,
    currentTurnIdx: 0,
    dice: null,
    phase: 'roll',
    consecutiveSixes: 0,
    winner: null,
  };
}

export function getGlobalTrackIndex(color: LudoColorId, step: number): number | null {
  if (step < 0 || step > 50) return null;
  return (LUDO_START_INDEX[color] + step) % 52;
}

export function getTokenBoardCoord(
  color: LudoColorId,
  tokenIdx: number,
  step: number
): [number, number] {
  if (step === -1) return LUDO_YARDS[color][tokenIdx];
  if (step >= 0 && step <= 50) {
    return LUDO_TRACK[(LUDO_START_INDEX[color] + step) % 52];
  }
  if (step >= 51 && step <= 56) {
    return LUDO_HOME_LANES[color][step - 51];
  }
  return [7, 7];
}

export function getLegalTokenMoves(
  state: LudoProgress,
  color: LudoColorId,
  dice: number
): number[] {
  const moves: number[] = [];
  const playerTokens = state.tokens[color];
  for (let i = 0; i < 4; i++) {
    const pos = playerTokens[i];
    if (pos === -1) {
      if (dice === 6) moves.push(i);
    } else if (pos < LUDO_FINISH_STEP && pos + dice <= LUDO_FINISH_STEP) {
      moves.push(i);
    }
  }
  return moves;
}

export function isAiTurn(state: LudoProgress): boolean {
  if (state.mode !== 'ai' || state.phase === 'over') return false;
  return state.activePlayers[state.currentTurnIdx] === 2;
}

export function applyLudoRoll(state: LudoProgress, value: number): LudoProgress {
  if (state.phase !== 'roll') return state;
  const color = state.activePlayers[state.currentTurnIdx];
  const nextSixes = value === 6 ? state.consecutiveSixes + 1 : 0;

  // Three consecutive 6s pass the turn calmly
  if (nextSixes >= 3) {
    return {
      ...state,
      dice: value,
      phase: 'roll',
      consecutiveSixes: 0,
      currentTurnIdx: (state.currentTurnIdx + 1) % state.activePlayers.length,
    };
  }

  const legal = getLegalTokenMoves(state, color, value);
  if (legal.length === 0) {
    return {
      ...state,
      dice: value,
      phase: 'roll',
      consecutiveSixes: 0,
      currentTurnIdx: (state.currentTurnIdx + 1) % state.activePlayers.length,
    };
  }

  return {
    ...state,
    dice: value,
    phase: 'move',
    consecutiveSixes: nextSixes,
  };
}

export function applyLudoMove(
  state: LudoProgress,
  tokenIdx: number
): { nextState: LudoProgress; captured: boolean; reachedHome: boolean } {
  if (state.phase !== 'move' || state.dice === null) {
    return { nextState: state, captured: false, reachedHome: false };
  }
  const color = state.activePlayers[state.currentTurnIdx];
  const dice = state.dice;
  const legal = getLegalTokenMoves(state, color, dice);
  if (!legal.includes(tokenIdx)) {
    return { nextState: state, captured: false, reachedHome: false };
  }

  const nextTokens: [number[], number[], number[], number[]] = [
    [...state.tokens[0]],
    [...state.tokens[1]],
    [...state.tokens[2]],
    [...state.tokens[3]],
  ];

  const oldStep = nextTokens[color][tokenIdx];
  const newStep = oldStep === -1 ? 0 : oldStep + dice;
  nextTokens[color][tokenIdx] = newStep;

  let captured = false;
  const reachedHome = newStep === LUDO_FINISH_STEP;

  // Check capture on outer ring if not a safe square
  const destGlobal = getGlobalTrackIndex(color, newStep);
  if (destGlobal !== null && !LUDO_SAFE_INDICES.has(destGlobal)) {
    for (const opp of state.activePlayers) {
      if (opp === color) continue;
      for (let oi = 0; oi < 4; oi++) {
        const oppGlobal = getGlobalTrackIndex(opp, nextTokens[opp][oi]);
        if (oppGlobal === destGlobal) {
          nextTokens[opp][oi] = -1;
          captured = true;
        }
      }
    }
  }

  const allHome = nextTokens[color].every((s) => s === LUDO_FINISH_STEP);
  if (allHome) {
    return {
      nextState: {
        ...state,
        tokens: nextTokens,
        phase: 'over',
        winner: color,
        dice: null,
      },
      captured,
      reachedHome,
    };
  }

  const getsBonusRoll = dice === 6 || captured || reachedHome;
  return {
    nextState: {
      ...state,
      tokens: nextTokens,
      phase: 'roll',
      dice: null,
      consecutiveSixes: getsBonusRoll ? state.consecutiveSixes : 0,
      currentTurnIdx: getsBonusRoll
        ? state.currentTurnIdx
        : (state.currentTurnIdx + 1) % state.activePlayers.length,
    },
    captured,
    reachedHome,
  };
}

export function chooseLudoAiMove(state: LudoProgress): number | null {
  if (state.phase !== 'move' || state.dice === null) return null;
  const color = state.activePlayers[state.currentTurnIdx];
  const legal = getLegalTokenMoves(state, color, state.dice);
  if (legal.length === 0) return null;
  if (legal.length === 1) return legal[0];

  let bestToken = legal[0];
  let bestScore = -1e9;
  for (const idx of legal) {
    const oldStep = state.tokens[color][idx];
    const newStep = oldStep === -1 ? 0 : oldStep + state.dice;
    let score = newStep * 2;
    if (newStep === LUDO_FINISH_STEP) score += 200;
    if (oldStep === -1) score += 90;
    const destGlobal = getGlobalTrackIndex(color, newStep);
    if (destGlobal !== null) {
      if (LUDO_SAFE_INDICES.has(destGlobal)) score += 35;
      else {
        // Check capture bonus
        for (const opp of state.activePlayers) {
          if (opp === color) continue;
          if (state.tokens[opp].some((os) => getGlobalTrackIndex(opp, os) === destGlobal)) {
            score += 150;
          }
        }
      }
    }
    if (newStep >= 51) score += 45;
    if (score > bestScore) {
      bestScore = score;
      bestToken = idx;
    }
  }
  return bestToken;
}

/** Returns the step-by-step sequence of positions for animating a token hop. */
export function getLudoHopPath(oldStep: number, dice: number): number[] {
  if (oldStep === -1) return dice === 6 ? [0] : [];
  const path: number[] = [];
  for (let s = oldStep + 1; s <= oldStep + dice && s <= LUDO_FINISH_STEP; s++) {
    path.push(s);
  }
  return path;
}
