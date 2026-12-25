import type { BubbleColorId } from '../types/game';

export const BUBBLE_CANVAS_W = 360;
export const BUBBLE_CANVAS_H = 500;
export const BUBBLE_RADIUS = 21;
export const BUBBLE_DIAMETER = BUBBLE_RADIUS * 2;
export const BUBBLE_ROW_STEP = BUBBLE_RADIUS * Math.sqrt(3); // ~36.37
export const BUBBLE_TOP_OFFSET = 14 + BUBBLE_RADIUS; // 35
export const BUBBLE_LEFT_OFFSET = (BUBBLE_CANVAS_W - 8 * BUBBLE_DIAMETER) / 2 + BUBBLE_RADIUS; // 33
export const BUBBLE_COLS_EVEN = 8;
export const BUBBLE_COLS_ODD = 7;
export const BUBBLE_MAX_ROWS = 12;
export const BUBBLE_DANGER_ROW = 10;
export const SHOOTER_X = BUBBLE_CANVAS_W / 2;
export const SHOOTER_Y = 462;
export const SHOTS_PER_DROP = 6;

export interface BubblePaletteEntry {
  name: string;
  fill: string;
  shade: string;
  highlight: string;
  stroke: string;
}

export const BUBBLE_PALETTE: Record<'light' | 'dark', Record<BubbleColorId, BubblePaletteEntry>> = {
  light: {
    0: { name: 'Sage', fill: '#5CA68E', shade: '#3C7E69', highlight: '#B6E1D2', stroke: '#2F6856' },
    1: { name: 'Slate', fill: '#5D92B8', shade: '#3E6E91', highlight: '#B8D6EB', stroke: '#325A78' },
    2: { name: 'Peach', fill: '#DD8D68', shade: '#BA6A47', highlight: '#F6CCB6', stroke: '#9E5535' },
    3: { name: 'Honey', fill: '#DFB158', shade: '#B98C35', highlight: '#F7E1B0', stroke: '#9C7327' },
    4: { name: 'Berry', fill: '#C27485', shade: '#9A5161', highlight: '#EAC2CB', stroke: '#82404F' },
  },
  dark: {
    0: { name: 'Sage', fill: '#69B99F', shade: '#3F8670', highlight: '#C2EBDC', stroke: '#2B6150' },
    1: { name: 'Slate', fill: '#75AED8', shade: '#467BA3', highlight: '#C7E3F6', stroke: '#315978' },
    2: { name: 'Peach', fill: '#E59B78', shade: '#B76846', highlight: '#F8D4C2', stroke: '#8E4B2E' },
    3: { name: 'Honey', fill: '#E8BC67', shade: '#B88D38', highlight: '#FAE6BD', stroke: '#8F6A23' },
    4: { name: 'Berry', fill: '#D28395', shade: '#9C5062', highlight: '#F0CAD3', stroke: '#7B3949' },
  },
};

export function colsForRow(row: number): number {
  return row % 2 === 0 ? BUBBLE_COLS_EVEN : BUBBLE_COLS_ODD;
}

export function cellCenter(row: number, col: number): { x: number; y: number } {
  const offsetX = row % 2 === 1 ? BUBBLE_RADIUS : 0;
  return {
    x: BUBBLE_LEFT_OFFSET + offsetX + col * BUBBLE_DIAMETER,
    y: BUBBLE_TOP_OFFSET + row * BUBBLE_ROW_STEP,
  };
}

export function createEmptyBubbleGrid(): Array<Array<BubbleColorId | null>> {
  return Array.from({ length: BUBBLE_MAX_ROWS }, (_, r) =>
    Array<BubbleColorId | null>(colsForRow(r)).fill(null)
  );
}

export function cloneBubbleGrid(grid: Array<Array<BubbleColorId | null>>): Array<Array<BubbleColorId | null>> {
  return grid.map((row) => [...row]);
}

