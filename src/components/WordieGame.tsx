import { Delete, RotateCcw, Share2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { feedback } from '../lib/feedback';
import { shareText } from '../lib/share';
import {
  getActiveStreak,
  loadWordieProgress,
  loadWordieStats,
  recordWordieResult,
  saveWordieProgress,
} from '../lib/storage';
import {
  buildWordieShareText,
  evaluateWordieGuess,
  getDailyWordieTarget,
  getPracticeWordieTarget,
  getWordieKeyStates,
  isValidWordieGuess,
} from '../lib/wordie';
import type { AppSettings, WordieProgress, WordieStats } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface WordieGameProps {
  todayKey: string;
  initialMode?: 'daily' | 'practice';
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

export function WordieGame({
  todayKey,
  initialMode = 'daily',
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: WordieGameProps) {
  const [mode, setMode] = useState<'daily' | 'practice'>(initialMode);
  const [practiceSeed, setPracticeSeed] = useState(() => Date.now());

  return (
    <WordieSession
      key={`${mode}-${mode === 'daily' ? todayKey : practiceSeed}`}
      mode={mode}
      todayKey={todayKey}
      practiceSeed={practiceSeed}
      settings={settings}
      onBack={onBack}
      onChangeMode={(m) => {
        feedback('toggle', 'light');
        setMode(m);
      }}
      onNewPractice={() => {
        feedback('tap', 'light');
        setPracticeSeed(Date.now());
      }}
      onToggleTheme={onToggleTheme}
      onToggleAudio={onToggleAudio}
      onToggleHaptics={onToggleHaptics}
    />
  );
}

interface SessionProps {
  mode: 'daily' | 'practice';
  todayKey: string;
  practiceSeed: number;
  settings: AppSettings;
  onBack: () => void;
  onChangeMode: (mode: 'daily' | 'practice') => void;
  onNewPractice: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

function WordieSession({
  mode,
  todayKey,
  practiceSeed,
  settings,
  onBack,
  onChangeMode,
  onNewPractice,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SessionProps) {
  const isDaily = mode === 'daily';
  const puzzleKey = isDaily ? `daily-${todayKey}` : `practice-${practiceSeed}`;

  const [progress, setProgress] = useState<WordieProgress>(() => {
    if (isDaily) {
      const saved = loadWordieProgress(puzzleKey);
      if (saved && saved.target?.length === 5) return saved;
    }
    return {
      puzzleKey,
      target: isDaily ? getDailyWordieTarget(todayKey) : getPracticeWordieTarget(practiceSeed),
      guesses: [],
      completed: false,
      won: false,
      isDaily,
      dateKey: isDaily ? todayKey : undefined,
    };
  });

  const [stats, setStats] = useState<WordieStats>(() => loadWordieStats());
  const [currentGuess, setCurrentGuess] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [shakeRow, setShakeRow] = useState(false);
  const [showSheet, setShowSheet] = useState(false);

  useEffect(() => {
    if (isDaily) {
      saveWordieProgress(progress);
    }
  }, [progress, isDaily]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setShakeRow(true);
    window.setTimeout(() => setShakeRow(false), 360);
    window.setTimeout(() => setToast(null), 1800);
  }, []);

  const keyStates = useMemo(
    () => getWordieKeyStates(progress.guesses, progress.target),
    [progress.guesses, progress.target]
  );

  const handleKey = useCallback(
    (key: string) => {
      if (progress.completed) return;

      if (key === 'BACK' || key === 'BACKSPACE') {
        if (currentGuess.length > 0) {
          feedback('erase', 'light');
          setCurrentGuess((prev) => prev.slice(0, -1));
        }
        return;
      }

      if (key === 'ENTER') {
        if (currentGuess.length < 5) {
          feedback('check-bad', 'warning');
          showToast('Not enough letters');
          return;
        }
        if (!isValidWordieGuess(currentGuess)) {
          feedback('check-bad', 'warning');
          showToast('Not in word list');
          return;
        }

        const nextGuesses = [...progress.guesses, currentGuess];
        const won = currentGuess === progress.target;
        const completed = won || nextGuesses.length >= 6;

        setCurrentGuess('');
        setProgress((prev) => ({
          ...prev,
          guesses: nextGuesses,
          won,
          completed,
        }));

        if (won) {
          feedback('win', 'success');
          const nextStats = recordWordieResult(true, nextGuesses.length, isDaily, todayKey);
          setStats(nextStats);
          window.setTimeout(() => setShowSheet(true), 420);
        } else if (completed) {
          feedback('check-bad', 'warning');
          const nextStats = recordWordieResult(false, nextGuesses.length, isDaily, todayKey);
          setStats(nextStats);
          window.setTimeout(() => setShowSheet(true), 420);
        } else {
          const evals = evaluateWordieGuess(currentGuess, progress.target);
          feedback(evals.includes('correct') ? 'check-ok' : 'key', 'light');
        }
        return;
      }

      if (/^[A-Z]$/.test(key) && currentGuess.length < 5) {
        feedback('key', 'light');
        setCurrentGuess((prev) => prev + key);
      }
    },
    [progress.completed, progress.guesses, progress.target, currentGuess, isDaily, todayKey, showToast]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleKey('ENTER');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKey('BACK');
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        handleKey(e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleKey]);

  const handleShare = async () => {
    const text = buildWordieShareText(
      progress.guesses,
      progress.target,
      progress.won,
      isDaily ? todayKey : 'Practice'
    );
    const res = await shareText('PauseGrid Wordie', text);
    showToast(res === 'copied' ? 'Copied result' : res === 'shared' ? 'Shared!' : 'Share unavailable');
  };

  const streak = getActiveStreak(stats, todayKey);

  return (
    <div className="screen game-locked">
      <TopBar
        title="Wordie"
        subtitle={isDaily ? 'Daily 5-Letter' : 'Practice Mode'}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="wd-main">
        <div className="wd-toolbar">
          <div className="segmented" role="tablist" aria-label="Wordie mode">
            <button
              type="button"
              role="tab"
              id="btn-wd-daily"
              aria-selected={isDaily}
              className={`seg-btn ${isDaily ? 'active' : ''}`}
              onClick={() => !isDaily && onChangeMode('daily')}
            >
              Daily
            </button>
            <button
              type="button"
              role="tab"
              id="btn-wd-practice"
              aria-selected={!isDaily}
              className={`seg-btn ${!isDaily ? 'active' : ''}`}
              onClick={() => isDaily && onChangeMode('practice')}
            >
              Practice
            </button>
          </div>

          <div className="wd-toolbar-right">
            {progress.completed && (
              <button
                type="button"
                className="icon-pill-btn"
                id="btn-wd-share"
                onClick={() => void handleShare()}
                aria-label="Share Wordie result"
              >
                <Share2 size={14} />
                <span>Share</span>
              </button>
            )}
            {!isDaily && (
              <button
                type="button"
                className="icon-pill-btn"
                id="btn-wd-new"
                onClick={onNewPractice}
                aria-label="New practice word"
              >
                <RotateCcw size={14} />
                <span>New</span>
              </button>
            )}
          </div>
        </div>

        <div className="wd-toast-slot" aria-live="polite">
          {toast && <div className="wd-toast">{toast}</div>}
          {!toast && progress.completed && !progress.won && (
            <div className="wd-toast">Answer: {progress.target}</div>
          )}
        </div>

        <div className="wd-grid-wrap">
          <div className="wd-grid" role="grid" aria-label="Wordie guesses">
            {Array.from({ length: 6 }, (_, r) => {
              const submitted = r < progress.guesses.length;
              const isCurrent = r === progress.guesses.length && !progress.completed;
              const word = submitted ? progress.guesses[r] : isCurrent ? currentGuess : '';
              const states = submitted ? evaluateWordieGuess(word, progress.target) : null;

              return (
                <div
                  key={r}
                  className={`wd-row ${isCurrent && shakeRow ? 'shake' : ''}`}
                  role="row"
                >
                  {Array.from({ length: 5 }, (_, c) => {
                    const letter = word[c] ?? '';
                    const state = states ? states[c] : letter ? 'typed' : 'empty';
                    return (
                      <div
                        key={c}
                        id={`wd-cell-${r}-${c}`}
                        className={`wd-cell ${state}`}
                        role="gridcell"
                        aria-label={letter ? `${letter} ${state}` : 'empty'}
                      >
                        {letter}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        <div className="wd-keyboard" role="group" aria-label="Wordie keyboard">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="wd-kb-row">
              {row.map((key) => {
                const isWide = key === 'ENTER' || key === 'BACK';
                const state = isWide ? '' : keyStates[key] ?? 'empty';
                return (
                  <button
                    key={key}
                    type="button"
                    id={`wd-key-${key}`}
                    className={`wd-key ${isWide ? 'wide' : ''} ${state}`}
                    onClick={() => handleKey(key)}
                    aria-label={key === 'BACK' ? 'Backspace' : key}
                  >
                    {key === 'BACK' ? <Delete size={17} /> : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </main>

      {showSheet && (
        <CompletionSheet
          title={progress.won ? 'Nicely guessed!' : `Word was ${progress.target}`}
          subtitle={
            progress.won
              ? `Solved in ${progress.guesses.length} of 6 guesses`
              : 'Better luck on the next word'
          }
          elapsedSeconds={0}
          streak={streak}
          thirdStatLabel="Win %"
          thirdStatValue={
            stats.totalPlayed > 0
              ? `${Math.round((stats.totalWins / stats.totalPlayed) * 100)}%`
              : '0%'
          }
          statLabelsOverride={{
            first: 'Guesses',
            firstValue: progress.won ? `${progress.guesses.length}/6` : 'X/6',
            second: 'Day Streak',
          }}
          primaryLabel={isDaily ? 'Practice Word' : 'Next Word'}
          onPrimary={() => {
            setShowSheet(false);
            if (isDaily) onChangeMode('practice');
            else onNewPractice();
          }}
          secondaryLabel="Home Hub"
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </div>
  );
}
