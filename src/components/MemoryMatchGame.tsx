import {
  Anchor,
  Cloud,
  Coffee,
  Flower2,
  Heart,
  Leaf,
  Moon,
  Music,
  RotateCcw,
  Star,
  Sun,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import { formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import { createMemoryMatchProgress, isMemoryMatchComplete } from '../lib/memoryMatch';
import {
  loadMemoryMatchProgress,
  loadMemoryMatchStats,
  recordMemoryMatchWin,
  saveMemoryMatchProgress,
} from '../lib/storage';
import type {
  AppSettings,
  MemoryMatchCard,
  MemoryMatchProgress,
  MemoryMatchSize,
  MemoryMatchStats,
} from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { HowToPlaySheet } from './HowToPlaySheet';
import { TopBar } from './TopBar';

interface MemoryMatchGameProps {
  initialSize?: MemoryMatchSize;
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

const ICON_MAP = [Leaf, Sun, Moon, Cloud, Coffee, Heart, Star, Flower2, Anchor, Music];

const ICON_COLORS = [
  'mm-c-sage',
  'mm-c-amber',
  'mm-c-slate',
  'mm-c-teal',
  'mm-c-terra',
  'mm-c-rose',
  'mm-c-amber',
  'mm-c-sage',
  'mm-c-slate',
  'mm-c-teal',
];

function MemoryIcon({ symbolId }: { symbolId: number }) {
  const Icon = ICON_MAP[symbolId % ICON_MAP.length];
  return <Icon size={28} strokeWidth={2.1} aria-hidden="true" />;
}

export function MemoryMatchGame({
  initialSize = 16,
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: MemoryMatchGameProps) {
  const [size, setSize] = useState<MemoryMatchSize>(() => {
    const saved = loadMemoryMatchProgress();
    if (saved && !saved.completed) return saved.size;
    return initialSize;
  });
  const [sessionKey, setSessionKey] = useState(0);

  return (
    <MemoryMatchSession
      key={`${size}-${sessionKey}`}
      size={size}
      settings={settings}
      onBack={onBack}
      onChangeSize={(nextSize) => {
        feedback('toggle', 'light');
        saveMemoryMatchProgress(null);
        setSize(nextSize);
        setSessionKey((k) => k + 1);
      }}
      onNewGame={() => {
        feedback('tap', 'light');
        saveMemoryMatchProgress(null);
        setSessionKey((k) => k + 1);
      }}
      onToggleTheme={onToggleTheme}
      onToggleAudio={onToggleAudio}
      onToggleHaptics={onToggleHaptics}
    />
  );
}

interface SessionProps {
  size: MemoryMatchSize;
  settings: AppSettings;
  onBack: () => void;
  onChangeSize: (size: MemoryMatchSize) => void;
  onNewGame: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

function MemoryMatchSession({
  size,
  settings,
  onBack,
  onChangeSize,
  onNewGame,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SessionProps) {
  const [progress, setProgress] = useState<MemoryMatchProgress>(() => {
    const saved = loadMemoryMatchProgress();
    if (saved && saved.size === size && !saved.completed && saved.cards.length === size) {
      return saved;
    }
    return createMemoryMatchProgress(size);
  });
  const [stats, setStats] = useState<MemoryMatchStats>(() => loadMemoryMatchStats());
  const [flippedIds, setFlippedIds] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const mismatchTimerRef = useRef<number | null>(null);

  const [elapsed] = useTimer(progress.elapsedSeconds, !progress.completed && !showHelp);

  useEffect(() => {
    saveMemoryMatchProgress({ ...progress, elapsedSeconds: elapsed });
  }, [progress, elapsed]);

  useEffect(() => {
    return () => {
      if (mismatchTimerRef.current !== null) {
        window.clearTimeout(mismatchTimerRef.current);
      }
    };
  }, []);

  const totalPairs = size / 2;

  const handleCardTap = useCallback(
    (card: MemoryMatchCard) => {
      if (locked || progress.completed || card.matched || flippedIds.includes(card.id)) return;
      feedback('tap', 'light');

      const nextFlipped = [...flippedIds, card.id];
      setFlippedIds(nextFlipped);

      if (nextFlipped.length < 2) return;

      const [firstId, secondId] = nextFlipped;
      const first = progress.cards.find((c) => c.id === firstId);
      const second = progress.cards.find((c) => c.id === secondId);
      if (!first || !second) return;

      const nextMoves = progress.moves + 1;

      if (first.symbolId === second.symbolId) {
        const nextCards = progress.cards.map((c) =>
          c.id === firstId || c.id === secondId ? { ...c, matched: true } : c
        );
        const completed = isMemoryMatchComplete(nextCards);
        const nextPairs = progress.pairsFound + 1;
        setFlippedIds([]);
        setProgress((prev) => ({
          ...prev,
          cards: nextCards,
          moves: nextMoves,
          pairsFound: nextPairs,
          elapsedSeconds: elapsed,
          completed,
        }));
        if (completed) {
          feedback('win', 'success');
          const nextStats = recordMemoryMatchWin(size, nextMoves, elapsed);
          setStats(nextStats);
          window.setTimeout(() => setShowWin(true), 420);
        } else {
          feedback('check-ok', 'light');
        }
      } else {
        setLocked(true);
        setProgress((prev) => ({ ...prev, moves: nextMoves }));
        mismatchTimerRef.current = window.setTimeout(() => {
          setFlippedIds([]);
          setLocked(false);
          mismatchTimerRef.current = null;
        }, 720);
      }
    },
    [locked, progress, flippedIds, elapsed, size]
  );

  const bestMoves = stats.bestMoves[size];

  return (
    <div className="screen game-locked">
      <TopBar
        title="Memory Match"
        subtitle={size === 16 ? '4×4 Calm' : '4×5 Classic'}
        onBack={onBack}
        onHelp={() => setShowHelp(true)}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="mm-main">
        <div className="mm-toolbar">
          <div className="segmented" role="tablist" aria-label="Grid size">
            <button
              type="button"
              role="tab"
              aria-selected={size === 16}
              className={`seg-btn ${size === 16 ? 'active' : ''}`}
              id="btn-mm-16"
              onClick={() => size !== 16 && onChangeSize(16)}
            >
              4×4
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={size === 20}
              className={`seg-btn ${size === 20 ? 'active' : ''}`}
              id="btn-mm-20"
              onClick={() => size !== 20 && onChangeSize(20)}
            >
              4×5
            </button>
          </div>
          <button
            type="button"
            className="icon-pill-btn"
            id="btn-mm-new"
            onClick={onNewGame}
            aria-label="Shuffle new game"
          >
            <RotateCcw size={15} />
            <span>New</span>
          </button>
        </div>

        <div className="mm-stats-strip">
          <div className="mm-stat">
            <span className="mm-stat-label">Pairs</span>
            <span className="mm-stat-value" id="mm-pairs">
              {progress.pairsFound}/{totalPairs}
            </span>
          </div>
          <div className="mm-stat">
            <span className="mm-stat-label">Moves</span>
            <span className="mm-stat-value" id="mm-moves">
              {progress.moves}
            </span>
          </div>
          <div className="mm-stat">
            <span className="mm-stat-label">Time</span>
            <span className="mm-stat-value">{formatDuration(elapsed)}</span>
          </div>
          <div className="mm-stat">
            <span className="mm-stat-label">Best</span>
            <span className="mm-stat-value">{bestMoves ?? '—'}</span>
          </div>
        </div>

        <div className="mm-board-wrap">
          <div className={`mm-grid ${size === 20 ? 'rows-5' : 'rows-4'}`} role="grid" aria-label="Memory Match board">
            {progress.cards.map((card) => {
              const isFlipped = card.matched || flippedIds.includes(card.id);
              const colorCls = ICON_COLORS[card.symbolId % ICON_COLORS.length];
              return (
                <button
                  key={card.id}
                  type="button"
                  id={`mm-card-${card.id}`}
                  className={`mm-card ${isFlipped ? 'flipped' : ''} ${card.matched ? 'matched' : ''}`}
                  onClick={() => handleCardTap(card)}
                  aria-label={isFlipped ? `Card symbol ${card.symbolId + 1}` : 'Face-down card'}
                  disabled={card.matched}
                >
                  <div className="mm-card-inner">
                    <div className="mm-card-face mm-card-back" aria-hidden="true">
                      <span className="mm-back-dot" />
                    </div>
                    <div className={`mm-card-face mm-card-front ${colorCls}`}>
                      <MemoryIcon symbolId={card.symbolId} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </main>

      {showHelp && <HowToPlaySheet gameId="memory-match" onClose={() => setShowHelp(false)} />}

      {showWin && (
        <CompletionSheet
          title="All pairs matched"
          subtitle={`${size === 16 ? '4×4' : '4×5'} Memory Match complete`}
          elapsedSeconds={elapsed}
          streak={progress.moves}
          thirdStatLabel="Best Moves"
          thirdStatValue={bestMoves !== undefined ? String(bestMoves) : '—'}
          statLabelsOverride={{
            first: 'Time',
            firstValue: formatDuration(elapsed),
            second: 'Moves',
          }}
          primaryLabel="Play again"
          onPrimary={() => {
            setShowWin(false);
            onNewGame();
          }}
          secondaryLabel="Home Hub"
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </div>
  );
}
