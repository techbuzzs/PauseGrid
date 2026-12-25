import {
  ArrowLeftRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Delete,
  Eye,
  List,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import {
  createEmptyCellStatus,
  createEmptyEntries,
  findClueForCell,
  getCellNumbers,
  getClueCells,
  getCrosswordById,
  getOrderedClues,
  isBlackCell,
  isClueFilled,
  isPuzzleSolved,
} from '../lib/crossword';
import { formatDuration, getTodayKey } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  getActiveStreak,
  loadCrosswordProgress,
  loadCrosswordStats,
  recordCrosswordWin,
  saveCrosswordProgress,
} from '../lib/storage';
import type { AppSettings, ClueDirection, CrosswordCellStatus, CrosswordProgress } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

const KB_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M'],
];

interface CrosswordGameProps {
  puzzleId: string;
  isDaily: boolean;
  todayKey: string;
  settings: AppSettings;
  onBack: () => void;
  onOpenArchive: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function CrosswordGame(props: CrosswordGameProps) {
  return <CrosswordSession key={props.puzzleId} {...props} />;
}

function CrosswordSession({
  puzzleId,
  isDaily,
  todayKey,
  settings,
  onBack,
  onOpenArchive,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: CrosswordGameProps) {
  const puzzle = useMemo(() => getCrosswordById(puzzleId), [puzzleId]);
  const cellNumbers = useMemo(() => getCellNumbers(puzzle), [puzzle]);
  const orderedClues = useMemo(() => getOrderedClues(puzzle), [puzzle]);

  const initialProgress = useMemo<CrosswordProgress>(() => {
    const saved = loadCrosswordProgress(puzzle.id);
    if (saved) return saved;
    return {
      puzzleId: puzzle.id,
      entries: createEmptyEntries(),
      cellStatus: createEmptyCellStatus(),
      elapsedSeconds: 0,
      completed: false,
      assistsUsed: 0,
      isDaily,
      dateKey: isDaily ? todayKey : undefined,
    };
  }, [puzzle.id, isDaily, todayKey]);

  const [entries, setEntries] = useState<string[][]>(initialProgress.entries);
  const [cellStatus, setCellStatus] = useState<CrosswordCellStatus[][]>(initialProgress.cellStatus);
  const [completed, setCompleted] = useState<boolean>(initialProgress.completed);
  const [assistsUsed, setAssistsUsed] = useState<number>(initialProgress.assistsUsed);
  const [showWinSheet, setShowWinSheet] = useState<boolean>(false);
  const [streakCount, setStreakCount] = useState<number>(() => getActiveStreak(loadCrosswordStats(), todayKey));
  const [popover, setPopover] = useState<'none' | 'check' | 'reveal'>('none');
  const [showClueList, setShowClueList] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [lastPopKey, setLastPopKey] = useState<string>('');

  const toastTimerRef = useRef<number | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  const firstClue = orderedClues[0];
  const [direction, setDirection] = useState<ClueDirection>(firstClue.direction);
  const [selected, setSelected] = useState<[number, number]>([firstClue.clue.row, firstClue.clue.col]);

  const [elapsedSeconds, setElapsedSeconds] = useTimer(initialProgress.elapsedSeconds, !completed);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1800);
  }, []);

  // Persist progress automatically
  useEffect(() => {
    saveCrosswordProgress({
      puzzleId: puzzle.id,
      entries,
      cellStatus,
      elapsedSeconds,
      completed,
      completedAt: completed ? Date.now() : undefined,
      assistsUsed,
      isDaily,
      dateKey: isDaily ? todayKey : undefined,
    });
  }, [puzzle.id, entries, cellStatus, elapsedSeconds, completed, assistsUsed, isDaily, todayKey]);

  // Close popover on outside tap
  useEffect(() => {
    if (popover === 'none') return;
    const onDown = (e: PointerEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) {
        setPopover('none');
      }
    };
    window.addEventListener('pointerdown', onDown);
    return () => window.removeEventListener('pointerdown', onDown);
  }, [popover]);

  const activeClue = useMemo(() => {
    return (
      findClueForCell(puzzle, selected[0], selected[1], direction) ??
      findClueForCell(puzzle, selected[0], selected[1], direction === 'across' ? 'down' : 'across') ??
      orderedClues[0].clue
    );
  }, [puzzle, selected, direction, orderedClues]);

  const activeDirection: ClueDirection = useMemo(() => {
    if (findClueForCell(puzzle, selected[0], selected[1], direction)) return direction;
    return direction === 'across' ? 'down' : 'across';
  }, [puzzle, selected, direction]);

  const activeWordCells = useMemo(() => {
    return getClueCells(activeClue, activeDirection);
  }, [activeClue, activeDirection]);

  const activeWordSet = useMemo(() => {
    return new Set(activeWordCells.map(([r, c]) => `${r},${c}`));
  }, [activeWordCells]);

  const checkSolvedAndFinish = useCallback(
    (nextEntries: string[][], nextAssists: number) => {
      if (completed) return;
      if (isPuzzleSolved(puzzle, nextEntries)) {
        setCompleted(true);
        const updatedStats = recordCrosswordWin(
          elapsedSeconds,
          isDaily,
          isDaily ? todayKey : getTodayKey()
        );
        setStreakCount(getActiveStreak(updatedStats, todayKey));
        feedback('win', 'success');
        setShowWinSheet(true);
        saveCrosswordProgress({
          puzzleId: puzzle.id,
          entries: nextEntries,
          cellStatus,
          elapsedSeconds,
          completed: true,
          completedAt: Date.now(),
          assistsUsed: nextAssists,
          isDaily,
          dateKey: isDaily ? todayKey : undefined,
        });
      }
    },
    [completed, puzzle, elapsedSeconds, isDaily, todayKey, cellStatus]
  );

  /** Tap a grid cell — tapping selected intersection toggles Across/Down! */
  const handleCellTap = useCallback(
    (r: number, c: number) => {
      if (isBlackCell(puzzle, r, c)) return;
      setPopover('none');
      const hasAcross = Boolean(findClueForCell(puzzle, r, c, 'across'));
      const hasDown = Boolean(findClueForCell(puzzle, r, c, 'down'));

      if (selected[0] === r && selected[1] === c) {
        if (hasAcross && hasDown) {
          setDirection(activeDirection === 'across' ? 'down' : 'across');
          feedback('toggle', 'light');
        }
        return;
      }

      setSelected([r, c]);
      if (activeDirection === 'across' && !hasAcross && hasDown) {
        setDirection('down');
      } else if (activeDirection === 'down' && !hasDown && hasAcross) {
        setDirection('across');
      }
      feedback('tap', 'light');
    },
    [puzzle, selected, activeDirection]
  );

  const toggleDirection = useCallback(() => {
    const other: ClueDirection = activeDirection === 'across' ? 'down' : 'across';
    if (findClueForCell(puzzle, selected[0], selected[1], other)) {
      setDirection(other);
      feedback('toggle', 'light');
    }
  }, [puzzle, selected, activeDirection]);

  /** Move to prev or next clue in ordered clue list. */
  const navigateClue = useCallback(
    (delta: 1 | -1) => {
      const idx = orderedClues.findIndex(
        (item) => item.direction === activeDirection && item.clue.number === activeClue.number
      );
      const nextIdx = ((idx + delta) % orderedClues.length + orderedClues.length) % orderedClues.length;
      const target = orderedClues[nextIdx];
      setDirection(target.direction);
      const cells = getClueCells(target.clue, target.direction);
      const firstEmpty = cells.find(([r, c]) => !entries[r]?.[c]);
      setSelected(firstEmpty ?? cells[0]);
      feedback('tap', 'light');
    },
    [orderedClues, activeDirection, activeClue, entries]
  );

  /** Smart auto-advance cursor after typing a letter. */
  const advanceAfterType = useCallback(
    (r: number, c: number, nextEntries: string[][]) => {
      const cells = getClueCells(activeClue, activeDirection);
      const pos = cells.findIndex(([cr, cc]) => cr === r && cc === c);

      // 1) Find next empty cell after current position in this clue
      for (let i = pos + 1; i < cells.length; i++) {
        const [nr, nc] = cells[i];
        if (!nextEntries[nr]?.[nc]) {
          setSelected([nr, nc]);
          return;
        }
      }
      // 2) Wrap to an earlier empty cell in this clue
      for (let i = 0; i < pos; i++) {
        const [nr, nc] = cells[i];
        if (!nextEntries[nr]?.[nc]) {
          setSelected([nr, nc]);
          return;
        }
      }
      // 3) Clue is complete — jump to next unfinished clue!
      const clueIdx = orderedClues.findIndex(
        (item) => item.direction === activeDirection && item.clue.number === activeClue.number
      );
      for (let step = 1; step < orderedClues.length; step++) {
        const cand = orderedClues[(clueIdx + step) % orderedClues.length];
        if (!isClueFilled(cand.clue, cand.direction, nextEntries)) {
          setDirection(cand.direction);
          const candCells = getClueCells(cand.clue, cand.direction);
          const targetCell = candCells.find(([cr, cc]) => !nextEntries[cr]?.[cc]) ?? candCells[0];
          setSelected(targetCell);
          return;
        }
      }
      // 4) Otherwise step forward if possible inside current clue
      if (pos + 1 < cells.length) {
        setSelected(cells[pos + 1]);
      }
    },
    [activeClue, activeDirection, orderedClues]
  );

  const handleLetter = useCallback(
    (letter: string) => {
      if (completed) return;
      const [r, c] = selected;
      if (isBlackCell(puzzle, r, c)) return;
      setPopover('none');

      // Don't overwrite revealed/locked correct cells
      if (cellStatus[r]?.[c]?.revealed || cellStatus[r]?.[c]?.checkedCorrect) {
        advanceAfterType(r, c, entries);
        return;
      }

      const nextEntries = entries.map((row) => [...row]);
      nextEntries[r][c] = letter.toUpperCase();

      const nextStatus = cellStatus.map((row) => row.map((s) => ({ ...s })));
      nextStatus[r][c] = {};

      setEntries(nextEntries);
      setCellStatus(nextStatus);
      setLastPopKey(`${r},${c},${Date.now()}`);
      feedback('key', 'light');

      if (isPuzzleSolved(puzzle, nextEntries)) {
        checkSolvedAndFinish(nextEntries, assistsUsed);
      } else {
        advanceAfterType(r, c, nextEntries);
      }
    },
    [completed, selected, puzzle, cellStatus, entries, advanceAfterType, checkSolvedAndFinish, assistsUsed]
  );

  const handleBackspace = useCallback(() => {
    if (completed) return;
    const [r, c] = selected;
    setPopover('none');

    const cells = getClueCells(activeClue, activeDirection);
    const pos = cells.findIndex(([cr, cc]) => cr === r && cc === c);
    const isLocked = Boolean(cellStatus[r]?.[c]?.revealed || cellStatus[r]?.[c]?.checkedCorrect);

    if (entries[r]?.[c] && !isLocked) {
      const nextEntries = entries.map((row) => [...row]);
      nextEntries[r][c] = '';
      const nextStatus = cellStatus.map((row) => row.map((s) => ({ ...s })));
      nextStatus[r][c] = {};
      setEntries(nextEntries);
      setCellStatus(nextStatus);
      feedback('erase', 'light');
      return;
    }

    if (pos > 0) {
      const [pr, pc] = cells[pos - 1];
      setSelected([pr, pc]);
      if (entries[pr]?.[pc] && !cellStatus[pr]?.[pc]?.revealed && !cellStatus[pr]?.[pc]?.checkedCorrect) {
        const nextEntries = entries.map((row) => [...row]);
        nextEntries[pr][pc] = '';
        const nextStatus = cellStatus.map((row) => row.map((s) => ({ ...s })));
        nextStatus[pr][pc] = {};
        setEntries(nextEntries);
        setCellStatus(nextStatus);
      }
      feedback('erase', 'light');
    }
  }, [completed, selected, activeClue, activeDirection, cellStatus, entries]);

  // Allow physical desktop keyboard play too while keeping native OS keyboard blocked on mobile
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showWinSheet) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^[a-zA-Z]$/.test(e.key)) {
        e.preventDefault();
        handleLetter(e.key.toUpperCase());
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        navigateClue(e.shiftKey ? -1 : 1);
      } else if (e.key === ' ') {
        e.preventDefault();
        toggleDirection();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleLetter, handleBackspace, navigateClue, toggleDirection, showWinSheet]);

  const checkCells = (coords: Array<[number, number]>, label: string) => {
    setPopover('none');
    const nextStatus = cellStatus.map((row) => row.map((s) => ({ ...s })));
    let checked = 0;
    let wrong = 0;
    for (const [r, c] of coords) {
      const val = entries[r]?.[c];
      if (!val) continue;
      checked++;
      if (val === puzzle.grid[r][c]) {
        nextStatus[r][c] = { ...nextStatus[r][c], checkedCorrect: true, checkedWrong: false };
      } else {
        nextStatus[r][c] = { checkedWrong: true };
        wrong++;
      }
    }
    if (checked === 0) {
      showToast('Enter a letter first');
      return;
    }
    setCellStatus(nextStatus);
    if (wrong > 0) {
      feedback('check-bad', 'warning');
      showToast(`${wrong} ${wrong === 1 ? 'letter needs' : 'letters need'} a fix`);
    } else {
      feedback('check-ok', 'light');
      showToast(`${label} looks right`);
    }
  };

  const revealCells = (coords: Array<[number, number]>) => {
    setPopover('none');
    if (completed) return;
    const nextEntries = entries.map((row) => [...row]);
    const nextStatus = cellStatus.map((row) => row.map((s) => ({ ...s })));
    let revealedCount = 0;
    for (const [r, c] of coords) {
      if (nextEntries[r][c] !== puzzle.grid[r][c]) {
        nextEntries[r][c] = puzzle.grid[r][c];
        nextStatus[r][c] = { revealed: true, checkedCorrect: true, checkedWrong: false };
        revealedCount++;
      }
    }
    const nextAssists = assistsUsed + revealedCount;
    setEntries(nextEntries);
    setCellStatus(nextStatus);
    setAssistsUsed(nextAssists);
    if (revealedCount > 0) {
      setLastPopKey(`${coords[0][0]},${coords[0][1]},${Date.now()}`);
      feedback('check-ok', 'medium');
    }
    if (isPuzzleSolved(puzzle, nextEntries)) {
      checkSolvedAndFinish(nextEntries, nextAssists);
    } else if (coords.length === 1) {
      advanceAfterType(coords[0][0], coords[0][1], nextEntries);
    }
  };

  const handleReset = () => {
    setEntries(createEmptyEntries());
    setCellStatus(createEmptyCellStatus());
    setCompleted(false);
    setAssistsUsed(0);
    setElapsedSeconds(0);
    setShowWinSheet(false);
    setSelected([orderedClues[0].clue.row, orderedClues[0].clue.col]);
    setDirection(orderedClues[0].direction);
    feedback('undo', 'light');
    showToast('Grid cleared');
  };

  const filledCount = useMemo(() => {
    let total = 0;
    let filled = 0;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        if (puzzle.grid[r][c] !== '#') {
          total++;
          if (entries[r]?.[c]) filled++;
        }
      }
    }
    return { filled, total };
  }, [puzzle, entries]);

  return (
    <>
      <TopBar
        title={isDaily ? 'Daily Mini' : `Mini #${String(puzzle.index).padStart(2, '0')}`}
        subtitle={`${puzzle.title} · ${filledCount.filled}/${filledCount.total}`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      {toast && <div className="toast">{toast}</div>}

      <div className="game-body">
        <div className="cw-stage">
          <div className="cw-meta-row">
            <span className="timer-pill tabular">
              <Clock size={13} />
              {formatDuration(elapsedSeconds)}
            </span>

            <div className="cw-tools" ref={popRef}>
              <button
                type="button"
                id="btn-cw-clue-list"
                className="mini-action-btn"
                onClick={() => {
                  feedback('tap', 'light');
                  setPopover('none');
                  setShowClueList(true);
                }}
                aria-label="Open all clues"
              >
                <List size={14} /> Clues
              </button>
              <div className="popover-anchor">
                <button
                  type="button"
                  id="btn-cw-check"
                  className={`mini-action-btn ${popover === 'check' ? 'active' : ''}`}
                  onClick={() => {
                    feedback('tap', 'light');
                    setPopover((p) => (p === 'check' ? 'none' : 'check'));
                  }}
                >
                  <Check size={14} /> Check
                </button>
                {popover === 'check' && (
                  <div className="action-popover" role="menu">
                    <button
                      type="button"
                      className="popover-item"
                      id="btn-cw-check-letter"
                      onClick={() => checkCells([selected], 'Letter')}
                    >
                      <Check size={15} /> Check Letter
                    </button>
                    <button
                      type="button"
                      className="popover-item"
                      id="btn-cw-check-word"
                      onClick={() => checkCells(activeWordCells, 'Word')}
                    >
                      <Sparkles size={15} /> Check Word
                    </button>
                  </div>
                )}
              </div>

              <div className="popover-anchor">
                <button
                  type="button"
                  id="btn-cw-reveal"
                  className={`mini-action-btn ${popover === 'reveal' ? 'active' : ''}`}
                  onClick={() => {
                    feedback('tap', 'light');
                    setPopover((p) => (p === 'reveal' ? 'none' : 'reveal'));
                  }}
                >
                  <Eye size={14} /> Reveal
                </button>
                {popover === 'reveal' && (
                  <div className="action-popover" role="menu">
                    <button
                      type="button"
                      className="popover-item"
                      id="btn-cw-reveal-letter"
                      onClick={() => revealCells([selected])}
                    >
                      <Eye size={15} /> Reveal Letter
                    </button>
                    <button
                      type="button"
                      className="popover-item"
                      id="btn-cw-reveal-word"
                      onClick={() => revealCells(activeWordCells)}
                    >
                      <Sparkles size={15} /> Reveal Word
                    </button>
                    <button
                      type="button"
                      className="popover-item"
                      id="btn-cw-reset"
                      onClick={() => {
                        setPopover('none');
                        handleReset();
                      }}
                    >
                      <RotateCcw size={15} /> Clear Grid
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 5x5 Grid (pure buttons — never triggers native OS keyboard!) */}
          <div className="cw-grid-wrap" role="grid" aria-label="5 by 5 Mini Crossword grid">
            {Array.from({ length: 5 }, (_, r) =>
              Array.from({ length: 5 }, (_, c) => {
                if (isBlackCell(puzzle, r, c)) {
                  return <div key={`${r}-${c}`} className="cw-cell black" aria-hidden="true" />;
                }
                const isSelected = selected[0] === r && selected[1] === c;
                const inWord = activeWordSet.has(`${r},${c}`);
                const status = cellStatus[r]?.[c] ?? {};
                const letter = entries[r]?.[c] ?? '';
                const num = cellNumbers[r][c];
                const shouldPop = lastPopKey.startsWith(`${r},${c},`);

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    role="gridcell"
                    id={`cw-cell-${r}-${c}`}
                    aria-selected={isSelected}
                    aria-label={`Row ${r + 1}, column ${c + 1}${num ? `, clue ${num}` : ''}${letter ? `, letter ${letter}` : ', empty'}`}
                    className={[
                      'cw-cell',
                      inWord ? 'in-word' : '',
                      isSelected ? 'selected' : '',
                      status.checkedWrong ? 'wrong' : '',
                      status.checkedCorrect && !status.revealed ? 'correct' : '',
                      status.revealed ? 'revealed' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => handleCellTap(r, c)}
                  >
                    {num > 0 && <span className="cw-num">{num}</span>}
                    <span className={`cw-letter ${shouldPop ? 'pop' : ''}`} key={shouldPop ? lastPopKey : 'static'}>
                      {letter}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Pinned Clue Bar with Prev/Next Arrows */}
        <div className="clue-bar" aria-live="polite">
          <button
            type="button"
            className="clue-nav-btn"
            id="btn-cw-prev-clue"
            onClick={() => navigateClue(-1)}
            aria-label="Previous clue"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            className="clue-text-btn"
            id="btn-cw-toggle-dir"
            onClick={toggleDirection}
            title="Tap to switch Across / Down"
          >
            <span className="clue-label">
              {activeClue.number} {activeDirection === 'across' ? 'Across' : 'Down'}
            </span>
            <span className="clue-copy">{activeClue.clue}</span>
          </button>

          <button
            type="button"
            className="clue-nav-btn"
            id="btn-cw-next-clue"
            onClick={() => navigateClue(1)}
            aria-label="Next clue"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Fixed Custom On-Screen A-Z Keyboard */}
        <div className="kb-wrap" role="group" aria-label="On-screen letter keyboard">
          <div className="kb-row">
            {KB_ROWS[0].map((ch) => (
              <button
                key={ch}
                type="button"
                className="kb-key"
                id={`kb-${ch}`}
                onClick={() => handleLetter(ch)}
              >
                {ch}
              </button>
            ))}
          </div>
          <div className="kb-row" style={{ padding: '0 10px' }}>
            {KB_ROWS[1].map((ch) => (
              <button
                key={ch}
                type="button"
                className="kb-key"
                id={`kb-${ch}`}
                onClick={() => handleLetter(ch)}
              >
                {ch}
              </button>
            ))}
          </div>
          <div className="kb-row">
            <button
              type="button"
              className="kb-key fn"
              id="kb-dir"
              onClick={toggleDirection}
              aria-label="Toggle Across or Down"
            >
              <ArrowLeftRight size={17} />
            </button>
            {KB_ROWS[2].map((ch) => (
              <button
                key={ch}
                type="button"
                className="kb-key"
                id={`kb-${ch}`}
                onClick={() => handleLetter(ch)}
              >
                {ch}
              </button>
            ))}
            <button
              type="button"
              className="kb-key fn"
              id="kb-backspace"
              onClick={handleBackspace}
              aria-label="Delete letter"
            >
              <Delete size={19} />
            </button>
          </div>
        </div>
      </div>

      {showClueList && (
        <div
          className="sheet-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cw-clue-list-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowClueList(false);
          }}
        >
          <div className="sheet-card cw-clues-sheet">
            <div className="stats-header">
              <h2 className="sheet-title" id="cw-clue-list-title" style={{ textAlign: 'left' }}>
                All Clues
              </h2>
              <button
                type="button"
                className="icon-btn bordered"
                id="btn-close-clue-list"
                onClick={() => setShowClueList(false)}
                aria-label="Close clue list"
              >
                <X size={18} />
              </button>
            </div>
            <div className="cw-clues-group">
              <div className="cw-clues-heading">Across</div>
              {puzzle.clues.across.map((cl) => {
                const filled = isClueFilled(cl, 'across', entries);
                const isCurr = activeDirection === 'across' && activeClue.number === cl.number;
                return (
                  <button
                    key={`a-${cl.number}`}
                    type="button"
                    className={`cw-clue-row ${isCurr ? 'active' : ''} ${filled ? 'filled' : ''}`}
                    onClick={() => {
                      setDirection('across');
                      const cells = getClueCells(cl, 'across');
                      setSelected(cells.find(([r, c]) => !entries[r]?.[c]) ?? cells[0]);
                      setShowClueList(false);
                      feedback('tap', 'light');
                    }}
                  >
                    <span className="cw-clue-row-num tabular">{cl.number}A</span>
                    <span className="cw-clue-row-text">{cl.clue}</span>
                  </button>
                );
              })}
            </div>
            <div className="cw-clues-group">
              <div className="cw-clues-heading">Down</div>
              {puzzle.clues.down.map((cl) => {
                const filled = isClueFilled(cl, 'down', entries);
                const isCurr = activeDirection === 'down' && activeClue.number === cl.number;
                return (
                  <button
                    key={`d-${cl.number}`}
                    type="button"
                    className={`cw-clue-row ${isCurr ? 'active' : ''} ${filled ? 'filled' : ''}`}
                    onClick={() => {
                      setDirection('down');
                      const cells = getClueCells(cl, 'down');
                      setSelected(cells.find(([r, c]) => !entries[r]?.[c]) ?? cells[0]);
                      setShowClueList(false);
                      feedback('tap', 'light');
                    }}
                  >
                    <span className="cw-clue-row-num tabular">{cl.number}D</span>
                    <span className="cw-clue-row-text">{cl.clue}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {showWinSheet && (
        <CompletionSheet
          title={assistsUsed === 0 ? 'Flawless solve!' : 'Puzzle complete'}
          subtitle={isDaily ? `Daily Mini · ${puzzle.title}` : `#${puzzle.index} · ${puzzle.title}`}
          elapsedSeconds={elapsedSeconds}
          streak={streakCount}
          thirdStatLabel="Assists"
          thirdStatValue={String(assistsUsed)}
          primaryLabel="Archive"
          secondaryLabel="Home"
          onPrimary={() => {
            setShowWinSheet(false);
            onOpenArchive();
          }}
          onSecondary={() => {
            setShowWinSheet(false);
            onBack();
          }}
          accent="sage"
        />
      )}
    </>
  );
}
