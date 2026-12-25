import { ChevronLeft, ChevronRight, Clock, Eraser, Lightbulb, Pencil, Sparkles, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import { formatDateDisplay, formatDuration, getPreviousDateKey, getTodayKey } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  getActiveStreak,
  loadSudokuProgress,
  loadSudokuStats,
  recordSudokuWin,
  saveSudokuProgress,
} from '../lib/storage';
import {
  DIFFICULTY_LABEL,
  arePeers,
  cloneGrid,
  cloneNotes,
  computeAllCandidates,
  countDigitOnBoard,
  createEmptyNotes,
  findConflicts,
  generateDailySudoku,
  isBoardSolved,
} from '../lib/sudoku';
import type { AppSettings, SudokuDifficulty, SudokuMove, SudokuProgress } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface SudokuGameProps {
  initialDifficulty: SudokuDifficulty;
  dateKey: string;
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function SudokuGame({
  initialDifficulty,
  dateKey,
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SudokuGameProps) {
  const [difficulty, setDifficulty] = useState<SudokuDifficulty>(initialDifficulty);
  const [activeDateKey, setActiveDateKey] = useState<string>(dateKey);

  return (
    <SudokuSession
      key={`${activeDateKey}-${difficulty}`}
      difficulty={difficulty}
      onChangeDifficulty={setDifficulty}
      dateKey={activeDateKey}
      todayKey={dateKey}
      onChangeDateKey={setActiveDateKey}
      settings={settings}
      onBack={onBack}
      onToggleTheme={onToggleTheme}
      onToggleAudio={onToggleAudio}
      onToggleHaptics={onToggleHaptics}
    />
  );
}

interface SudokuSessionProps {
  difficulty: SudokuDifficulty;
  onChangeDifficulty: (diff: SudokuDifficulty) => void;
  dateKey: string;
  todayKey: string;
  onChangeDateKey: (nextDateKey: string) => void;
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

function SudokuSession({
  difficulty,
  onChangeDifficulty,
  dateKey,
  todayKey,
  onChangeDateKey,
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SudokuSessionProps) {
  const generated = useMemo(() => generateDailySudoku(dateKey, difficulty), [dateKey, difficulty]);

  const initialProgress = useMemo<SudokuProgress>(() => {
    const saved = loadSudokuProgress(dateKey, difficulty);
    if (saved) return saved;
    return {
      dateKey,
      difficulty,
      board: cloneGrid(generated.puzzle),
      notes: createEmptyNotes(),
      elapsedSeconds: 0,
      completed: false,
      mistakes: 0,
      hintsUsed: 0,
      history: [],
    };
  }, [dateKey, difficulty, generated.puzzle]);

  const [board, setBoard] = useState<number[][]>(initialProgress.board);
  const [notes, setNotes] = useState<number[][][]>(initialProgress.notes);
  const [history, setHistory] = useState<SudokuMove[]>(initialProgress.history);
  const [mistakes, setMistakes] = useState<number>(initialProgress.mistakes);
  const [hintsUsed, setHintsUsed] = useState<number>(initialProgress.hintsUsed);
  const [completed, setCompleted] = useState<boolean>(initialProgress.completed);
  const [notesMode, setNotesMode] = useState<boolean>(false);
  const [selected, setSelected] = useState<[number, number] | null>([4, 4]);
  const [showWinSheet, setShowWinSheet] = useState<boolean>(false);
  const [streakCount, setStreakCount] = useState<number>(() => getActiveStreak(loadSudokuStats(), dateKey));
  const [toast, setToast] = useState<string | null>(null);
  const [lastPopKey, setLastPopKey] = useState<string>('');
  const toastRef = useRef<number | null>(null);

  const [elapsedSeconds] = useTimer(initialProgress.elapsedSeconds, !completed);

  // Persist progress automatically
  useEffect(() => {
    saveSudokuProgress({
      dateKey,
      difficulty,
      board,
      notes,
      elapsedSeconds,
      completed,
      completedAt: completed ? Date.now() : undefined,
      mistakes,
      hintsUsed,
      history,
    });
  }, [dateKey, difficulty, board, notes, elapsedSeconds, completed, mistakes, hintsUsed, history]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastRef.current) window.clearTimeout(toastRef.current);
    toastRef.current = window.setTimeout(() => setToast(null), 1600);
  }, []);

  const conflicts = useMemo(() => findConflicts(board), [board]);
  const selectedValue = selected ? board[selected[0]][selected[1]] : 0;

  const finishWin = useCallback(
    (finalBoard: number[][], finalMistakes: number, finalHints: number) => {
      setCompleted(true);
      const isDaily = dateKey === getTodayKey();
      const stats = recordSudokuWin(difficulty, elapsedSeconds, dateKey, isDaily);
      setStreakCount(getActiveStreak(stats, dateKey));
      feedback('win', 'success');
      setShowWinSheet(true);
      saveSudokuProgress({
        dateKey,
        difficulty,
        board: finalBoard,
        notes,
        elapsedSeconds,
        completed: true,
        completedAt: Date.now(),
        mistakes: finalMistakes,
        hintsUsed: finalHints,
        history,
      });
    },
    [dateKey, difficulty, elapsedSeconds, notes, history]
  );

  const handleDigit = useCallback(
    (digit: number) => {
      if (completed || !selected) return;
      const [r, c] = selected;
      if (generated.puzzle[r][c] !== 0) {
        showToast('Starting clue is locked');
        return;
      }

      if (notesMode) {
        // Pencil notes mode
        if (board[r][c] !== 0) return;
        const prevNotes = [...notes[r][c]];
        const has = prevNotes.includes(digit);
        const nextCellNotes = has
          ? prevNotes.filter((d) => d !== digit)
          : [...prevNotes, digit].sort((a, b) => a - b);
        const nextNotes = cloneNotes(notes);
        nextNotes[r][c] = nextCellNotes;

        setNotes(nextNotes);
        setHistory((h) => [
          ...h,
          {
            row: r,
            col: c,
            prevValue: board[r][c],
            nextValue: board[r][c],
            prevNotes,
            nextNotes: nextCellNotes,
            clearedNotes: [],
          },
        ]);
        feedback('tap', 'light');
        return;
      }

      const prevValue = board[r][c];
      const nextValue = prevValue === digit ? 0 : digit;
      const prevNotes = [...notes[r][c]];
      const nextBoard = cloneGrid(board);
      const nextNotes = cloneNotes(notes);
      nextBoard[r][c] = nextValue;
      nextNotes[r][c] = [];

      // Auto-remove matching candidate notes from peers when placing a digit
      const clearedNotes: Array<{ row: number; col: number; digit: number }> = [];
      if (nextValue > 0) {
        for (let pr = 0; pr < 9; pr++) {
          for (let pc = 0; pc < 9; pc++) {
            if (arePeers(r, c, pr, pc) && nextNotes[pr][pc].includes(nextValue)) {
              clearedNotes.push({ row: pr, col: pc, digit: nextValue });
              nextNotes[pr][pc] = nextNotes[pr][pc].filter((d) => d !== nextValue);
            }
          }
        }
      }

      let nextMistakes = mistakes;
      if (nextValue > 0 && nextValue !== generated.solution[r][c]) {
        nextMistakes++;
        setMistakes(nextMistakes);
        feedback('check-bad', 'warning');
      } else {
        feedback(nextValue === 0 ? 'erase' : 'key', 'light');
      }

      setBoard(nextBoard);
      setNotes(nextNotes);
      setHistory((h) => [
        ...h,
        {
          row: r,
          col: c,
          prevValue,
          nextValue,
          prevNotes,
          nextNotes: [],
          clearedNotes,
        },
      ]);
      if (nextValue > 0) setLastPopKey(`${r},${c},${Date.now()}`);

      if (isBoardSolved(nextBoard, generated.solution)) {
        finishWin(nextBoard, nextMistakes, hintsUsed);
      }
    },
    [completed, selected, generated, notesMode, board, notes, mistakes, hintsUsed, showToast, finishWin]
  );

  const handleErase = useCallback(() => {
    if (completed || !selected) return;
    const [r, c] = selected;
    if (generated.puzzle[r][c] !== 0) return;
    if (board[r][c] === 0 && notes[r][c].length === 0) return;

    const prevValue = board[r][c];
    const prevNotes = [...notes[r][c]];
    const nextBoard = cloneGrid(board);
    const nextNotes = cloneNotes(notes);
    nextBoard[r][c] = 0;
    nextNotes[r][c] = [];

    setBoard(nextBoard);
    setNotes(nextNotes);
    setHistory((h) => [
      ...h,
      {
        row: r,
        col: c,
        prevValue,
        nextValue: 0,
        prevNotes,
        nextNotes: [],
        clearedNotes: [],
      },
    ]);
    feedback('erase', 'light');
  }, [completed, selected, generated, board, notes]);

  const handleUndo = useCallback(() => {
    if (completed || history.length === 0) return;
    const last = history[history.length - 1];
    const nextBoard = cloneGrid(board);
    const nextNotes = cloneNotes(notes);
    nextBoard[last.row][last.col] = last.prevValue;
    nextNotes[last.row][last.col] = [...last.prevNotes];
    for (const item of last.clearedNotes) {
      if (!nextNotes[item.row][item.col].includes(item.digit)) {
        nextNotes[item.row][item.col] = [...nextNotes[item.row][item.col], item.digit].sort((a, b) => a - b);
      }
    }
    setBoard(nextBoard);
    setNotes(nextNotes);
    setHistory((h) => h.slice(0, -1));
    setSelected([last.row, last.col]);
    feedback('undo', 'light');
  }, [completed, history, board, notes]);

  const handleHint = useCallback(() => {
    if (completed) return;
    // Prefer currently selected empty/wrong cell, else first empty cell
    let target: [number, number] | null = null;
    if (
      selected &&
      generated.puzzle[selected[0]][selected[1]] === 0 &&
      board[selected[0]][selected[1]] !== generated.solution[selected[0]][selected[1]]
    ) {
      target = selected;
    } else {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] !== generated.solution[r][c]) {
            target = [r, c];
            break;
          }
        }
        if (target) break;
      }
    }
    if (!target) return;

    const [r, c] = target;
    const solDigit = generated.solution[r][c];
    const prevValue = board[r][c];
    const prevNotes = [...notes[r][c]];
    const nextBoard = cloneGrid(board);
    const nextNotes = cloneNotes(notes);
    nextBoard[r][c] = solDigit;
    nextNotes[r][c] = [];

    const clearedNotes: Array<{ row: number; col: number; digit: number }> = [];
    for (let pr = 0; pr < 9; pr++) {
      for (let pc = 0; pc < 9; pc++) {
        if (arePeers(r, c, pr, pc) && nextNotes[pr][pc].includes(solDigit)) {
          clearedNotes.push({ row: pr, col: pc, digit: solDigit });
          nextNotes[pr][pc] = nextNotes[pr][pc].filter((d) => d !== solDigit);
        }
      }
    }

    const nextHints = hintsUsed + 1;
    setSelected([r, c]);
    setBoard(nextBoard);
    setNotes(nextNotes);
    setHintsUsed(nextHints);
    setHistory((h) => [
      ...h,
      {
        row: r,
        col: c,
        prevValue,
        nextValue: solDigit,
        prevNotes,
        nextNotes: [],
        clearedNotes,
      },
    ]);
    setLastPopKey(`${r},${c},${Date.now()}`);
    feedback('check-ok', 'medium');

    if (isBoardSolved(nextBoard, generated.solution)) {
      finishWin(nextBoard, mistakes, nextHints);
    }
  }, [completed, selected, generated, board, notes, hintsUsed, mistakes, finishWin]);

  // Desktop keyboard support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showWinSheet) return;
      if (/^[1-9]$/.test(e.key)) {
        handleDigit(Number(e.key));
      } else if (e.key === 'Backspace' || e.key === 'Delete') {
        handleErase();
      } else if (e.key === 'n' || e.key === 'N') {
        setNotesMode((m) => !m);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        handleUndo();
      } else if (selected) {
        const [r, c] = selected;
        if (e.key === 'ArrowUp') setSelected([Math.max(0, r - 1), c]);
        if (e.key === 'ArrowDown') setSelected([Math.min(8, r + 1), c]);
        if (e.key === 'ArrowLeft') setSelected([r, Math.max(0, c - 1)]);
        if (e.key === 'ArrowRight') setSelected([r, Math.min(8, c + 1)]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDigit, handleErase, handleUndo, selected, showWinSheet]);

  const bestForDiff = loadSudokuStats().bestTimes[difficulty];
  const nextDifficulty: SudokuDifficulty =
    difficulty === 'easy' ? 'medium' : difficulty === 'medium' ? 'hard' : 'easy';

  return (
    <>
      <TopBar
        title="Daily Sudoku"
        subtitle={`${DIFFICULTY_LABEL[difficulty]} · ${generated.givensCount} clues`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      {toast && <div className="toast">{toast}</div>}

      <div className="su-body">
        <div className="su-date-row">
          <button
            type="button"
            id="btn-su-prev-date"
            className="ws-nav-arrow"
            onClick={() => {
              feedback('tap', 'light');
              onChangeDateKey(getPreviousDateKey(dateKey));
            }}
            aria-label="Previous day Sudoku"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="su-date-label">
            {dateKey === todayKey ? `Today · ${formatDateDisplay(dateKey)}` : formatDateDisplay(dateKey)}
          </span>
          <button
            type="button"
            id="btn-su-next-date"
            className="ws-nav-arrow"
            disabled={dateKey >= todayKey}
            onClick={() => {
              const d = new Date(
                Number(dateKey.slice(0, 4)),
                Number(dateKey.slice(4, 6)) - 1,
                Number(dateKey.slice(6, 8))
              );
              d.setDate(d.getDate() + 1);
              feedback('tap', 'light');
              onChangeDateKey(getTodayKey(d));
            }}
            aria-label="Next day Sudoku"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="su-top-strip">
          <div className="su-diff-switch" role="tablist" aria-label="Sudoku difficulty">
            {(['easy', 'medium', 'hard'] as SudokuDifficulty[]).map((diff) => (
              <button
                key={diff}
                type="button"
                role="tab"
                id={`su-mode-${diff}`}
                aria-selected={difficulty === diff}
                className={`su-diff-btn ${difficulty === diff ? 'active' : ''}`}
                onClick={() => {
                  if (diff === difficulty) return;
                  feedback('toggle', 'light');
                  onChangeDifficulty(diff);
                }}
              >
                {DIFFICULTY_LABEL[diff]}
              </button>
            ))}
          </div>

          <span className="su-mistakes tabular">Mistakes: {mistakes}</span>

          <span className="timer-pill tabular">
            <Clock size={13} />
            {formatDuration(elapsedSeconds)}
          </span>
        </div>

        {/* 9x9 Grid */}
        <div className="su-board-container">
          <div className="su-board" role="grid" aria-label="9 by 9 Sudoku board">
            {Array.from({ length: 9 }, (_, r) =>
              Array.from({ length: 9 }, (_, c) => {
                const val = board[r][c];
                const isGiven = generated.puzzle[r][c] !== 0;
                const isSelected = selected?.[0] === r && selected?.[1] === c;
                const isPeer = selected ? arePeers(selected[0], selected[1], r, c) : false;
                const isMatch = Boolean(selectedValue > 0 && val === selectedValue && !isSelected);
                const isConflict =
                  conflicts.has(`${r},${c}`) || (!isGiven && val > 0 && val !== generated.solution[r][c]);
                const cellNotes = notes[r][c];
                const shouldPop = lastPopKey.startsWith(`${r},${c},`);

                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    role="gridcell"
                    id={`su-cell-${r}-${c}`}
                    aria-selected={isSelected}
                    aria-label={`Row ${r + 1}, col ${c + 1}${val ? `, ${val}` : cellNotes.length > 0 ? `, notes ${cellNotes.join(' ')}` : ', empty'}`}
                    className={[
                      'su-cell',
                      c === 2 || c === 5 ? 'box-right' : '',
                      r === 2 || r === 5 ? 'box-bottom' : '',
                      c === 8 ? 'no-right' : '',
                      r === 8 ? 'no-bottom' : '',
                      isPeer ? 'peer' : '',
                      isMatch ? 'match' : '',
                      isSelected ? 'selected' : '',
                      isConflict ? 'conflict' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => {
                      setSelected([r, c]);
                      feedback('tap', 'light');
                    }}
                  >
                    {val > 0 ? (
                      <span
                        key={shouldPop ? lastPopKey : 'static'}
                        className={[
                          'su-digit tabular',
                          isGiven ? 'given' : '',
                          isConflict ? 'conflict' : '',
                          shouldPop ? 'pop' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                      >
                        {val}
                      </span>
                    ) : cellNotes.length > 0 ? (
                      <div className="su-notes" aria-hidden="true">
                        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                          <span
                            key={n}
                            className={`su-note-num tabular ${selectedValue === n ? 'match' : ''}`}
                          >
                            {cellNotes.includes(n) ? n : ''}
                          </span>
                        ))}
                      </div>
                    ) : null}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Bottom Controls & Number Pad */}
        <div className="su-controls">
          <div className="su-tool-row five">
            <button
              type="button"
              id="btn-su-undo"
              className="su-tool-btn"
              onClick={handleUndo}
              disabled={history.length === 0 || completed}
            >
              <Undo2 size={17} />
              Undo
            </button>

            <button
              type="button"
              id="btn-su-erase"
              className="su-tool-btn"
              onClick={handleErase}
              disabled={completed}
            >
              <Eraser size={17} />
              Erase
            </button>

            <button
              type="button"
              id="btn-su-notes"
              className={`su-tool-btn ${notesMode ? 'active' : ''}`}
              aria-pressed={notesMode}
              onClick={() => {
                setNotesMode((m) => !m);
                feedback('toggle', 'light');
              }}
            >
              <span className="notes-badge">{notesMode ? 'ON' : 'OFF'}</span>
              <Pencil size={17} />
              Notes
            </button>

            <button
              type="button"
              id="btn-su-auto-notes"
              className="su-tool-btn"
              disabled={completed}
              onClick={() => {
                setNotes(computeAllCandidates(board));
                feedback('check-ok', 'light');
                showToast('Pencil notes filled');
              }}
            >
              <Sparkles size={17} />
              Auto
            </button>

            <button
              type="button"
              id="btn-su-hint"
              className="su-tool-btn"
              onClick={handleHint}
              disabled={completed}
            >
              <Lightbulb size={17} />
              Hint
            </button>
          </div>

          <div className="su-numpad" role="group" aria-label="Sudoku number pad">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => {
              const rem = Math.max(0, 9 - countDigitOnBoard(board, d));
              return (
                <button
                  key={d}
                  type="button"
                  id={`su-num-${d}`}
                  className={`su-num-btn tabular ${rem === 0 && !notesMode ? 'complete' : ''}`}
                  onClick={() => handleDigit(d)}
                  aria-label={`Enter digit ${d}, ${rem} remaining`}
                >
                  <span>{d}</span>
                  <span className="su-num-rem">{rem}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {showWinSheet && (
        <CompletionSheet
          title={`${DIFFICULTY_LABEL[difficulty]} solved!`}
          subtitle={
            bestForDiff !== undefined
              ? `Best ${DIFFICULTY_LABEL[difficulty]}: ${formatDuration(bestForDiff)}`
              : 'New personal best!'
          }
          elapsedSeconds={elapsedSeconds}
          streak={streakCount}
          thirdStatLabel="Mistakes"
          thirdStatValue={String(mistakes)}
          primaryLabel={`Try ${DIFFICULTY_LABEL[nextDifficulty]}`}
          secondaryLabel="Home"
          onPrimary={() => {
            setShowWinSheet(false);
            onChangeDifficulty(nextDifficulty);
          }}
          onSecondary={() => {
            setShowWinSheet(false);
            onBack();
          }}
          accent="slate"
        />
      )}
    </>
  );
}
