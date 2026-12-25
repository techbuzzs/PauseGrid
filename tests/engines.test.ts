import { describe, expect, it } from 'vitest';
import {
  createEmptyBlockBoard,
  generateBlockTray,
  getPreviewClears,
  isBlockGameOver,
  placePieceAndClear,
  canPieceFitAnywhere,
} from '../src/lib/blockPuzzle';
import {
  computeAimPath,
  countBubbles,
  createEmptyBubbleGrid,
  findFloatingBubbles,
  findMatchCluster,
  generateLevelGrid,
} from '../src/lib/bubbleShooter';
import { CROSSWORD_PUZZLES, getDailyCrossword } from '../src/lib/crossword';
import { canMove2048, createInitial2048Board, move2048 } from '../src/lib/game2048';
import {
  chordMineCell,
  generateNoGuessMinefield,
  isLogicallySolvable,
  isMinesweeperWon,
  revealMineCell,
} from '../src/lib/minesweeper';
import {
  NONOGRAM_10X10,
  NONOGRAM_5X5,
  computeLineClues,
  getDailyNonogram,
  isLineClueSatisfied,
  isNonogramSolved,
} from '../src/lib/nonogram';
import {
  computeAllCandidates,
  countSolutions,
  findConflicts,
  generateDailySudoku,
} from '../src/lib/sudoku';
import {
  WORD_SEARCH_THEMES,
  generateWordSearch,
  getDailyWordSearchTheme,
  matchSelectedWord,
} from '../src/lib/wordSearch';

describe('Crossword (30 puzzles)', () => {
  it('validates every clue crossing and 30-day unique daily cycle', () => {
    expect(CROSSWORD_PUZZLES).toHaveLength(30);
    for (const p of CROSSWORD_PUZZLES) {
      for (const dir of ['across', 'down'] as const) {
        for (const cl of p.clues[dir]) {
          for (let i = 0; i < cl.answer.length; i++) {
            const r = cl.row + (dir === 'down' ? i : 0);
            const c = cl.col + (dir === 'across' ? i : 0);
            expect(p.grid[r][c]).toBe(cl.answer[i]);
          }
        }
      }
    }
    const dailyIds = new Set(
      Array.from({ length: 30 }, (_, i) => getDailyCrossword(`202612${String(i + 1).padStart(2, '0')}`).id)
    );
    expect(dailyIds.size).toBe(30);
  });
});

describe('Sudoku', () => {
  it('generates deterministic unique-solution boards and legal candidate notes', () => {
    for (const diff of ['easy', 'medium', 'hard'] as const) {
      const a = generateDailySudoku('20261225', diff);
      const b = generateDailySudoku('20261225', diff);
      expect(a.puzzle).toEqual(b.puzzle);
      expect(findConflicts(a.solution).size).toBe(0);
      expect(countSolutions(a.puzzle, 2)).toBe(1);
    }
    const sample = generateDailySudoku('20261225', 'easy');
    const cands = computeAllCandidates(sample.puzzle);
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if (sample.puzzle[r][c] === 0) {
          expect(cands[r][c]).toContain(sample.solution[r][c]);
        }
      }
    }
  });
});

describe('Word Search (30 themes)', () => {
  it('packs all 30 themes deterministically and supports reverse matches', () => {
    expect(WORD_SEARCH_THEMES).toHaveLength(30);
    for (const theme of WORD_SEARCH_THEMES) {
      const p1 = generateWordSearch(theme, '20261225');
      const p2 = generateWordSearch(theme, '20261225');
      expect(p1.grid).toEqual(p2.grid);
      expect(p1.placed).toHaveLength(theme.words.length);
      for (const pw of p1.placed) {
        const text = pw.cells.map(([r, c]) => p1.grid[r][c]).join('');
        expect(text).toBe(pw.word);
      }
      const rev = matchSelectedWord(p1, [...p1.placed[0].cells].reverse(), new Set());
      expect(rev?.word).toBe(p1.placed[0].word);
    }
    const daily = new Set(
      Array.from({ length: 30 }, (_, i) => getDailyWordSearchTheme(`202612${String(i + 1).padStart(2, '0')}`).id)
    );
    expect(daily.size).toBe(30);
  });
});

