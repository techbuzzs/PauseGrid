import { Archive, Check, ChevronLeft, ChevronRight, Clock, Lightbulb, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import { formatDuration, getTodayKey } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  getActiveStreak,
  loadWordSearchProgress,
  loadWordSearchStats,
  recordWordSearchWin,
  saveWordSearchProgress,
} from '../lib/storage';
import {
  WORD_SEARCH_THEMES,
  WS_SIZE,
  generateWordSearch,
  getDailyWordSearchTheme,
  getSelectionLine,
  getWordSearchThemeById,
  matchSelectedWord,
} from '../lib/wordSearch';
import type { AppSettings, WordSearchProgress } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface WordSearchGameProps {
  initialThemeId?: string;
  initialIsDaily?: boolean;
  todayKey: string;
  settings: AppSettings;
  onBack: () => void;
  onOpenArchive?: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

const WS_COLORS = [
  'rgba(76, 143, 120, 0.36)',  // sage
  'rgba(79, 127, 164, 0.36)',  // slate
  'rgba(212, 154, 76, 0.40)',  // amber
  'rgba(200, 116, 92, 0.36)',  // terracotta
  'rgba(76, 143, 146, 0.38)',  // teal
  'rgba(176, 112, 130, 0.36)', // berry
];

const WS_PILL_HEX = [
  '#4c8f78',
  '#4f7fa4',
  '#c98c39',
  '#c8745c',
  '#4c8f92',
  '#b07082',
];

export function WordSearchGame(props: WordSearchGameProps) {
  const dailyTheme = useMemo(() => getDailyWordSearchTheme(props.todayKey), [props.todayKey]);
  const [themeId, setThemeId] = useState(props.initialThemeId ?? dailyTheme.id);
  const isDaily = themeId === dailyTheme.id;
  const puzzleKey = isDaily ? `daily-${props.todayKey}` : `theme-${themeId}`;

  return (
    <WordSearchSession
      key={puzzleKey}
      {...props}
      themeId={themeId}
      isDaily={isDaily}
      puzzleKey={puzzleKey}
      onSwitchTheme={(nextId) => {
        feedback('tap', 'light');
        setThemeId(nextId);
      }}
    />
  );
}

interface SessionProps extends WordSearchGameProps {
  themeId: string;
  isDaily: boolean;
  puzzleKey: string;
  onSwitchTheme: (nextId: string) => void;
}

function WordSearchSession({
  themeId,
  isDaily,
  puzzleKey,
  todayKey,
  settings,
  onBack,
  onOpenArchive,
  onSwitchTheme,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SessionProps) {
  const theme = useMemo(() => getWordSearchThemeById(themeId), [themeId]);
  const puzzle = useMemo(
    () => generateWordSearch(theme, isDaily ? todayKey : 'archive'),
    [theme, isDaily, todayKey]
  );

  const initial = useMemo<WordSearchProgress>(() => {
    const saved = loadWordSearchProgress(puzzleKey);
    if (saved) return saved;
    return {
      puzzleKey,
      foundWords: [],
      elapsedSeconds: 0,
      hintsUsed: 0,
      completed: false,
      isDaily,
      dateKey: isDaily ? todayKey : undefined,
    };
  }, [puzzleKey, isDaily, todayKey]);

  const [foundWords, setFoundWords] = useState<string[]>(initial.foundWords);
  const [hintsUsed, setHintsUsed] = useState(initial.hintsUsed);
  const [completed, setCompleted] = useState(initial.completed);
  const [showWinSheet, setShowWinSheet] = useState(false);
  const [streak, setStreak] = useState(() => getActiveStreak(loadWordSearchStats(), todayKey));
  const [dragStart, setDragStart] = useState<[number, number] | null>(null);
  const [dragEnd, setDragEnd] = useState<[number, number] | null>(null);
  const [hintCell, setHintCell] = useState<string | null>(null);

  const gridRef = useRef<HTMLDivElement | null>(null);
  const hintTimerRef = useRef<number | null>(null);

  const [elapsedSeconds, setElapsedSeconds] = useTimer(initial.elapsedSeconds, !completed);

  useEffect(() => {
    saveWordSearchProgress({
      puzzleKey,
      foundWords,
      elapsedSeconds,
      hintsUsed,
      completed,
      isDaily,
      dateKey: isDaily ? todayKey : undefined,
    });
  }, [puzzleKey, foundWords, elapsedSeconds, hintsUsed, completed, isDaily, todayKey]);

  useEffect(() => {
    return () => {
      if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    };
  }, []);

  const foundSet = useMemo(() => new Set(foundWords), [foundWords]);

  const activeLine = useMemo(() => {
    if (!dragStart || !dragEnd) return [];
    return getSelectionLine(dragStart, dragEnd);
  }, [dragStart, dragEnd]);

  const activeWordText = useMemo(() => {
    if (activeLine.length === 0) return '';
    return activeLine.map(([r, c]) => puzzle.grid[r][c]).join('');
  }, [activeLine, puzzle.grid]);

  const pointToCell = useCallback((clientX: number, clientY: number): [number, number] | null => {
    const el = gridRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
    const col = Math.min(WS_SIZE - 1, Math.max(0, Math.floor((x / rect.width) * WS_SIZE)));
    const row = Math.min(WS_SIZE - 1, Math.max(0, Math.floor((y / rect.height) * WS_SIZE)));
    return [row, col];
  }, []);

  const finishSelection = useCallback(
    (cells: Array<[number, number]>) => {
      const matched = matchSelectedWord(puzzle, cells, foundSet);
      if (matched) {
        const nextFound = [...foundWords, matched.word];
        setFoundWords(nextFound);
        setHintCell(null);
        const isDone = nextFound.length === puzzle.placed.length;
        if (isDone) {
          setCompleted(true);
          const stats = recordWordSearchWin(
            elapsedSeconds,
            isDaily,
            isDaily ? todayKey : getTodayKey()
          );
          setStreak(getActiveStreak(stats, todayKey));
          feedback('win', 'success');
          window.setTimeout(() => setShowWinSheet(true), 320);
        } else {
          feedback('check-ok', 'medium');
        }
      } else if (cells.length >= 2) {
        feedback('tap', 'light');
      }
      setDragStart(null);
      setDragEnd(null);
    },
    [puzzle, foundSet, foundWords, elapsedSeconds, isDaily, todayKey]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (completed) return;
    const cell = pointToCell(e.clientX, e.clientY);
    if (!cell) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragStart(cell);
    setDragEnd(cell);
    feedback('tap', 'light');
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    const cell = pointToCell(e.clientX, e.clientY);
    if (cell) setDragEnd(cell);
  };

  const handlePointerUp = () => {
    if (!dragStart || !dragEnd) return;
    finishSelection(getSelectionLine(dragStart, dragEnd));
  };

  const handleHint = () => {
    if (completed) return;
    const unfound = puzzle.placed.find((p) => !foundSet.has(p.word));
    if (!unfound) return;
    const [r, c] = unfound.cells[0];
    setHintCell(`${r},${c}`);
    setHintsUsed((h) => h + 1);
    feedback('check-ok', 'light');
    if (hintTimerRef.current) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => setHintCell(null), 2600);
  };

  const handleReset = () => {
    setFoundWords([]);
    setHintsUsed(0);
    setCompleted(false);
    setShowWinSheet(false);
    setElapsedSeconds(0);
    setHintCell(null);
    feedback('undo', 'light');
  };

  const themeIdx = WORD_SEARCH_THEMES.findIndex((t) => t.id === themeId);
  const prevTheme = WORD_SEARCH_THEMES[(themeIdx - 1 + WORD_SEARCH_THEMES.length) % WORD_SEARCH_THEMES.length];
  const nextTheme = WORD_SEARCH_THEMES[(themeIdx + 1) % WORD_SEARCH_THEMES.length];

  // Build SVG overlay capsule coordinates in 0..WS_SIZE normalized grid space
  const renderLineCapsule = (
    cells: Array<[number, number]>,
    strokeColor: string,
    key: string
  ) => {
    if (cells.length === 0) return null;
    const [r1, c1] = cells[0];
    const [r2, c2] = cells[cells.length - 1];
    return (
      <line
        key={key}
        x1={c1 + 0.5}
        y1={r1 + 0.5}
        x2={c2 + 0.5}
        y2={r2 + 0.5}
        stroke={strokeColor}
        strokeWidth={0.76}
        strokeLinecap="round"
      />
    );
  };

  return (
    <>
      <TopBar
        title={isDaily ? 'Daily Word Search' : 'Word Search'}
        subtitle={`${foundWords.length} / ${puzzle.placed.length} found`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="ws-body">
        {/* Theme switcher & timer strip */}
        <div className="ws-top-bar">
          <div className="ws-theme-switcher">
            <button
              type="button"
              id="btn-ws-prev-theme"
              className="ws-nav-arrow"
              onClick={() => onSwitchTheme(prevTheme.id)}
              aria-label={`Previous theme: ${prevTheme.title}`}
            >
              <ChevronLeft size={16} />
            </button>
            <span className="ws-theme-title" id="ws-theme-title">
              {theme.title}
            </span>
            <button
              type="button"
              id="btn-ws-next-theme"
              className="ws-nav-arrow"
              onClick={() => onSwitchTheme(nextTheme.id)}
              aria-label={`Next theme: ${nextTheme.title}`}
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {onOpenArchive && (
              <button
                type="button"
                id="btn-ws-open-archive"
                className="mini-action-btn"
                onClick={() => {
                  feedback('tap', 'light');
                  onOpenArchive();
                }}
                aria-label="Open Word Search themes archive"
              >
                <Archive size={13} /> All
              </button>
            )}
            <span className="timer-pill tabular">
              <Clock size={13} />
              {formatDuration(elapsedSeconds)}
            </span>
          </div>
        </div>

        {/* Live selection preview pill */}
        <div className="ws-preview-row">
          <span className={`ws-selection-pill ${activeWordText ? 'visible' : ''}`} aria-live="polite">
            {activeWordText || 'Drag across letters to find words'}
          </span>
        </div>

        {/* 8x8 Letter Grid with SVG Capsule Overlay */}
        <div className="ws-board-stage">
          <div
            ref={gridRef}
            id="ws-grid"
            className="ws-grid"
            role="application"
            aria-label={`8 by 8 word search grid, theme ${theme.title}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              setDragStart(null);
              setDragEnd(null);
            }}
          >
            <svg
              className="ws-overlay"
              viewBox={`0 0 ${WS_SIZE} ${WS_SIZE}`}
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {puzzle.placed
                .filter((p) => foundSet.has(p.word))
                .map((p) => renderLineCapsule(p.cells, WS_COLORS[p.colorIdx], `found-${p.word}`))}
              {activeLine.length > 0 &&
                renderLineCapsule(activeLine, 'rgba(42, 107, 88, 0.30)', 'active-drag')}
            </svg>

            {puzzle.grid.map((row, r) =>
              row.map((letter, c) => {
                const isHinted = hintCell === `${r},${c}`;
                return (
                  <div
                    key={`${r}-${c}`}
                    id={`ws-cell-${r}-${c}`}
                    className={`ws-cell ${isHinted ? 'hinted' : ''}`}
                  >
                    <span>{letter}</span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Word Chips + Hint/Reset */}
        <div className="ws-bottom">
          <div className="ws-word-chips" aria-label="Words to find">
            {puzzle.placed.map((p) => {
              const found = foundSet.has(p.word);
              return (
                <span
                  key={p.word}
                  id={`ws-word-${p.word}`}
                  className={`ws-chip ${found ? 'found' : ''}`}
                  style={
                    found
                      ? {
                          borderColor: WS_PILL_HEX[p.colorIdx],
                          color: WS_PILL_HEX[p.colorIdx],
                        }
                      : undefined
                  }
                >
                  {found && <Check size={12} />}
                  {p.word}
                </span>
              );
            })}
          </div>

          <div className="ws-actions">
            <button
              type="button"
              id="btn-ws-hint"
              className="mini-action-btn"
              onClick={handleHint}
              disabled={completed}
            >
              <Lightbulb size={14} /> Hint
            </button>
            <button
              type="button"
              id="btn-ws-reset"
              className="mini-action-btn"
              onClick={handleReset}
            >
              <RotateCcw size={14} /> Reset
            </button>
          </div>
        </div>
      </div>

      {showWinSheet && (
        <CompletionSheet
          title="All words found!"
          subtitle={theme.title}
          elapsedSeconds={elapsedSeconds}
          streak={streak}
          thirdStatLabel="Hints"
          thirdStatValue={String(hintsUsed)}
          primaryLabel="Next Theme"
          secondaryLabel="Home"
          onPrimary={() => {
            setShowWinSheet(false);
            onSwitchTheme(nextTheme.id);
          }}
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </>
  );
}
