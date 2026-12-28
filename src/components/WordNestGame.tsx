import { Delete, RotateCcw, Shuffle, Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { feedback } from '../lib/feedback';
import {
  getDailyWordNestPuzzle,
  getPracticeWordNestPuzzle,
  getWordNestMaxScore,
  getWordNestRank,
  isWordNestPangram,
  scoreWordNestWord,
  validateWordNestGuess,
} from '../lib/wordNest';
import {
  loadWordNestProgress,
  loadWordNestStats,
  recordWordNestScore,
  saveWordNestProgress,
} from '../lib/storage';
import type { AppSettings, WordNestPuzzle } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { HowToPlaySheet } from './HowToPlaySheet';
import { TopBar } from './TopBar';

interface WordNestGameProps {
  todayKey: string;
  initialMode: 'daily' | 'practice';
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

const HEX_POSITIONS: Array<{ x: number; y: number }> = [
  { x: 0, y: -62 },
  { x: 54, y: -31 },
  { x: 54, y: 31 },
  { x: 0, y: 62 },
  { x: -54, y: 31 },
  { x: -54, y: -31 },
];

export function WordNestGame({
  todayKey,
  initialMode,
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: WordNestGameProps) {
  const [mode, setMode] = useState<'daily' | 'practice'>(initialMode);
  const [puzzle, setPuzzle] = useState<WordNestPuzzle>(() =>
    initialMode === 'daily' ? getDailyWordNestPuzzle(todayKey) : getPracticeWordNestPuzzle()
  );

  const puzzleKey = mode === 'daily' ? `daily-${todayKey}` : `practice-${puzzle.id}`;
  const [outerOrder, setOuterOrder] = useState<string[]>(() => [...puzzle.outer]);
  const [foundWords, setFoundWords] = useState<string[]>(() => {
    if (initialMode === 'daily') {
      return loadWordNestProgress(`daily-${todayKey}`)?.foundWords ?? [];
    }
    return [];
  });
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState<{ text: string; kind: 'ok' | 'err' | 'pangram' } | null>(null);
  const [completed, setCompleted] = useState<boolean>(() => {
    if (initialMode === 'daily') {
      return loadWordNestProgress(`daily-${todayKey}`)?.completed ?? false;
    }
    return false;
  });
  const [showCompleteSheet, setShowCompleteSheet] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [stats, setStats] = useState(() => loadWordNestStats());

  const maxScore = useMemo(() => getWordNestMaxScore(puzzle), [puzzle]);
  const score = useMemo(
    () => foundWords.reduce((sum, w) => sum + scoreWordNestWord(puzzle, w), 0),
    [foundWords, puzzle]
  );
  const rank = getWordNestRank(score, maxScore);
  const progressPct = Math.min(100, maxScore > 0 ? Math.round((score / maxScore) * 100) : 0);

  const flashNotice = useCallback((text: string, kind: 'ok' | 'err' | 'pangram') => {
    setNotice({ text, kind });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 1800);
  }, []);

  const switchMode = (nextMode: 'daily' | 'practice') => {
    feedback('toggle', 'light');
    setMode(nextMode);
    const nextPuzzle =
      nextMode === 'daily'
        ? getDailyWordNestPuzzle(todayKey)
        : getPracticeWordNestPuzzle(puzzle.id);
    setPuzzle(nextPuzzle);
    setOuterOrder([...nextPuzzle.outer]);
    setDraft('');
    setNotice(null);
    setShowCompleteSheet(false);
    if (nextMode === 'daily') {
      const saved = loadWordNestProgress(`daily-${todayKey}`);
      setFoundWords(saved?.foundWords ?? []);
      setCompleted(saved?.completed ?? false);
    } else {
      setFoundWords([]);
      setCompleted(false);
    }
  };

  const handleNewPractice = () => {
    feedback('toggle', 'light');
    const nextPuzzle = getPracticeWordNestPuzzle(puzzle.id);
    setMode('practice');
    setPuzzle(nextPuzzle);
    setOuterOrder([...nextPuzzle.outer]);
    setFoundWords([]);
    setCompleted(false);
    setDraft('');
    setNotice(null);
    setShowCompleteSheet(false);
  };

  const handleShuffle = () => {
    feedback('tap', 'light');
    setOuterOrder((prev) => {
      const next = [...prev];
      for (let i = next.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [next[i], next[j]] = [next[j], next[i]];
      }
      return next;
    });
  };

  const handleSubmit = useCallback(() => {
    const res = validateWordNestGuess(puzzle, draft, foundWords);
    if (!res.ok) {
      feedback('check-bad', 'warning');
      flashNotice(res.reason, 'err');
      setDraft('');
      return;
    }

    const nextFound = [...foundWords, res.word].sort();
    const nextScore = score + res.points;
    const hitGoal = !completed && (nextScore >= Math.ceil(maxScore * 0.35) || res.isPangram);
    const nextCompleted = completed || hitGoal;

    setFoundWords(nextFound);
    setDraft('');
    if (nextCompleted && !completed) setCompleted(true);

    if (mode === 'daily') {
      saveWordNestProgress({
        puzzleKey,
        puzzleId: puzzle.id,
        foundWords: nextFound,
        score: nextScore,
        completed: nextCompleted,
        isDaily: true,
        dateKey: todayKey,
      });
    }

    const updated = recordWordNestScore(nextScore, 1, hitGoal, mode === 'daily', todayKey);
    setStats(updated);

    if (res.isPangram) {
      feedback('win', 'success');
      flashNotice(`Pangram! +${res.points}`, 'pangram');
    } else {
      feedback('check-ok', 'light');
      flashNotice(`+${res.points} · ${res.word}`, 'ok');
    }

    if (hitGoal && mode === 'daily') {
      setShowCompleteSheet(true);
    }
  }, [puzzle, draft, foundWords, score, completed, maxScore, mode, puzzleKey, todayKey, flashNotice]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showHelp || showCompleteSheet) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmit();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setDraft((d) => d.slice(0, -1));
      } else if (e.key === ' ') {
        e.preventDefault();
        handleShuffle();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        const ch = e.key.toUpperCase();
        if (ch === puzzle.center || outerOrder.includes(ch)) {
          setDraft((d) => (d.length < 14 ? d + ch : d));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSubmit, outerOrder, puzzle.center, showCompleteSheet, showHelp]);

  const appendLetter = (ch: string) => {
    feedback('key', 'light');
    setDraft((d) => (d.length < 14 ? d + ch : d));
  };

  return (
    <>
      <TopBar
        title="Word Nest"
        subtitle={mode === 'daily' ? 'Daily Hive' : 'Practice Hive'}
        onBack={onBack}
        onHelp={() => setShowHelp(true)}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="wn-body">
        <div className="su-top-strip">
          <div className="su-diff-switch" role="tablist" aria-label="Word Nest mode">
            <button
              type="button"
              role="tab"
              id="wn-mode-daily"
              aria-selected={mode === 'daily'}
              className={`su-diff-btn ${mode === 'daily' ? 'active' : ''}`}
              onClick={() => switchMode('daily')}
            >
              Daily
            </button>
            <button
              type="button"
              role="tab"
              id="wn-mode-practice"
              aria-selected={mode === 'practice'}
              className={`su-diff-btn ${mode === 'practice' ? 'active' : ''}`}
              onClick={() => switchMode('practice')}
            >
              Practice
            </button>
          </div>
          <span className="timer-pill tabular" id="wn-score-pill">
            {score} / {maxScore} pts · {rank}
          </span>
        </div>

        <div className="wn-progress-track" aria-label="Hive rank progress">
          <div className="wn-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <div className="wn-found-strip" aria-label="Found words">
          {foundWords.length === 0 ? (
            <span className="wn-found-empty">Find 4+ letter words with {puzzle.center}</span>
          ) : (
            foundWords.map((w) => (
              <span
                key={w}
                className={`wn-word-pill ${isWordNestPangram(puzzle, w) ? 'pangram' : ''}`}
              >
                {isWordNestPangram(puzzle, w) && <Sparkles size={11} />}
                {w}
              </span>
            ))
          )}
        </div>

        <div className="wn-draft-area">
          <div className={`wn-notice ${notice ? `show ${notice.kind}` : ''}`} role="status">
            {notice?.text ?? ''}
          </div>
          <div className="wn-draft" id="wn-draft" aria-live="polite">
            {draft ? (
              [...draft].map((ch, i) => (
                <span key={i} className={ch === puzzle.center ? 'center-char' : ''}>
                  {ch}
                </span>
              ))
            ) : (
              <span className="wn-draft-placeholder">Tap letters…</span>
            )}
          </div>
        </div>

        <div className="wn-hive-wrap">
          <svg
            className="wn-hive-svg"
            viewBox="-115 -108 230 216"
            role="group"
            aria-label="Letter hive"
          >
            {/* Center hex */}
            <g
              className="wn-hex center"
              role="button"
              tabIndex={0}
              aria-label={`Center letter ${puzzle.center}`}
              onClick={() => appendLetter(puzzle.center)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') appendLetter(puzzle.center);
              }}
            >
              <polygon points="32,0 16,28 -16,28 -32,0 -16,-28 16,-28" />
              <text y="7" textAnchor="middle">{puzzle.center}</text>
            </g>

            {/* Outer 6 hexes */}
            {outerOrder.map((ch, idx) => {
              const pos = HEX_POSITIONS[idx];
              return (
                <g
                  key={`${ch}-${idx}`}
                  className="wn-hex outer"
                  transform={`translate(${pos.x}, ${pos.y})`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Letter ${ch}`}
                  onClick={() => appendLetter(ch)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') appendLetter(ch);
                  }}
                >
                  <polygon points="32,0 16,28 -16,28 -32,0 -16,-28 16,-28" />
                  <text y="7" textAnchor="middle">{ch}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="wn-controls">
          <button
            type="button"
            id="btn-wn-delete"
            className="btn btn-ghost"
            onClick={() => {
              feedback('tap', 'light');
              setDraft((d) => d.slice(0, -1));
            }}
            disabled={draft.length === 0}
          >
            <Delete size={16} /> Delete
          </button>
          <button
            type="button"
            id="btn-wn-shuffle"
            className="icon-btn bordered"
            onClick={handleShuffle}
            aria-label="Shuffle outer letters"
            title="Shuffle"
          >
            <RotateCcw size={16} />
          </button>
          <button
            type="button"
            id="btn-wn-enter"
            className="btn btn-amber"
            onClick={handleSubmit}
            disabled={draft.length < 4}
          >
            Enter
          </button>
        </div>

        {mode === 'practice' && (
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button type="button" className="mini-action-btn" onClick={handleNewPractice}>
              <Shuffle size={13} /> New Hive
            </button>
          </div>
        )}
      </div>

      {showHelp && <HowToPlaySheet gameId="word-nest" onClose={() => setShowHelp(false)} />}

      {showCompleteSheet && (
        <CompletionSheet
          title="Daily hive bloomed!"
          subtitle={`Rank: ${rank} · Keep hunting all ${puzzle.words.length} words`}
          elapsedSeconds={0}
          streak={stats.currentStreak}
          thirdStatLabel="Found"
          thirdStatValue={`${foundWords.length}/${puzzle.words.length}`}
          primaryLabel="Keep Playing"
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Score', firstValue: `${score} pts`, second: 'Streak' }}
          onPrimary={() => setShowCompleteSheet(false)}
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </>
  );
}