export function getNeighbors(row: number, col: number): Array<[number, number]> {
  const isOdd = row % 2 === 1;
  const deltas: Array<[number, number]> = isOdd
    ? [
        [0, -1], [0, 1],
        [-1, 0], [-1, 1],
        [1, 0], [1, 1],
      ]
    : [
        [0, -1], [0, 1],
        [-1, -1], [-1, 0],
        [1, -1], [1, 0],
      ];
  const out: Array<[number, number]> = [];
  for (const [dr, dc] of deltas) {
    const nr = row + dr;
    const nc = col + dc;
    if (nr >= 0 && nr < BUBBLE_MAX_ROWS && nc >= 0 && nc < colsForRow(nr)) {
      out.push([nr, nc]);
    }
  }
  return out;
}

/** Generate a calm, symmetric opening pattern for the given level. */
export function generateLevelGrid(level: number): Array<Array<BubbleColorId | null>> {
  const grid = createEmptyBubbleGrid();
  const colorCount = level === 1 ? 4 : 5;
  const filledRows = Math.min(4 + Math.floor((level - 1) / 2), 6);

  for (let r = 0; r < filledRows; r++) {
    const cols = colsForRow(r);
    for (let c = 0; c < cols; c++) {
      // Gentle ornamental gaps on lower rows for instant satisfying bank shots
      if (r === filledRows - 1 && level % 2 === 1 && (c === 0 || c === cols - 1)) {
        continue;
      }
      if (r === filledRows - 1 && level % 2 === 0 && c === Math.floor(cols / 2)) {
        continue;
      }
      // Cluster-friendly pseudo-pattern so early shots feel rewarding
      const band = Math.floor((c + (r % 2) + level) / 2);
      const color = ((band + r) % colorCount) as BubbleColorId;
      grid[r][c] = color;
    }
  }
  return grid;
}

export function getActiveColors(grid: Array<Array<BubbleColorId | null>>): BubbleColorId[] {
  const set = new Set<BubbleColorId>();
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) set.add(cell);
    }
  }
  return Array.from(set);
}

export function pickPlayableColor(
  grid: Array<Array<BubbleColorId | null>>,
  fallbackMax = 4
): BubbleColorId {
  const active = getActiveColors(grid);
  if (active.length === 0) {
    return Math.floor(Math.random() * fallbackMax) as BubbleColorId;
  }
  return active[Math.floor(Math.random() * active.length)];
}

export function countBubbles(grid: Array<Array<BubbleColorId | null>>): number {
  let total = 0;
  for (const row of grid) {
    for (const cell of row) {
      if (cell !== null) total++;
    }
  }
  return total;
}

export function findNearestEmptyCell(
  grid: Array<Array<BubbleColorId | null>>,
  x: number,
  y: number
): [number, number] | null {
  let best: [number, number] | null = null;
  let bestDistSq = Infinity;
  for (let r = 0; r < BUBBLE_MAX_ROWS; r++) {
    const cols = colsForRow(r);
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] !== null) continue;
      const center = cellCenter(r, c);
      const dx = center.x - x;
      const dy = center.y - y;
      const dSq = dx * dx + dy * dy;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = [r, c];
      }
    }
  }
  return best;
}

export function findMatchCluster(
  grid: Array<Array<BubbleColorId | null>>,
  startRow: number,
  startCol: number
): Array<[number, number]> {
  const color = grid[startRow]?.[startCol];
  if (color === null || color === undefined) return [];
  const visited = new Set<string>([`${startRow},${startCol}`]);
  const queue: Array<[number, number]> = [[startRow, startCol]];
  const cluster: Array<[number, number]> = [];

  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    cluster.push([r, c]);
    for (const [nr, nc] of getNeighbors(r, c)) {
      const k = `${nr},${nc}`;
      if (!visited.has(k) && grid[nr][nc] === color) {
        visited.add(k);
        queue.push([nr, nc]);
      }
    }
  }
  return cluster;
}

