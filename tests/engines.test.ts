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
import {
  COPTER_X,
  checkCopterCollision,
  createInitialCopterState,
  stepCopter,
} from '../src/lib/copter';
import { CROSSWORD_PUZZLES, getDailyCrossword } from '../src/lib/crossword';
import {
  applyDotsBoxesMove,
  chooseAiEdge,
  createDotsBoxesState,
} from '../src/lib/dotsBoxes';
import {
  BASKET_Y,
  EGGS_PER_LEVEL,
  GROUND_Y,
  createInitialEggCatchState,
  getEggSpeedForLevel,
  stepEggCatch,
} from '../src/lib/eggCatch';
import {
  applyPour,
  canPour,
  generateColorSortLevel,
  isColorSortSolved,
} from '../src/lib/colorSort';
import {
  LUDO_FINISH_STEP,
  applyLudoMove,
  applyLudoRoll,
  chooseLudoAiMove,
  createInitialLudoState,
  getLudoHopPath,
  getLegalTokenMoves,
} from '../src/lib/ludo';
import {
  CLEAN_WORD_NEST_PUZZLES,
  getDailyWordNestPuzzle,
  getTwoLetterHints,
  isWordNestPangram,
  validateWordNestGuess,
} from '../src/lib/wordNest';
import {
  evaluateWordieGuess,
  getDailyWordieTarget,
  isValidWordieGuess,
} from '../src/lib/wordie';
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
import { GAME_GUIDES } from '../src/lib/guides';
import {
  createMemoryMatchDeck,
  createMemoryMatchProgress,
  isMemoryMatchComplete,
} from '../src/lib/memoryMatch';
import {
  autoMoveCard,
  canPlaceOnFoundation,
  canPlaceOnTableau,
  dealSolitaire,
  drawFromStock,
  isSolitaireWon,
} from '../src/lib/solitaire';
import {
  WORD_SEARCH_THEMES,
  generateWordSearch,
  getDailyWordSearchTheme,
  matchSelectedWord,
} from '../src/lib/wordSearch';

