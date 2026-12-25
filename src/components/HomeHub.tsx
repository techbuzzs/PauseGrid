import {
  Archive,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Grid3X3,
  LayoutGrid,
  Play,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useState } from 'react';
import { getDailyCrossword } from '../lib/crossword';
import { formatDateDisplay, formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  getActiveStreak,
  loadBlockProgress,
  loadBlockStats,
  loadBubbleProgress,
  loadBubbleStats,
  loadCombinedStreak,
  loadCrosswordProgress,
  loadCrosswordStats,
  loadSudokuProgress,
  loadSudokuStats,
} from '../lib/storage';
import { DIFFICULTY_LABEL } from '../lib/sudoku';
import type { AppSettings, Screen, SudokuDifficulty } from '../types/game';
import { TopBar } from './TopBar';

interface HomeHubProps {
  todayKey: string;
  settings: AppSettings;
  onNavigate: (screen: Screen) => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function HomeHub({
  todayKey,
  settings,
  onNavigate,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: HomeHubProps) {
  const [sudokuDiff, setSudokuDiff] = useState<SudokuDifficulty>('easy');

  const dailyCw = getDailyCrossword(todayKey);
  const cwProgress = loadCrosswordProgress(dailyCw.id);
  const cwStats = loadCrosswordStats();
  const cwStreak = getActiveStreak(cwStats, todayKey);
  const cwDoneToday = cwStats.completedDates.includes(todayKey) || Boolean(cwProgress?.completed && cwProgress.dateKey === todayKey);
  const cwInProgress = Boolean(cwProgress && !cwProgress.completed && cwProgress.entries.flat().some(Boolean));

  const suStats = loadSudokuStats();
  const suStreak = getActiveStreak(suStats, todayKey);
  const suProgressEasy = loadSudokuProgress(todayKey, 'easy');
  const suProgressMed = loadSudokuProgress(todayKey, 'medium');
  const suProgressHard = loadSudokuProgress(todayKey, 'hard');
  const suSelectedProgress =
    sudokuDiff === 'easy' ? suProgressEasy : sudokuDiff === 'medium' ? suProgressMed : suProgressHard;
  const suDoneToday = suStats.completedDates.includes(todayKey);
  const suInProgress = Boolean(suSelectedProgress && !suSelectedProgress.completed);

  const blockStats = loadBlockStats();
  const blockProg = loadBlockProgress();
  const blockInProgress = Boolean(blockProg && !blockProg.gameOver && blockProg.score > 0);

  const bubbleStats = loadBubbleStats();
  const bubbleProg = loadBubbleProgress();
  const bubbleInProgress = Boolean(bubbleProg && !bubbleProg.gameOver && bubbleProg.score > 0);

  const combined = loadCombinedStreak(todayKey);
  const dailyDoneCount = (cwDoneToday ? 1 : 0) + (suDoneToday ? 1 : 0);
  const bestSudokuTime =
    suStats.bestTimes[sudokuDiff] !== undefined ? formatDuration(suStats.bestTimes[sudokuDiff]!) : '—';

  const openCrosswordDaily = () => {
    feedback('tap', 'light');
    onNavigate({ view: 'crossword', puzzleId: dailyCw.id, isDaily: true });
  };

  const openCrosswordArchive = () => {
    feedback('tap', 'light');
    onNavigate({ view: 'crossword-archive' });
  };

  const openSudokuDaily = () => {
    feedback('tap', 'light');
    onNavigate({ view: 'sudoku', difficulty: sudokuDiff, dateKey: todayKey });
  };

  const openBlockPuzzle = () => {
    feedback('tap', 'light');
    onNavigate({ view: 'block-puzzle' });
  };

  const openBubbleShooter = () => {
    feedback('tap', 'light');
    onNavigate({ view: 'bubble-shooter' });
  };

  return (
    <>
      <TopBar
        variant="home"
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="home-scroll">
        {/* Daily Challenge Progress Card */}
        <section className="daily-summary" aria-label="Daily Challenge Progress">
          <div className="daily-summary-top">
            <div>
              <div className="date-label">{formatDateDisplay(todayKey)}</div>
              <h2 className="daily-heading">
                {dailyDoneCount === 2
                  ? 'Daily pause complete'
                  : dailyDoneCount === 1
                    ? 'One puzzle to go today'
                    : 'Today’s calm challenge'}
              </h2>
            </div>
            <div className="streak-chip tabular" aria-label={`Total streak ${combined.current} days`}>
              <Flame size={15} />
              <span>{combined.current}d</span>
            </div>
          </div>

          <div className="progress-row">
            <div className="progress-track" role="progressbar" aria-valuenow={dailyDoneCount} aria-valuemin={0} aria-valuemax={2}>
              <div className="progress-fill" style={{ width: `${(dailyDoneCount / 2) * 100}%` }} />
            </div>
            <span className="progress-meta tabular">{dailyDoneCount} / 2 done</span>
          </div>

          <div className="daily-stats-strip">
            <div className="stat-cell">
              <span className="stat-value tabular">{combined.best}d</span>
              <span className="stat-label">Best streak</span>
            </div>
            <div className="stat-cell">
              <span className="stat-value tabular">{cwStats.totalSolved + suStats.totalSolved}</span>
              <span className="stat-label">Solved total</span>
            </div>
            <div className="stat-cell">
              <span className="stat-value tabular">
                {cwStreak > 0 || suStreak > 0 ? `${Math.max(cwStreak, suStreak)}d` : '0d'}
              </span>
              <span className="stat-label">Top game streak</span>
            </div>
          </div>
        </section>

        {/* Active Wave 1 Games */}
        <div className="section-header">
          <h3 className="section-title">Daily Games</h3>
          <span className="date-label" style={{ margin: 0 }}>
            Offline ready
          </span>
        </div>

        <section className="game-list">
          {/* 5x5 Mini Crossword */}
          <article className="game-card">
            <div className="game-card-main">
              <div className="game-tile crossword" aria-hidden="true">
                <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
                  <rect x="2" y="2" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.28" />
                  <rect x="9" y="2" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="16" y="2" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="2" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="9" y="9" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.9" />
                  <rect x="16" y="9" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="2" y="16" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="9" y="16" width="6" height="6" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
                  <rect x="16" y="16" width="6" height="6" rx="1.5" fill="currentColor" opacity="0.28" />
                </svg>
              </div>
              <div className="game-info">
                <div className="game-title-row">
                  <span className="game-title">5×5 Mini Crossword</span>
                  {cwDoneToday ? (
                    <span className="status-badge done">
                      <CheckCircle2 size={11} /> Done
                    </span>
                  ) : cwInProgress ? (
                    <span className="status-badge progress">
                      <Clock size={11} /> {formatDuration(cwProgress!.elapsedSeconds)}
                    </span>
                  ) : null}
                </div>
                <div className="game-desc">
                  Today: <strong>{dailyCw.title}</strong> · {cwStreak}d streak · 30-puzzle pack
                </div>
              </div>
            </div>
            <div className="game-card-actions">
              <button type="button" className="btn btn-sage" id="btn-play-crossword" onClick={openCrosswordDaily}>
                <Play size={16} fill="currentColor" />
                {cwDoneToday ? 'Review Daily' : cwInProgress ? 'Resume Daily' : 'Play Daily'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                id="btn-open-archive"
                onClick={openCrosswordArchive}
                aria-label="Open crossword archive"
              >
                <Archive size={16} />
                Archive
              </button>
            </div>
          </article>

          {/* 9x9 Sudoku */}
          <article className="game-card">
            <div className="game-card-main">
              <div className="game-tile sudoku" aria-hidden="true">
                <Grid3X3 size={28} strokeWidth={2} />
              </div>
              <div className="game-info">
                <div className="game-title-row">
                  <span className="game-title">9×9 Sudoku</span>
                  {suDoneToday ? (
                    <span className="status-badge done">
                      <CheckCircle2 size={11} /> Done
                    </span>
                  ) : suInProgress ? (
                    <span className="status-badge progress">
                      <Clock size={11} /> {formatDuration(suSelectedProgress!.elapsedSeconds)}
                    </span>
                  ) : null}
                </div>
                <div className="game-desc">
                  {DIFFICULTY_LABEL[sudokuDiff]} best: <span className="tabular">{bestSudokuTime}</span> · {suStreak}d streak
                </div>
              </div>
            </div>

            <div className="diff-pills" role="tablist" aria-label="Sudoku difficulty">
              {(['easy', 'medium', 'hard'] as SudokuDifficulty[]).map((diff) => {
                const prog =
                  diff === 'easy' ? suProgressEasy : diff === 'medium' ? suProgressMed : suProgressHard;
                return (
                  <button
                    key={diff}
                    type="button"
                    role="tab"
                    id={`btn-su-diff-${diff}`}
                    aria-selected={sudokuDiff === diff}
                    className={`diff-pill ${sudokuDiff === diff ? 'active' : ''}`}
                    onClick={() => {
                      feedback('tap', 'light');
                      setSudokuDiff(diff);
                    }}
                  >
                    {DIFFICULTY_LABEL[diff]}
                    {prog?.completed && <CheckCircle2 size={12} />}
                  </button>
                );
              })}
            </div>

            <div className="game-card-actions">
              <button type="button" className="btn btn-slate" id="btn-play-sudoku" onClick={openSudokuDaily}>
                <Play size={16} fill="currentColor" />
                {suSelectedProgress?.completed
                  ? `View ${DIFFICULTY_LABEL[sudokuDiff]}`
                  : suInProgress
                    ? `Resume ${DIFFICULTY_LABEL[sudokuDiff]}`
                    : `Play ${DIFFICULTY_LABEL[sudokuDiff]}`}
              </button>
            </div>
          </article>
        </section>

        {/* Wave 2 Relaxed Endless Games */}
        <div className="section-header" style={{ marginTop: 4 }}>
          <h3 className="section-title">Relaxed Play</h3>
          <span className="date-label" style={{ margin: 0 }}>
            Wave 2 · Endless
          </span>
        </div>

        <section className="coming-soon-grid" aria-label="Relaxed endless games">
          <button
            type="button"
            id="btn-play-block-puzzle"
            className="wave2-card"
            onClick={openBlockPuzzle}
          >
            <div className="wave2-card-top">
              <div className="game-tile block" style={{ width: 46, height: 46, borderRadius: 13 }} aria-hidden="true">
                <LayoutGrid size={22} />
              </div>
              {blockInProgress ? (
                <span className="status-badge progress tabular">{blockProg!.score}</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Block Puzzle</div>
              <div className="wave2-desc">
                Relaxed 8×8 placement · Best <strong className="tabular">{blockStats.bestScore}</strong>
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-bubble-shooter"
            className="wave2-card"
            onClick={openBubbleShooter}
          >
            <div className="wave2-card-top">
              <div className="game-tile bubble" style={{ width: 46, height: 46, borderRadius: 13 }} aria-hidden="true">
                <Circle size={22} strokeWidth={2.2} />
              </div>
              {bubbleInProgress ? (
                <span className="status-badge progress tabular">Lv {bubbleProg!.level}</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Bubble Shooter</div>
              <div className="wave2-desc">
                Pastel bursts · Best <strong className="tabular">{bubbleStats.bestScore}</strong>
              </div>
            </div>
          </button>
        </section>

        {/* Subtle Bottom Toggles */}
        <footer className="hub-footer">
          <div className="toggle-strip">
            <button
              type="button"
              id="btn-home-audio"
              className={`chip-toggle ${settings.audioEnabled ? 'on' : ''}`}
              onClick={onToggleAudio}
              aria-pressed={settings.audioEnabled}
            >
              {settings.audioEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
              Audio {settings.audioEnabled ? 'On' : 'Off'}
            </button>
            <button
              type="button"
              id="btn-home-haptics"
              className={`chip-toggle ${settings.hapticsEnabled ? 'on' : ''}`}
              onClick={onToggleHaptics}
              aria-pressed={settings.hapticsEnabled}
            >
              <Vibrate size={14} />
              Haptics {settings.hapticsEnabled ? 'On' : 'Off'}
            </button>
          </div>
          <span>v2.0 · Local only</span>
        </footer>
      </main>
    </>
  );
}
