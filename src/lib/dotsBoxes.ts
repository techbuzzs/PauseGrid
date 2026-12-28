import type { DotsBoxesMode, DotsBoxesOwner, DotsBoxesProgress, DotsBoxesSize } from '../types/game';

export type EdgeOrientation = 'h' | 'v';

export interface DotsBoxesEdge {
  dir: EdgeOrientation;
  r: number;
  c: number;
}

export function createDotsBoxesState(
  size: DotsBoxesSize = 4,
  mode: DotsBoxesMode = 'ai'
): DotsBoxesProgress {
  return {
    size,
    mode,
    hEdges: Array.from({ length: size + 1 }, () => Array<number>(size).fill(0)),
    vEdges: Array.from({ length: size }, () => Array<number>(size + 1).fill(0)),
    boxes: Array.from({ length: size }, () => Array<number>(size).fill(0)),
    currentPlayer: 1,
    scores: [0, 0],
    gameOver: false,
  };
}

export function countBoxEdges(
  hEdges: number[][],
  vEdges: number[][],
  r: number,
  c: number
): number {
  let count = 0;
  if (hEdges[r][c] !== 0) count++;
  if (hEdges[r + 1][c] !== 0) count++;
  if (vEdges[r][c] !== 0) count++;
  if (vEdges[r][c + 1] !== 0) count++;
  return count;
}

export function applyDotsBoxesMove(
  state: DotsBoxesProgress,
  edge: DotsBoxesEdge
): { next: DotsBoxesProgress; boxesCompleted: number } | null {
  if (state.gameOver) return null;
  const { dir, r, c } = edge;
  const { size } = state;

  if (dir === 'h') {
    if (r < 0 || r > size || c < 0 || c >= size || state.hEdges[r][c] !== 0) return null;
  } else {
    if (r < 0 || r >= size || c < 0 || c > size || state.vEdges[r][c] !== 0) return null;
  }

  const hEdges = state.hEdges.map((row) => [...row]);
  const vEdges = state.vEdges.map((row) => [...row]);
  const boxes = state.boxes.map((row) => [...row]);
  const player = state.currentPlayer;

  if (dir === 'h') hEdges[r][c] = player;
  else vEdges[r][c] = player;

  // Check up to 2 adjacent boxes
  const candidates: Array<[number, number]> =
    dir === 'h'
      ? [
          [r - 1, c],
          [r, c],
        ]
      : [
          [r, c - 1],
          [r, c],
        ];

  let boxesCompleted = 0;
  for (const [br, bc] of candidates) {
    if (br >= 0 && br < size && bc >= 0 && bc < size && boxes[br][bc] === 0) {
      if (countBoxEdges(hEdges, vEdges, br, bc) === 4) {
        boxes[br][bc] = player;
        boxesCompleted++;
      }
    }
  }

  const scores: [number, number] = [state.scores[0], state.scores[1]];
  if (boxesCompleted > 0) {
    scores[player - 1] += boxesCompleted;
  }

  const totalBoxes = size * size;
  const gameOver = scores[0] + scores[1] >= totalBoxes;
  const nextPlayer: DotsBoxesOwner =
    boxesCompleted > 0 || gameOver ? player : player === 1 ? 2 : 1;

  return {
    next: {
      ...state,
      hEdges,
      vEdges,
      boxes,
      currentPlayer: nextPlayer,
      scores,
      gameOver,
    },
    boxesCompleted,
  };
}

export function getAvailableEdges(state: DotsBoxesProgress): DotsBoxesEdge[] {
  const edges: DotsBoxesEdge[] = [];
  const { size, hEdges, vEdges } = state;
  for (let r = 0; r <= size; r++) {
    for (let c = 0; c < size; c++) {
      if (hEdges[r][c] === 0) edges.push({ dir: 'h', r, c });
    }
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c <= size; c++) {
      if (vEdges[r][c] === 0) edges.push({ dir: 'v', r, c });
    }
  }
  return edges;
}

/**
 * Calm tactical AI:
 * 1. Immediately claim any 3-sided box.
 * 2. Prefer safe edges that do NOT leave any adjacent box at 3 edges.
 * 3. Otherwise pick the edge that gives away the fewest immediate boxes.
 */
export function chooseAiEdge(
  state: DotsBoxesProgress,
  rand: () => number = Math.random
): DotsBoxesEdge | null {
  const edges = getAvailableEdges(state);
  if (edges.length === 0) return null;

  const scoring: DotsBoxesEdge[] = [];
  const safe: DotsBoxesEdge[] = [];
  const risky: DotsBoxesEdge[] = [];

  for (const edge of edges) {
    const res = applyDotsBoxesMove(state, edge);
    if (!res) continue;
    if (res.boxesCompleted > 0) {
      scoring.push(edge);
      continue;
    }
    // Check if this edge created a 3-sided box for the opponent
    let createsThree = false;
    const { size, hEdges, vEdges, boxes } = res.next;
    for (let r = 0; r < size && !createsThree; r++) {
      for (let c = 0; c < size; c++) {
        if (boxes[r][c] === 0 && countBoxEdges(hEdges, vEdges, r, c) === 3) {
          createsThree = true;
          break;
        }
      }
    }
    if (!createsThree) safe.push(edge);
    else risky.push(edge);
  }

  const pool = scoring.length > 0 ? scoring : safe.length > 0 ? safe : risky;
  return pool[Math.floor(rand() * pool.length)];
}