describe('Crossword (90 puzzles)', () => {
  it('validates every clue crossing and 90-day unique daily cycle', () => {
    expect(CROSSWORD_PUZZLES).toHaveLength(90);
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
    const baseMs = Date.UTC(2026, 0, 1);
    const dailyIds = new Set(
      Array.from({ length: 90 }, (_, i) => {
        const d = new Date(baseMs + i * 86400000);
        const key = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
        return getDailyCrossword(key).id;
      })
    );
    expect(dailyIds.size).toBe(90);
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
    expect(NONOGRAM_5X5).toHaveLength(20);
    expect(NONOGRAM_10X10).toHaveLength(12);
    for (const p of [...NONOGRAM_5X5, ...NONOGRAM_10X10]) {
      expect(p.solution).toHaveLength(p.size);
      expect(p.solution.every((r) => r.length === p.size)).toBe(true);
    }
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

describe('Memory Match (4x4 & 4x5)', () => {
  it('creates exact matching icon pairs and detects completion', () => {
    for (const size of [16, 20] as const) {
      const deck = createMemoryMatchDeck(size, 42);
      expect(deck).toHaveLength(size);
      const counts = new Map<number, number>();
      for (const card of deck) counts.set(card.symbolId, (counts.get(card.symbolId) ?? 0) + 1);
      expect(counts.size).toBe(size / 2);
      for (const v of counts.values()) expect(v).toBe(2);
    }
    const prog = createMemoryMatchProgress(16, 123);
    expect(isMemoryMatchComplete(prog.cards)).toBe(false);
    expect(isMemoryMatchComplete(prog.cards.map((c) => ({ ...c, matched: true })))).toBe(true);
  });
});

describe('Klondike Solitaire (Draw-1)', () => {
  it('deals 52 unique cards, enforces legal moves, draws/recycles stock, and auto-moves', () => {
    const s = dealSolitaire(2026);
    const allCards = [...s.stock, ...s.waste, ...s.foundations.flat(), ...s.tableau.flat()];
    expect(allCards).toHaveLength(52);
    expect(new Set(allCards.map((c) => c.id)).size).toBe(52);
    expect(s.tableau.map((c) => c.length)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(s.tableau.every((col) => col[col.length - 1].faceUp)).toBe(true);
    expect(s.stock).toHaveLength(24);
    expect(isSolitaireWon(s)).toBe(false);

    // Legal foundation and tableau placement checks
    expect(canPlaceOnFoundation({ id: 'h-1', suit: 'hearts', rank: 1, faceUp: true }, [])).toBe(true);
    expect(canPlaceOnFoundation({ id: 'h-2', suit: 'hearts', rank: 2, faceUp: true }, [])).toBe(false);
    expect(
      canPlaceOnTableau(
        { id: 'c-5', suit: 'clubs', rank: 5, faceUp: true },
        [{ id: 'h-6', suit: 'hearts', rank: 6, faceUp: true }]
      )
    ).toBe(true);
    expect(
      canPlaceOnTableau(
        { id: 'd-5', suit: 'diamonds', rank: 5, faceUp: true },
        [{ id: 'h-6', suit: 'hearts', rank: 6, faceUp: true }]
      )
    ).toBe(false);

    // Draw & recycle all 24 stock cards
    let cur = s;
    for (let i = 0; i < 24; i++) {
      const next = drawFromStock(cur);
      expect(next).not.toBeNull();
      cur = next!;
    }
    expect(cur.stock).toHaveLength(0);
    expect(cur.waste).toHaveLength(24);
    const recycled = drawFromStock(cur)!;
    expect(recycled.stock).toHaveLength(24);
    expect(recycled.waste).toHaveLength(0);

    // Auto-move accepts an Ace straight to foundation
    const testState = {
      ...s,
      waste: [{ id: 'spades-1', suit: 'spades' as const, rank: 1, faceUp: true }],
    };
    const moved = autoMoveCard(testState, { zone: 'waste' });
    expect(moved).not.toBeNull();
    expect(moved!.foundations[0]).toHaveLength(1);
  });
});

describe('How to Play guides', () => {
  it('provides concise instructions for all 17 games', () => {
    expect(Object.keys(GAME_GUIDES)).toHaveLength(17);
    for (const guide of Object.values(GAME_GUIDES)) {
      expect(guide.title.length).toBeGreaterThan(2);
      expect(guide.steps.length).toBeGreaterThanOrEqual(3);
      expect(guide.tip.length).toBeGreaterThan(10);
    }
  });
});

describe('Copter (Classic Cave Flier)', () => {
  it('ascends when holding, descends on release, advances distance, and detects collisions', () => {
    const init = createInitialCopterState();
    expect(init.status).toBe('ready');

    let playing = { ...init, status: 'playing' as const, holding: true };
    const startY = playing.y;
    for (let i = 0; i < 6; i++) {
      playing = stepCopter(playing, 0.016, () => 0.5);
    }
    expect(playing.y).toBeLessThan(startY);
    expect(playing.distance).toBeGreaterThan(0);

    let falling = { ...playing, holding: false, vy: 0 };
    const peakY = falling.y;
    for (let i = 0; i < 12; i++) {
      falling = stepCopter(falling, 0.016, () => 0.5);
    }
    expect(falling.y).toBeGreaterThan(peakY);

    // Obstacle collision check
    const hitState = {
      ...init,
      status: 'playing' as const,
      obstacles: [{ x: COPTER_X - 10, y: init.y - 20, width: 22, height: 50 }],
    };
    expect(checkCopterCollision(hitState)).toBe(true);
  });
});

describe('Wordie (5-letter Daily Word)', () => {
  it('evaluates duplicate letters accurately and validates curated word list', () => {
    const daily = getDailyWordieTarget('20261228');
    expect(daily).toHaveLength(5);
    expect(isValidWordieGuess(daily)).toBe(true);
    expect(isValidWordieGuess('ZZZZZ')).toBe(false);

    // Duplicate letter handling: target = 'APPLE', guess = 'PAPER'
    // P(0): present, A(1): present, P(2): correct, E(3): present, R(4): absent
    expect(evaluateWordieGuess('PAPER', 'APPLE')).toEqual([
      'present',
      'present',
      'correct',
      'present',
      'absent',
    ]);
    // Extra duplicate beyond target count: target = 'CRANE', guess = 'EERIE' -> E(0) absent, E(1) absent, E(4) correct
    expect(evaluateWordieGuess('EERIE', 'CRANE')).toEqual([
      'absent',
      'absent',
      'present',
      'absent',
      'correct',
    ]);
  });
});

describe('Dots & Boxes', () => {
  it('awards boxes and bonus turns on 4th edge, and AI claims open 3-sided boxes', () => {
    let state = createDotsBoxesState(4, 'ai');
    // Draw 3 edges of box (0,0)
    state = applyDotsBoxesMove(state, { dir: 'h', r: 0, c: 0 })!.next;
    expect(state.currentPlayer).toBe(2);
    state = applyDotsBoxesMove(state, { dir: 'h', r: 1, c: 0 })!.next;
    expect(state.currentPlayer).toBe(1);
    state = applyDotsBoxesMove(state, { dir: 'v', r: 0, c: 0 })!.next;
    expect(state.currentPlayer).toBe(2);

    // AI should pick the 4th edge { dir: 'v', r: 0, c: 1 } to claim box (0,0)
    const aiPick = chooseAiEdge(state);
    expect(aiPick).toEqual({ dir: 'v', r: 0, c: 1 });
    const scored = applyDotsBoxesMove(state, aiPick!)!;
    expect(scored.boxesCompleted).toBe(1);
    expect(scored.next.scores).toEqual([0, 1]);
    expect(scored.next.currentPlayer).toBe(2); // bonus turn
  });
});

describe('Easter Egg Catch', () => {
  it('increases speed per level, awards catch points, levels up, and deducts lives on miss', () => {
    expect(getEggSpeedForLevel(2)).toBeGreaterThan(getEggSpeedForLevel(1));
    expect(getEggSpeedForLevel(5)).toBeGreaterThan(getEggSpeedForLevel(3));

    const init = createInitialEggCatchState();
    const playing = {
      ...init,
      status: 'playing' as const,
      caughtCount: EGGS_PER_LEVEL - 1,
      eggs: [
        {
          id: 1,
          x: init.basketX,
          y: BASKET_Y - 12,
          vy: 200,
          radiusX: 12,
          radiusY: 16,
          kind: 'gold' as const,
          wobblePhase: 0,
        },
      ],
    };
    const caughtRes = stepEggCatch(playing, 0.03, () => 0.5);
    expect(caughtRes.events.caught).toBe(1);
    expect(caughtRes.events.leveledUp).toBe(true);
    expect(caughtRes.next.level).toBe(2);
    expect(caughtRes.next.score).toBe(30);

    // Missing an egg on the ground deducts 1 life
    const missState = {
      ...init,
      status: 'playing' as const,
      lives: 1,
      eggs: [
        {
          id: 2,
          x: 20,
          y: GROUND_Y - 10,
          vy: 200,
          radiusX: 12,
          radiusY: 16,
          kind: 'sage' as const,
          wobblePhase: 0,
        },
      ],
    };
    const missRes = stepEggCatch(missState, 0.03, () => 0.5);
    expect(missRes.events.missed).toBe(1);
    expect(missRes.next.lives).toBe(0);
    expect(missRes.events.gameOverNow).toBe(true);
  });
});

describe('Word Nest engine', () => {
  it('provides 30+ verified puzzles with 7 unique letters and guaranteed pangrams', () => {
    expect(CLEAN_WORD_NEST_PUZZLES.length).toBeGreaterThanOrEqual(30);
    const seenIds = new Set<string>();
    for (const puzzle of CLEAN_WORD_NEST_PUZZLES) {
      expect(seenIds.has(puzzle.id)).toBe(false);
      seenIds.add(puzzle.id);
      const allowed = new Set([puzzle.center, ...puzzle.outer]);
      expect(puzzle.outer.length).toBe(6);
      expect(allowed.size).toBe(7);
      expect(puzzle.words.length).toBeGreaterThanOrEqual(12);
      expect(puzzle.pangrams.length).toBeGreaterThanOrEqual(1);
      for (const word of puzzle.words) {
        expect(word.length).toBeGreaterThanOrEqual(4);
        expect(word.includes(puzzle.center)).toBe(true);
        expect([...word].every((ch) => allowed.has(ch))).toBe(true);
      }
      for (const pg of puzzle.pangrams) {
        expect(isWordNestPangram(puzzle, pg)).toBe(true);
      }
    }
    const p = getDailyWordNestPuzzle('20261228');
    const ok = validateWordNestGuess(p, p.pangrams[0], []);
    expect(ok.ok).toBe(true);
  });
});

describe('Color Sort engine', () => {
  it('generates unsolved levels and pours matching layers cleanly', () => {
    const { tubes, capacity } = generateColorSortLevel(1);
    expect(isColorSortSolved(tubes, capacity)).toBe(false);
    expect(canPour(tubes, 0, tubes.length - 1, capacity)).toBe(true);
    const res = applyPour(tubes, 0, tubes.length - 1, capacity);
    expect(res).not.toBeNull();
    expect(res!.movedCount).toBeGreaterThanOrEqual(1);
  });
});

describe('Ludo engine', () => {
  it('requires a 6 to exit yard and supports AI move selection', () => {
    const start = createInitialLudoState('ai');
    expect(getLegalTokenMoves(start, 0, 4)).toEqual([]);
    const rolled = applyLudoRoll(start, 6);
    expect(rolled.phase).toBe('move');
    const moved = applyLudoMove(rolled, 0);
    expect(moved.nextState.tokens[0][0]).toBe(0);
    expect(moved.nextState.currentTurnIdx).toBe(0); // bonus roll on 6
    expect(LUDO_FINISH_STEP).toBe(57);
    const aiPick = chooseLudoAiMove(applyLudoRoll(createInitialLudoState('ai'), 6));
    expect(aiPick).toBe(0);
  });
});

describe('Enhancement helpers (hints, 3P Ludo, hop path)', () => {
  it('computes accurate Word Nest two-letter prefix hints', () => {
    const p = getDailyWordNestPuzzle('20261228');
    const firstWord = p.words[0];
    const hints = getTwoLetterHints(p, [firstWord]);
    const entry = hints.find((h) => h.prefix === firstWord.slice(0, 2));
    expect(entry).toBeDefined();
    expect(entry!.remaining).toBe(entry!.total - 1);
  });

  it('supports Ludo 3P mode and step-by-step hop paths', () => {
    const game3p = createInitialLudoState('pvp3');
    expect(game3p.activePlayers).toEqual([0, 1, 2]);
    expect(getLudoHopPath(-1, 6)).toEqual([0]);
    expect(getLudoHopPath(2, 4)).toEqual([3, 4, 5, 6]);
  });
});
