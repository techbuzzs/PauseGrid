import { Check, Clock, Lightbulb, RotateCcw, Square, Undo2, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import { formatDuration, getTodayKey } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  createEmptyNonogramBoard,
  getDailyNonogram,
  isLineClueSatisfied,
  isNonogramSolved,
} from '../lib/nonogram';
import {
  getActiveStreak,
  loadNonogramProgress,
  loadNonogramStats,
  recordNonogramWin,
  saveNonogramProgress,
} from '../lib/storage';
import type { AppSettings, NonogramCellState, NonogramProgress, NonogramSize } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface NonogramGameProps {
  initialSize: NonogramSize;
  dateKey: string;
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function NonogramGame(props: NonogramGameProps) {
  const [size, setSize] = useState<NonogramSize>(props.initialSize);
  const puzzleKey = `daily-${props.dateKey}-${size}`;
  return (
    <NonogramSession
      key={puzzleKey}
      {...props}
      size={size}
      puzzleKey={puzzleKey}
      onChangeSize={(next) => {
        feedback('toggle', 'light');
        setSize(next);
      }}
    />
  );
}

interface SessionProps extends NonogramGameProps {
  size: NonogramSize;
  puzzleKey: string;
  onChangeSize: (s: NonogramSize) => void;
}

function NonogramSession({
  size,
  puzzleKey,
  dateKey,
  settings,
  onBack,
  onChangeSize,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SessionProps) {
  const puzzle = useMemo(() => getDailyNonogram(dateKey, size), [dateKey, size]);
  const initial = useMemo<NonogramProgress>(() => {
    const saved = loadNonogramProgress(puzzleKey);
    if (saved && saved.board?.length === size) return saved;
    return {
      puzzleKey,
      size,
      board: createEmptyNonogramBoard(size),
      elapsedSeconds: 0,
      hintsUsed: 0,
      completed: false,
      isDaily: true,
      dateKey,
    };
  }, [puzzleKey, size, dateKey]);

  const [board, setBoard] = useState<NonogramCellState[][]>(initial.board);
  const [tool, setTool] = useState<1 | 2>(1); // 1 = Fill, 2 = Mark X
  const [history, setHistory] = useState<NonogramCellState[][][]>([]);
  const [hintsUsed, setHintsUsed] = useState(initial.hintsUsed);
  const [completed, setCompleted] = useState(initial.completed);
  const [showWinSheet, setShowWinSheet] = useState(false);
  const [streak, setStreak] = useState(() => getActiveStreak(loadNonogramStats(), dateKey));

  const paintValRef = useRef<NonogramCellState | null>(null);
  const boardRef = useRef(board);
  const [elapsedSeconds, setElapsedSeconds] = useTimer(initial.elapsedSeconds, !completed);

  useEffect(() => {
    boardRef.current = board;
  }, [board]);

  useEffect(() => {
    saveNonogramProgress({
      puzzleKey,
      size,
      board,
      elapsedSeconds,
      hintsUsed,
      completed,
      isDaily: true,
      dateKey,
    });
  }, [puzzleKey, size, board, elapsedSeconds, hintsUsed, completed, dateKey]);

  const checkSolved = useCallback(
    (nextBoard: NonogramCellState[][]) => {
      if (!completed && isNonogramSolved(nextBoard, puzzle)) {
        setCompleted(true);
        const stats = recordNonogramWin(size, elapsedSeconds, true, getTodayKey());
        setStreak(getActiveStreak(stats, dateKey));
        feedback('win', 'success');
        window.setTimeout(() => setShowWinSheet(true), 240);
      }
    },
    [completed, puzzle, size, elapsedSeconds, dateKey]
  );

  const applyCell = useCallback(
    (r: number, c: number, nextVal: NonogramCellState) => {
      if (completed) return;
      if (boardRef.current[r][c] === nextVal) return;
      const next = boardRef.current.map((row) => [...row]);
      next[r][c] = nextVal;
      boardRef.current = next;
      setBoard(next);
      feedback('tap', 'light');
      checkSolved(next);
    },
    [completed, checkSolved]
  );

  const handleCellDown = (r: number, c: number) => {
    if (completed) return;
    setHistory((h) => [...h.slice(-19), board.map((row) => [...row])]);
    const current = board[r][c];
    const targetVal: NonogramCellState = current === tool ? 0 : tool;
    paintValRef.current = targetVal;
    applyCell(r, c, targetVal);
  };

  const handleCellEnter = (r: number, c: number) => {
    if (paintValRef.current === null) return;
    applyCell(r, c, paintValRef.current);
  };

  const handleUndo = () => {
    if (completed || history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setBoard(prev);
    feedback('undo', 'light');
  };

  const handleHint = () => {
    if (completed) return;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const shouldFill = puzzle.solution[r][c] === 1;
        if (shouldFill && board[r][c] !== 1) {
          setHistory((h) => [...h.slice(-19), board.map((row) => [...row])]);
          setHintsUsed((n) => n + 1);
          applyCell(r, c, 1);
          feedback('check-ok', 'medium');
          return;
        }
      }
    }
  };

  const handleReset = () => {
    setHistory([]);
    setBoard(createEmptyNonogramBoard(size));
    setHintsUsed(0);
    setCompleted(false);
    setShowWinSheet(false);
    setElapsedSeconds(0);
    feedback('undo', 'light');
  };

  const rowDone = puzzle.rowClues.map((clues, r) => isLineClueSatisfied(board[r], clues));
  const colDone = puzzle.colClues.map((clues, c) =>
    isLineClueSatisfied(board.map((row) => row[c]), clues)
  );
  const filledTarget = puzzle.solution.flat().reduce((a, b) => a + b, 0);
  const filledNow = board.flat().filter((v) => v === 1).length;
  const maxColClues = Math.max(...puzzle.colClues.map((c) => c.length));

  return (
    <>
      <TopBar
        title="Daily Nonogram"
        subtitle={`${completed ? puzzle.title : `${size}×${size} Picross`} · ${filledNow}/${filledTarget}`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div
        className="ng-body"
        onPointerUp={() => {
          paintValRef.current = null;
        }}
        onPointerCancel={() => {
          paintValRef.current = null;
        }}
      >
        <div className="su-top-strip">
          <div className="su-diff-switch" role="tablist" aria-label="Nonogram grid size">
            {([5, 10] as NonogramSize[]).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                id={`ng-size-${s}`}
                aria-selected={size === s}
                className={`su-diff-btn ${size === s ? 'active' : ''}`}
                onClick={() => onChangeSize(s)}
              >
                {s}×{s}
              </button>
            ))}
          </div>

          <span className="timer-pill tabular">
            <Clock size={13} />
            {formatDuration(elapsedSeconds)}
          </span>
        </div>

        {/* Nonogram Grid + Row/Col Clues */}
        <div className="ng-stage">
          <div
            className={`ng-grid-layout size-${size}`}
            style={{
              gridTemplateColumns: `${size === 5 ? 48 : 58}px repeat(${size}, 1fr)`,
              gridTemplateRows: `${Math.max(38, maxColClues * (size === 5 ? 18 : 13) + 10)}px repeat(${size}, 1fr)`,
            }}
          >
            {/* Top-left corner */}
            <div className="ng-corner" aria-hidden="true">
              {completed ? <Check size={16} color="var(--sage)" /> : null}
            </div>

            {/* Column clues */}
            {puzzle.colClues.map((clues, c) => (
              <div key={`cc-${c}`} className={`ng-col-clue ${colDone[c] ? 'done' : ''}`}>
                {clues.map((n, i) => (
                  <span key={i} className="tabular">
                    {n}
                  </span>
                ))}
              </div>
            ))}

            {/* Rows */}
            {Array.from({ length: size }, (_, r) => (
              <div key={`row-${r}`} className="ng-row-contents">
                <div className={`ng-row-clue ${rowDone[r] ? 'done' : ''}`}>
                  {puzzle.rowClues[r].map((n, i) => (
                    <span key={i} className="tabular">
                      {n}
                    </span>
                  ))}
                </div>
                {Array.from({ length: size }, (_, c) => {
                  const val = board[r][c];
                  return (
                    <button
                      key={`${r}-${c}`}
                      type="button"
                      id={`ng-cell-${r}-${c}`}
                      aria-label={`Row ${r + 1}, col ${c + 1}${val === 1 ? ', filled' : val === 2 ? ', marked empty' : ', empty'}`}
                      className={[
                        'ng-cell',
                        val === 1 ? 'filled' : '',
                        val === 2 ? 'marked' : '',
                        size === 10 && c === 4 ? 'thick-right' : '',
                        size === 10 && r === 4 ? 'thick-bottom' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        handleCellDown(r, c);
                      }}
                      onPointerEnter={() => handleCellEnter(r, c)}
                    >
                      {val === 2 && <X size={size === 5 ? 18 : 11} strokeWidth={2.5} />}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="ng-controls">
          <div className="ng-mode-pair" role="group" aria-label="Drawing tool">
            <button
              type="button"
              id="btn-ng-fill"
              className={`btn ng-mode-btn ${tool === 1 ? 'active' : ''}`}
              onClick={() => {
                setTool(1);
                feedback('toggle', 'light');
              }}
            >
              <Square size={15} fill="currentColor" /> Fill
            </button>
            <button
              type="button"
              id="btn-ng-mark"
              className={`btn ng-mode-btn ${tool === 2 ? 'active' : ''}`}
              onClick={() => {
                setTool(2);
                feedback('toggle', 'light');
              }}
            >
              <X size={16} strokeWidth={2.6} /> Mark X
            </button>
          </div>

          <div className="ng-util-row">
            <button type="button" id="btn-ng-undo" className="mini-action-btn" onClick={handleUndo} disabled={history.length === 0}>
              <Undo2 size={14} /> Undo
            </button>
            <button type="button" id="btn-ng-hint" className="mini-action-btn" onClick={handleHint} disabled={completed}>
              <Lightbulb size={14} /> Hint
            </button>
            <button type="button" id="btn-ng-reset" className="mini-action-btn" onClick={handleReset}>
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        </div>
      </div>

      {showWinSheet && (
        <CompletionSheet
          title={puzzle.title}
          subtitle={`${size}×${size} Nonogram complete!`}
          elapsedSeconds={elapsedSeconds}
          streak={streak}
          thirdStatLabel="Hints"
          thirdStatValue={String(hintsUsed)}
          primaryLabel={size === 5 ? 'Try 10×10' : 'Done'}
          secondaryLabel="Home"
          onPrimary={() => {
            setShowWinSheet(false);
            if (size === 5) onChangeSize(10);
            else onBack();
          }}
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </>
  );
}
