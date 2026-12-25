import type { BlockColorId, BlockPiece } from '../types/game';

export const BLOCK_BOARD_SIZE = 8;

const COLORS: BlockColorId[] = ['sage', 'slate', 'amber', 'terracotta', 'teal', 'olive'];

interface ShapeDef {
  cells: Array<[number, number]>;
  weight: number;
  color: BlockColorId;
}

const SHAPE_DEFS: ShapeDef[] = [
  // Small relaxing helpers
  { cells: [[0, 0]], weight: 4, color: 'amber' },
  { cells: [[0, 0], [0, 1]], weight: 5, color: 'teal' },
  { cells: [[0, 0], [1, 0]], weight: 5, color: 'teal' },

  // Triominoes
  { cells: [[0, 0], [0, 1], [0, 2]], weight: 6, color: 'sage' },
  { cells: [[0, 0], [1, 0], [2, 0]], weight: 6, color: 'sage' },
  { cells: [[0, 0], [1, 0], [1, 1]], weight: 5, color: 'terracotta' },
  { cells: [[0, 1], [1, 0], [1, 1]], weight: 5, color: 'terracotta' },
  { cells: [[0, 0], [0, 1], [1, 0]], weight: 5, color: 'terracotta' },
  { cells: [[0, 0], [0, 1], [1, 1]], weight: 5, color: 'terracotta' },

  // Squares & rectangles
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1]], weight: 8, color: 'amber' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2]], weight: 2, color: 'slate' },
  { cells: [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0], [2, 1]], weight: 2, color: 'slate' },
  {
    cells: [
      [0, 0], [0, 1], [0, 2],
      [1, 0], [1, 1], [1, 2],
      [2, 0], [2, 1], [2, 2],
    ],
    weight: 2,
    color: 'slate',
  },

  // Bars
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3]], weight: 4, color: 'olive' },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0]], weight: 4, color: 'olive' },
  { cells: [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], weight: 2, color: 'olive' },
  { cells: [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]], weight: 2, color: 'olive' },

  // Classic Tetrominoes
  { cells: [[0, 0], [0, 1], [0, 2], [1, 1]], weight: 4, color: 'sage' },
  { cells: [[0, 1], [1, 0], [1, 1], [2, 1]], weight: 4, color: 'sage' },
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1]], weight: 4, color: 'slate' },
  { cells: [[0, 1], [1, 1], [2, 0], [2, 1]], weight: 4, color: 'slate' },
  { cells: [[0, 0], [0, 1], [1, 1], [1, 2]], weight: 3, color: 'terracotta' },
  { cells: [[0, 1], [0, 2], [1, 0], [1, 1]], weight: 3, color: 'terracotta' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0]], weight: 3, color: 'teal' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 2]], weight: 3, color: 'teal' },

  // Big corner L (5 cells)
  { cells: [[0, 0], [1, 0], [2, 0], [2, 1], [2, 2]], weight: 2, color: 'amber' },
  { cells: [[0, 0], [0, 1], [0, 2], [1, 0], [2, 0]], weight: 2, color: 'amber' },
];

let pieceCounter = 0;

function makePiece(def: ShapeDef): BlockPiece {
  const rows = Math.max(...def.cells.map(([r]) => r)) + 1;
  const cols = Math.max(...def.cells.map(([, c]) => c)) + 1;
  pieceCounter += 1;
  return {
    id: `bp-${Date.now()}-${pieceCounter}-${Math.floor(Math.random() * 10000)}`,
    shape: def.cells.map(([r, c]) => [r, c]),
    rows,
    cols,
    color: def.color ?? COLORS[pieceCounter % COLORS.length],
  };
}

function pickWeightedDef(): ShapeDef {
  const total = SHAPE_DEFS.reduce((acc, d) => acc + d.weight, 0);
  let r = Math.random() * total;
  for (const def of SHAPE_DEFS) {
    r -= def.weight;
    if (r <= 0) return def;
  }
  return SHAPE_DEFS[0];
}

export function createEmptyBlockBoard(): Array<Array<BlockColorId | null>> {
  return Array.from({ length: BLOCK_BOARD_SIZE }, () =>
    Array<BlockColorId | null>(BLOCK_BOARD_SIZE).fill(null)
  );
}

