import {
  Archive,
  BarChart3,
  Bomb,
  CheckCircle2,
  Circle,
  Clock,
  Dices,
  Droplets,
  Egg,
  Hexagon,
  Flame,
  Grid2X2,
  Grid3X3,
  Layers,
  LayoutGrid,
  Paintbrush,
  Play,
  Search,
  Spade,
  SquareDot,
  Type,
  Vibrate,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useState } from 'react';
import { getDailyCrossword } from '../lib/crossword';
import { formatDateDisplay, formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import { getDailyNonogram } from '../lib/nonogram';
import {
  getActiveStreak,
  load2048Progress,
  load2048Stats,
  loadBlockProgress,
  loadBlockStats,
  loadBubbleProgress,
  loadBubbleStats,
  loadColorSortProgress,
  loadColorSortStats,
  loadCombinedStreak,
  loadCopterStats,
  loadCrosswordProgress,
  loadCrosswordStats,
  loadDotsBoxesProgress,
  loadDotsBoxesStats,
  loadEggCatchStats,
  loadLudoProgress,
  loadLudoStats,
  loadMemoryMatchProgress,
  loadMemoryMatchStats,
  loadMinesweeperProgress,
  loadMinesweeperStats,
  loadNonogramProgress,
  loadNonogramStats,
  loadSolitaireProgress,
  loadSolitaireStats,
  loadSudokuProgress,
  loadSudokuStats,
  loadWordSearchProgress,
  loadWordSearchStats,
  loadWordNestProgress,
  loadWordNestStats,
  loadWordieProgress,
  loadWordieStats,
} from '../lib/storage';
import { DIFFICULTY_LABEL } from '../lib/sudoku';
import { getDailyWordSearchTheme } from '../lib/wordSearch';
import type { AppSettings, Screen, SudokuDifficulty } from '../types/game';
import { StatsSheet } from './StatsSheet';
import { TopBar } from './TopBar';

interface HomeHubProps {
  todayKey: string;
  settings: AppSettings;
  onNavigate: (screen: Screen) => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export function HomeHub({
  todayKey,
  settings,
  onNavigate,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
  onUpdateSettings,
}: HomeHubProps) {
  const [sudokuDiff, setSudokuDiff] = useState<SudokuDifficulty>('easy');
  const [showStats, setShowStats] = useState(false);
  const [, setDataRev] = useState(0);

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

  const dailyWs = getDailyWordSearchTheme(todayKey);
  const wsProg = loadWordSearchProgress(`daily-${todayKey}`);
  const wsStats = loadWordSearchStats();
  const wsStreak = getActiveStreak(wsStats, todayKey);
  const wsDoneToday = wsStats.completedDates.includes(todayKey) || Boolean(wsProg?.completed && wsProg.dateKey === todayKey);
  const wsInProgress = Boolean(wsProg && !wsProg.completed && wsProg.foundWords.length > 0);

  const dailyNg = getDailyNonogram(todayKey, 5);
  const ngProg = loadNonogramProgress(`daily-${todayKey}-5`);
  const ngStats = loadNonogramStats();
  const ngStreak = getActiveStreak(ngStats, todayKey);
  const ngDoneToday = ngStats.completedDates.includes(todayKey) || Boolean(ngProg?.completed);
  const ngInProgress = Boolean(ngProg && !ngProg.completed && ngProg.board.flat().some((v) => v !== 0));

  const blockStats = loadBlockStats();
  const blockProg = loadBlockProgress();
  const blockInProgress = Boolean(blockProg && !blockProg.gameOver && blockProg.score > 0);

  const bubbleStats = loadBubbleStats();
  const bubbleProg = loadBubbleProgress();
  const bubbleInProgress = Boolean(bubbleProg && !bubbleProg.gameOver && bubbleProg.score > 0);

  const g2048Stats = load2048Stats();
  const g2048Prog = load2048Progress(4);
  const g2048InProgress = Boolean(g2048Prog && !g2048Prog.gameOver && g2048Prog.score > 0);

  const msStats = loadMinesweeperStats();
  const msProg = loadMinesweeperProgress();
  const msInProgress = Boolean(msProg && msProg.initialized && !msProg.won && !msProg.lost);

  const mmStats = loadMemoryMatchStats();
  const mmProg = loadMemoryMatchProgress();
  const mmInProgress = Boolean(mmProg && !mmProg.completed && mmProg.moves > 0);

  const solStats = loadSolitaireStats();
  const solProg = loadSolitaireProgress();
  const solInProgress = Boolean(solProg && !solProg.won && solProg.moves > 0);

  const cpStats = loadCopterStats();

  const wdProg = loadWordieProgress(`daily-${todayKey}`);
  const wdStats = loadWordieStats();
  const wdStreak = getActiveStreak(wdStats, todayKey);
  const wdDoneToday = wdStats.completedDates.includes(todayKey) || Boolean(wdProg?.completed && wdProg.won);
  const wdInProgress = Boolean(wdProg && !wdProg.completed && wdProg.guesses.length > 0);

  const dbStats = loadDotsBoxesStats();
  const dbProg = loadDotsBoxesProgress();
  const dbInProgress = Boolean(dbProg && !dbProg.gameOver && (dbProg.scores[0] + dbProg.scores[1] > 0 || dbProg.hEdges.flat().some(Boolean) || dbProg.vEdges.flat().some(Boolean)));

  const ecStats = loadEggCatchStats();

  const wnProg = loadWordNestProgress(`daily-${todayKey}`);
  const wnStats = loadWordNestStats();
  const wnStreak = getActiveStreak(wnStats, todayKey);
  const wnDoneToday = wnStats.completedDates.includes(todayKey) || Boolean(wnProg?.completed);
  const wnInProgress = Boolean(wnProg && !wnProg.completed && wnProg.foundWords.length > 0);

  const csStats = loadColorSortStats();
  const csProg = loadColorSortProgress();
  const csInProgress = Boolean(csProg && !csProg.won && csProg.moves > 0);

  const ludoStats = loadLudoStats();
  const ludoProg = loadLudoProgress();
  const ludoInProgress = Boolean(ludoProg && ludoProg.phase !== 'over' && ludoProg.tokens.flat().some((s) => s >= 0));

  const combined = loadCombinedStreak(todayKey);
  const dailyTotal = 6;
  const dailyDoneCount =
    (cwDoneToday ? 1 : 0) +
    (suDoneToday ? 1 : 0) +
    (wsDoneToday ? 1 : 0) +
    (ngDoneToday ? 1 : 0) +
    (wdDoneToday ? 1 : 0) +
    (wnDoneToday ? 1 : 0);
  const bestSudokuTime =
    suStats.bestTimes[sudokuDiff] !== undefined ? formatDuration(suStats.bestTimes[sudokuDiff]!) : '—';

  return (
    <>
      <TopBar
        variant="home"
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
        rightSlot={
          <button
            type="button"
            className="icon-btn bordered"
            id="btn-open-stats"
            onClick={() => {
              feedback('tap', 'light');
              setShowStats(true);
            }}
            aria-label="Open stats and settings"
            title="Stats & Settings"
          >
            <BarChart3 size={18} />
          </button>
        }
      />

      <main className="home-scroll">
        {/* Daily Challenge Progress Card */}
        <section className="daily-summary" aria-label="Daily Challenge Progress">
          <div className="daily-summary-top">
            <div>
              <div className="date-label">{formatDateDisplay(todayKey)}</div>
              <h2 className="daily-heading">
                {dailyDoneCount === dailyTotal
                  ? 'Daily pause complete'
                  : dailyDoneCount === 0
                    ? 'Today’s calm challenge'
                    : `${dailyTotal - dailyDoneCount} daily ${dailyTotal - dailyDoneCount === 1 ? 'puzzle' : 'puzzles'} left`}
              </h2>
            </div>
            <div className="streak-chip tabular" aria-label={`Total streak ${combined.current} days`}>
              <Flame size={15} />
              <span>{combined.current}d</span>
            </div>
          </div>

          <div className="progress-row">
            <div
              className="progress-track"
              role="progressbar"
              aria-valuenow={dailyDoneCount}
              aria-valuemin={0}
              aria-valuemax={dailyTotal}
            >
              <div className="progress-fill" style={{ width: `${(dailyDoneCount / dailyTotal) * 100}%` }} />
            </div>
            <span className="progress-meta tabular">
              {dailyDoneCount} / {dailyTotal} done
            </span>
          </div>

          <div className="daily-stats-strip">
            <div className="stat-cell">
              <span className="stat-value tabular">{combined.best}d</span>
              <span className="stat-label">Best streak</span>
            </div>
            <div className="stat-cell">
              <span className="stat-value tabular">
                {cwStats.totalSolved + suStats.totalSolved + wsStats.totalSolved + ngStats.totalSolved + wdStats.totalWins + wnStats.totalCompleted}
              </span>
              <span className="stat-label">Solved total</span>
            </div>
            <div className="stat-cell">
              <span className="stat-value tabular">
                {Math.max(cwStreak, suStreak, wsStreak, ngStreak, wdStreak, wnStreak)}d
              </span>
              <span className="stat-label">Top game streak</span>
            </div>
          </div>
        </section>

        {/* Daily Games (5) */}
        <div className="section-header">
          <h3 className="section-title">Daily Games</h3>
          <span className="date-label" style={{ margin: 0 }}>
            17 offline games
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
                  Today: <strong>{dailyCw.title}</strong> · {cwStreak}d streak · 90 puzzles
                </div>
              </div>
            </div>
            <div className="game-card-actions">
              <button
                type="button"
                className="btn btn-sage"
                id="btn-play-crossword"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'crossword', puzzleId: dailyCw.id, isDaily: true });
                }}
              >
                <Play size={16} fill="currentColor" />
                {cwDoneToday ? 'Review Daily' : cwInProgress ? 'Resume Daily' : 'Play Daily'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                id="btn-open-archive"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'crossword-archive' });
                }}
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
              <button
                type="button"
                className="btn btn-slate"
                id="btn-play-sudoku"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'sudoku', difficulty: sudokuDiff, dateKey: todayKey });
                }}
              >
                <Play size={16} fill="currentColor" />
                {suSelectedProgress?.completed
                  ? `View ${DIFFICULTY_LABEL[sudokuDiff]}`
                  : suInProgress
                    ? `Resume ${DIFFICULTY_LABEL[sudokuDiff]}`
                    : `Play ${DIFFICULTY_LABEL[sudokuDiff]}`}
              </button>
            </div>
          </article>

          {/* Daily Word Search */}
          <article className="game-card">
            <div className="game-card-main">
              <div className="game-tile wordsearch" aria-hidden="true">
                <Search size={26} strokeWidth={2.2} />
              </div>
              <div className="game-info">
                <div className="game-title-row">
                  <span className="game-title">Word Search</span>
                  {wsDoneToday ? (
                    <span className="status-badge done">
                      <CheckCircle2 size={11} /> Done
                    </span>
                  ) : wsInProgress ? (
                    <span className="status-badge progress tabular">
                      {wsProg!.foundWords.length}/6
                    </span>
                  ) : null}
                </div>
                <div className="game-desc">
                  Today: <strong>{dailyWs.title}</strong> · {wsStreak}d streak · 30 themes
                </div>
              </div>
            </div>
            <div className="game-card-actions">
              <button
                type="button"
                className="btn btn-teal"
                id="btn-play-word-search"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'word-search', themeId: dailyWs.id, isDaily: true });
                }}
              >
                <Play size={16} fill="currentColor" />
                {wsDoneToday ? 'Review Daily' : wsInProgress ? 'Resume Daily' : 'Play Daily'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                id="btn-open-ws-archive"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'word-search-archive' });
                }}
              >
                <Archive size={16} />
                Themes
              </button>
            </div>
          </article>

          {/* Daily Nonogram (Wave 4) */}
          <article className="game-card">
            <div className="game-card-main">
              <div className="game-tile nonogram" aria-hidden="true">
                <Paintbrush size={24} strokeWidth={2.1} />
              </div>
              <div className="game-info">
                <div className="game-title-row">
                  <span className="game-title">Nonogram</span>
                  {ngDoneToday ? (
                    <span className="status-badge done">
                      <CheckCircle2 size={11} /> Done
                    </span>
                  ) : ngInProgress ? (
                    <span className="status-badge progress">
                      <Clock size={11} /> {formatDuration(ngProg!.elapsedSeconds)}
                    </span>
                  ) : null}
                </div>
                <div className="game-desc">
                  5×5 &amp; 10×10 logic art · {ngStreak}d streak · {ngDoneToday ? dailyNg.title : 'Mystery art'}
                </div>
              </div>
            </div>
            <div className="game-card-actions">
              <button
                type="button"
                className="btn btn-amber"
                id="btn-play-nonogram"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'nonogram', size: 5, dateKey: todayKey });
                }}
              >
                <Play size={16} fill="currentColor" />
                {ngDoneToday ? 'View 5×5' : ngInProgress ? 'Resume 5×5' : 'Play 5×5'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                id="btn-play-nonogram-10"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'nonogram', size: 10, dateKey: todayKey });
                }}
              >
                10×10
              </button>
            </div>
          </article>

          {/* Daily Wordie */}
          <article className="game-card">
            <div className="game-card-main">
              <div className="game-tile wordie" aria-hidden="true">
                <Type size={24} strokeWidth={2.2} />
              </div>
              <div className="game-info">
                <div className="game-title-row">
                  <span className="game-title">Wordie</span>
                  {wdDoneToday ? (
                    <span className="status-badge done">
                      <CheckCircle2 size={11} /> Done
                    </span>
                  ) : wdInProgress ? (
                    <span className="status-badge progress tabular">
                      {wdProg!.guesses.length}/6
                    </span>
                  ) : null}
                </div>
                <div className="game-desc">
                  5-letter daily word · {wdStreak}d streak · {wdStats.totalWins} wins
                </div>
              </div>
            </div>
            <div className="game-card-actions">
              <button
                type="button"
                className="btn btn-sage"
                id="btn-play-wordie"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'wordie', dateKey: todayKey, mode: 'daily' });
                }}
              >
                <Play size={16} fill="currentColor" />
                {wdDoneToday ? 'View Daily' : wdInProgress ? 'Resume Daily' : 'Play Daily'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                id="btn-play-wordie-practice"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'wordie', dateKey: todayKey, mode: 'practice' });
                }}
              >
                Practice
              </button>
            </div>
          </article>

          {/* Daily Word Nest (Hex Hive) */}
          <article className="game-card">
            <div className="game-card-main">
              <div className="game-tile wordnest" aria-hidden="true">
                <Hexagon size={24} strokeWidth={2.1} />
              </div>
              <div className="game-info">
                <div className="game-title-row">
                  <span className="game-title">Word Nest</span>
                  {wnDoneToday ? (
                    <span className="status-badge done">
                      <CheckCircle2 size={11} /> Done
                    </span>
                  ) : wnInProgress ? (
                    <span className="status-badge progress tabular">
                      {wnProg!.score} pts
                    </span>
                  ) : null}
                </div>
                <div className="game-desc">
                  7-letter hex hive · {wnStreak}d streak · Best {wnStats.bestScore}
                </div>
              </div>
            </div>
            <div className="game-card-actions">
              <button
                type="button"
                className="btn btn-amber"
                id="btn-play-word-nest"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'word-nest', dateKey: todayKey, mode: 'daily' });
                }}
              >
                <Play size={16} fill="currentColor" />
                {wnDoneToday ? 'View Daily' : wnInProgress ? 'Resume Daily' : 'Play Daily'}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                id="btn-play-word-nest-practice"
                onClick={() => {
                  feedback('tap', 'light');
                  onNavigate({ view: 'word-nest', dateKey: todayKey, mode: 'practice' });
                }}
              >
                Practice
              </button>
            </div>
          </article>
        </section>

        {/* Relaxed Endless Games (4) */}
        <div className="section-header" style={{ marginTop: 4 }}>
          <h3 className="section-title">Relaxed Play</h3>
          <span className="date-label" style={{ margin: 0 }}>
            Endless calm
          </span>
        </div>

        <section className="coming-soon-grid" aria-label="Relaxed endless games">
          <button
            type="button"
            id="btn-play-block-puzzle"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'block-puzzle' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile block" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <LayoutGrid size={21} />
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
                8×8 + undo · Best <strong className="tabular">{blockStats.bestScore}</strong>
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-bubble-shooter"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'bubble-shooter' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile bubble" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Circle size={21} strokeWidth={2.2} />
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
                Pastel pops · Best <strong className="tabular">{bubbleStats.bestScore}</strong>
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-2048"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: '2048' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile g2048" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Grid2X2 size={21} strokeWidth={2.2} />
              </div>
              {g2048InProgress ? (
                <span className="status-badge progress tabular">{g2048Prog!.score}</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">2048 Merge</div>
              <div className="wave2-desc">
                4×4 / 5×5 · Best <strong className="tabular">{g2048Stats.bestScore}</strong>
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-minesweeper"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'minesweeper', difficulty: 'easy' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile mines" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Bomb size={21} strokeWidth={2.1} />
              </div>
              {msInProgress ? (
                <span className="status-badge progress">Resume</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Minesweeper</div>
              <div className="wave2-desc">
                No-guess · <strong className="tabular">{msStats.totalWins}</strong> wins
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-memory-match"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'memory-match', size: 16 });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile memory" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Layers size={21} strokeWidth={2.1} />
              </div>
              {mmInProgress ? (
                <span className="status-badge progress tabular">{mmProg!.pairsFound}/{mmProg!.size / 2}</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Memory Match</div>
              <div className="wave2-desc">
                4×4 / 4×5 · <strong className="tabular">{mmStats.totalWins}</strong> wins
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-solitaire"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'solitaire' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile solitaire" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Spade size={21} strokeWidth={2.1} />
              </div>
              {solInProgress ? (
                <span className="status-badge progress tabular">{solProg!.score}</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Solitaire</div>
              <div className="wave2-desc">
                Draw-1 · Best <strong className="tabular">{solStats.bestScore}</strong>
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-copter"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'copter' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile copter" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Wind size={21} strokeWidth={2.1} />
              </div>
              <span className="status-badge done">Play</span>
            </div>
            <div>
              <div className="soon-title">Copter</div>
              <div className="wave2-desc">
                Cave flier · Best <strong className="tabular">{cpStats.bestScore}m</strong>
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-dots-boxes"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'dots-boxes' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile dotsboxes" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <SquareDot size={21} strokeWidth={2.1} />
              </div>
              {dbInProgress ? (
                <span className="status-badge progress tabular">{dbProg!.scores[0]}–{dbProg!.scores[1]}</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Dots &amp; Boxes</div>
              <div className="wave2-desc">
                AI / 2P · <strong className="tabular">{dbStats.totalWins}</strong> wins
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-egg-catch"
            className="wave2-card wave3-span"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'egg-catch' });
            }}
          >
            <div className="wave3-wide-row">
              <div className="game-tile eggcatch" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Egg size={21} strokeWidth={2.1} />
              </div>
              <div style={{ flex: 1, textAlign: 'left' }}>
                <div className="soon-title">Easter Egg</div>
                <div className="wave2-desc">
                  Catch falling eggs · Best <strong className="tabular">{ecStats.bestScore}</strong> · Lv {ecStats.bestLevel}
                </div>
              </div>
              <span className="status-badge done">Play</span>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-color-sort"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'color-sort' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile colorsort" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Droplets size={21} strokeWidth={2.1} />
              </div>
              {csInProgress ? (
                <span className="status-badge progress tabular">Lv {csProg!.level}</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Color Sort</div>
              <div className="wave2-desc">
                Tube sort · Best Lv <strong className="tabular">{csStats.bestLevel}</strong>
              </div>
            </div>
          </button>

          <button
            type="button"
            id="btn-play-ludo"
            className="wave2-card"
            onClick={() => {
              feedback('tap', 'light');
              onNavigate({ view: 'ludo' });
            }}
          >
            <div className="wave2-card-top">
              <div className="game-tile ludo" style={{ width: 44, height: 44, borderRadius: 12 }} aria-hidden="true">
                <Dices size={21} strokeWidth={2.1} />
              </div>
              {ludoInProgress ? (
                <span className="status-badge progress">Resume</span>
              ) : (
                <span className="status-badge done">Play</span>
              )}
            </div>
            <div>
              <div className="soon-title">Ludo</div>
              <div className="wave2-desc">
                AI / 2P / 4P · <strong className="tabular">{ludoStats.totalWinsVsAi}</strong> wins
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
          <span className="hub-footer-meta">
            v5.0 · Local only ·{' '}
            <a href="./privacy.html" className="hub-footer-link">Privacy</a>
          </span>
        </footer>
      </main>

      {showStats && (
        <StatsSheet
          todayKey={todayKey}
          settings={settings}
          onUpdateSettings={onUpdateSettings}
          onClose={() => setShowStats(false)}
          onDataChanged={() => setDataRev((r) => r + 1)}
        />
      )}
    </>
  );
}