export function findFloatingBubbles(grid: Array<Array<BubbleColorId | null>>): Array<[number, number]> {
  const anchored = new Set<string>();
  const queue: Array<[number, number]> = [];
  for (let c = 0; c < colsForRow(0); c++) {
    if (grid[0][c] !== null) {
      anchored.add(`0,${c}`);
      queue.push([0, c]);
    }
  }
  while (queue.length > 0) {
    const [r, c] = queue.shift()!;
    for (const [nr, nc] of getNeighbors(r, c)) {
      const k = `${nr},${nc}`;
      if (!anchored.has(k) && grid[nr][nc] !== null) {
        anchored.add(k);
        queue.push([nr, nc]);
      }
    }
  }
  const floating: Array<[number, number]> = [];
  for (let r = 0; r < BUBBLE_MAX_ROWS; r++) {
    for (let c = 0; c < colsForRow(r); c++) {
      if (grid[r][c] !== null && !anchored.has(`${r},${c}`)) {
        floating.push([r, c]);
      }
    }
  }
  return floating;
}

/** Add a fresh calm row at the top, shifting existing rows down by 1. */
export function pushTopRow(
  grid: Array<Array<BubbleColorId | null>>,
  level: number
): { nextGrid: Array<Array<BubbleColorId | null>>; hitDanger: boolean } {
  const nextGrid = createEmptyBubbleGrid();
  const colorCount = level === 1 ? 4 : 5;
  const active = getActiveColors(grid);
  const pool: BubbleColorId[] =
    active.length >= 2 ? active : (Array.from({ length: colorCount }, (_, i) => i as BubbleColorId));

  // Shift down keeping column parity alignment clean
  for (let r = BUBBLE_MAX_ROWS - 1; r >= 1; r--) {
    const srcCols = colsForRow(r - 1);
    const dstCols = colsForRow(r);
    for (let c = 0; c < Math.min(srcCols, dstCols); c++) {
      nextGrid[r][c] = grid[r - 1][c];
    }
  }
  for (let c = 0; c < colsForRow(0); c++) {
    nextGrid[0][c] = pool[Math.floor(Math.random() * pool.length)];
  }
  return {
    nextGrid,
    hitDanger: isDangerCrossed(nextGrid),
  };
}

export function isDangerCrossed(grid: Array<Array<BubbleColorId | null>>): boolean {
  for (let r = BUBBLE_DANGER_ROW; r < BUBBLE_MAX_ROWS; r++) {
    if (grid[r].some((cell) => cell !== null)) return true;
  }
  return false;
}

/** Compute dotted wall-bounce aim preview from shooter angle (in radians, negative Y direction). */
export function computeAimPath(
  grid: Array<Array<BubbleColorId | null>>,
  angleRad: number,
  maxSteps = 120
): { points: Array<{ x: number; y: number }>; target: [number, number] | null } {
  const step = 6;
  let x = SHOOTER_X;
  let y = SHOOTER_Y;
  let dx = Math.cos(angleRad) * step;
  const dy = Math.sin(angleRad) * step;
  const minX = BUBBLE_RADIUS + 4;
  const maxX = BUBBLE_CANVAS_W - BUBBLE_RADIUS - 4;
  const hitDistSq = (BUBBLE_DIAMETER - 5) * (BUBBLE_DIAMETER - 5);
  const points: Array<{ x: number; y: number }> = [{ x, y }];

  for (let i = 0; i < maxSteps; i++) {
    x += dx;
    y += dy;
    if (x <= minX) {
      x = minX + (minX - x);
      dx = -dx;
    } else if (x >= maxX) {
      x = maxX - (x - maxX);
      dx = -dx;
    }
    if (y <= BUBBLE_TOP_OFFSET) {
      points.push({ x, y: BUBBLE_TOP_OFFSET });
      return { points, target: findNearestEmptyCell(grid, x, BUBBLE_TOP_OFFSET) };
    }
    // Check collision with existing bubble
    let hit = false;
    for (let r = 0; r < BUBBLE_MAX_ROWS; r++) {
      const cols = colsForRow(r);
      for (let c = 0; c < cols; c++) {
        if (grid[r][c] === null) continue;
        const center = cellCenter(r, c);
        const cx = x - center.x;
        const cy = y - center.y;
        if (cx * cx + cy * cy <= hitDistSq) {
          hit = true;
          break;
        }
      }
      if (hit) break;
    }
    if (hit) {
      points.push({ x, y });
      return { points, target: findNearestEmptyCell(grid, x, y) };
    }
    if (i % 3 === 0) points.push({ x, y });
  }
  return { points, target: null };
}