describe('Block Puzzle', () => {
  it('handles simultaneous cross-clear, combo scoring, fair trays, and game over', () => {
    const board = createEmptyBlockBoard();
    for (let c = 0; c < 7; c++) board[0][c] = 'sage';
    for (let r = 1; r < 8; r++) board[r][7] = 'slate';
    const dot = { id: 'dot', shape: [[0, 0]] as Array<[number, number]>, rows: 1, cols: 1, color: 'amber' as const };
    const prev = getPreviewClears(board, dot, 0, 7);
    expect(prev.rows).toEqual([0]);
    expect(prev.cols).toEqual([7]);
    const res = placePieceAndClear(board, dot, 0, 7, 1);
    expect(res.linesCount).toBe(2);
    expect(res.nextCombo).toBe(2);
    expect(res.clearedCells).toHaveLength(15);
    expect(res.nextBoard.every((r) => r.every((c) => c === null))).toBe(true);
    const tray = generateBlockTray(board);
    expect(tray.some((p) => canPieceFitAnywhere(board, p))).toBe(true);
    const full = createEmptyBlockBoard().map((r) => r.map(() => 'sage' as const));
    expect(isBlockGameOver(full, [dot])).toBe(true);
  });
});

describe('Bubble Shooter', () => {
  it('supports match-3 BFS, floating drops, and wall-bounce aim paths', () => {
    const g1 = generateLevelGrid(1);
    expect(countBubbles(g1)).toBeGreaterThanOrEqual(20);
    const aim = computeAimPath(g1, -Math.PI * 0.25);
    expect(aim.target).not.toBeNull();
    const g = createEmptyBubbleGrid();
    g[0][0] = 0;
    g[0][1] = 0;
    g[0][2] = 0;
    g[1][0] = 1;
    g[2][0] = 2;
    const match = findMatchCluster(g, 0, 1);
    expect(match).toHaveLength(3);
    for (const [r, c] of match) g[r][c] = null;
    expect(findFloatingBubbles(g)).toHaveLength(2);
  });
});

describe('2048 Merge (4x4 & 5x5 Zen)', () => {
  it('enforces single-merge-per-turn rules and supports 5x5 boards', () => {
    const b4 = [
      [2, 2, 2, 2],
      [4, 0, 4, 8],
      [0, 0, 0, 0],
      [2, 4, 8, 16],
    ];
    const left = move2048(b4, 'left');
    expect(left.board[0]).toEqual([4, 4, 0, 0]);
    expect(left.board[1]).toEqual([8, 8, 0, 0]);
    expect(left.scoreGained).toBe(16);
    expect(
      canMove2048([
        [2, 4, 2, 4],
        [4, 2, 4, 2],
        [2, 4, 2, 4],
        [4, 2, 4, 2],
      ])
    ).toBe(false);
    const b5 = createInitial2048Board(5);
    expect(b5).toHaveLength(5);
    expect(b5[0]).toHaveLength(5);
  });
});

describe('Nonogram (5x5 & 10x10)', () => {
  it('computes run-length clues accurately and detects completion', () => {
    expect(computeLineClues([0, 0, 0, 0, 0])).toEqual([0]);
    expect(computeLineClues([1, 1, 0, 1, 0])).toEqual([2, 1]);
    expect(NONOGRAM_5X5.length).toBeGreaterThanOrEqual(8);
    expect(NONOGRAM_10X10.length).toBeGreaterThanOrEqual(5);
    const daily = getDailyNonogram('20261225', 5);
    const solvedBoard = daily.solution.map((r) => r.map((v) => (v === 1 ? 1 : 2))) as (0 | 1 | 2)[][];
    expect(isNonogramSolved(solvedBoard, daily)).toBe(true);
    expect(isLineClueSatisfied(solvedBoard[0], daily.rowClues[0])).toBe(true);
  });
});

describe('No-Guess Minesweeper', () => {
  it('generates safe openings with flood fill and logical solvability check', () => {
    const grid = generateNoGuessMinefield('easy', 3, 3);
    expect(isLogicallySolvable(grid, 3, 3)).toBe(true);
    const open = revealMineCell(grid, 3, 3);
    expect(open.hitMine).toBe(false);
    expect(open.revealedCount).toBeGreaterThanOrEqual(4);
    expect(isMinesweeperWon(open.grid)).toBe(false);
    const chord = chordMineCell(open.grid, 3, 3);
    expect(chord.hitMine).toBe(false);
  });
});