export function canPlacePiece(
  board: Array<Array<BlockColorId | null>>,
  piece: BlockPiece,
  row: number,
  col: number
): boolean {
  for (const [dr, dc] of piece.shape) {
    const r = row + dr;
    const c = col + dc;
    if (r < 0 || r >= BLOCK_BOARD_SIZE || c < 0 || c >= BLOCK_BOARD_SIZE) return false;
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function canPieceFitAnywhere(
  board: Array<Array<BlockColorId | null>>,
  piece: BlockPiece
): boolean {
  for (let r = 0; r <= BLOCK_BOARD_SIZE - piece.rows; r++) {
    for (let c = 0; c <= BLOCK_BOARD_SIZE - piece.cols; c++) {
      if (canPlacePiece(board, piece, r, c)) return true;
    }
  }
  return false;
}

export function isBlockGameOver(
  board: Array<Array<BlockColorId | null>>,
  tray: Array<BlockPiece | null>
): boolean {
  const remaining = tray.filter((p): p is BlockPiece => p !== null);
  if (remaining.length === 0) return false;
  return remaining.every((piece) => !canPieceFitAnywhere(board, piece));
}

/** Generate 3 pieces, guaranteeing at least one fits on the current board for fair calm play. */
export function generateBlockTray(board: Array<Array<BlockColorId | null>>): Array<BlockPiece> {
  const tray: BlockPiece[] = [];
  for (let i = 0; i < 3; i++) {
    tray.push(makePiece(pickWeightedDef()));
  }
  if (!tray.some((p) => canPieceFitAnywhere(board, p))) {
    // Replace slot 0 with a guaranteed fitting small helper piece
    const helpers = SHAPE_DEFS.filter((d) => d.cells.length <= 3);
    const fit = helpers.find((d) => canPieceFitAnywhere(board, makePiece(d)));
    tray[0] = makePiece(fit ?? SHAPE_DEFS[0]);
  }
  return tray;
}

export function getPreviewClears(
  board: Array<Array<BlockColorId | null>>,
  piece: BlockPiece,
  row: number,
  col: number
): { rows: number[]; cols: number[] } {
  if (!canPlacePiece(board, piece, row, col)) return { rows: [], cols: [] };
  const temp = board.map((r) => [...r]);
  for (const [dr, dc] of piece.shape) {
    temp[row + dr][col + dc] = piece.color;
  }
  const rows: number[] = [];
  const cols: number[] = [];
  for (let r = 0; r < BLOCK_BOARD_SIZE; r++) {
    if (temp[r].every((cell) => cell !== null)) rows.push(r);
  }
  for (let c = 0; c < BLOCK_BOARD_SIZE; c++) {
    if (temp.every((r) => r[c] !== null)) cols.push(c);
  }
  return { rows, cols };
}

export interface PlaceResult {
  nextBoard: Array<Array<BlockColorId | null>>;
  clearedRows: number[];
  clearedCols: number[];
  clearedCells: Array<[number, number]>;
  linesCount: number;
  pointsEarned: number;
  nextCombo: number;
}

export function placePieceAndClear(
  board: Array<Array<BlockColorId | null>>,
  piece: BlockPiece,
  row: number,
  col: number,
  prevCombo: number
): PlaceResult {
  const nextBoard = board.map((r) => [...r]);
  for (const [dr, dc] of piece.shape) {
    nextBoard[row + dr][col + dc] = piece.color;
  }

  const clearedRows: number[] = [];
  const clearedCols: number[] = [];
  for (let r = 0; r < BLOCK_BOARD_SIZE; r++) {
    if (nextBoard[r].every((cell) => cell !== null)) clearedRows.push(r);
  }
  for (let c = 0; c < BLOCK_BOARD_SIZE; c++) {
    if (nextBoard.every((r) => r[c] !== null)) clearedCols.push(c);
  }

  const clearedSet = new Set<string>();
  const clearedCells: Array<[number, number]> = [];
  for (const r of clearedRows) {
    for (let c = 0; c < BLOCK_BOARD_SIZE; c++) {
      const k = `${r},${c}`;
      if (!clearedSet.has(k)) {
        clearedSet.add(k);
        clearedCells.push([r, c]);
      }
    }
  }
  for (const c of clearedCols) {
    for (let r = 0; r < BLOCK_BOARD_SIZE; r++) {
      const k = `${r},${c}`;
      if (!clearedSet.has(k)) {
        clearedSet.add(k);
        clearedCells.push([r, c]);
      }
    }
  }

  for (const [r, c] of clearedCells) {
    nextBoard[r][c] = null;
  }

  const linesCount = clearedRows.length + clearedCols.length;
  const nextCombo = linesCount > 0 ? prevCombo + 1 : 0;
  const placementPoints = piece.shape.length * 10;
  const lineBonus = linesCount > 0 ? linesCount * linesCount * 80 * Math.min(nextCombo, 5) : 0;
  const isBoardEmpty = nextBoard.every((r) => r.every((cell) => cell === null));
  const clearAllBonus = isBoardEmpty ? 300 : 0;

  return {
    nextBoard,
    clearedRows,
    clearedCols,
    clearedCells,
    linesCount,
    pointsEarned: placementPoints + lineBonus + clearAllBonus,
    nextCombo,
  };
}
