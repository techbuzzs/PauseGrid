import { Bomb, Clock, Flag, Pickaxe, RotateCcw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import { formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  MINESWEEPER_CONFIG,
  chordMineCell,
  cloneMinefield,
  countFlags,
  createEmptyMinefield,
  generateNoGuessMinefield,
  isMinesweeperWon,
  revealMineCell,
} from '../lib/minesweeper';
import {
  loadMinesweeperProgress,
  loadMinesweeperStats,
  recordMinesweeperResult,
  saveMinesweeperProgress,
} from '../lib/storage';
import type { AppSettings, MinesweeperCell, MinesweeperDifficulty } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface MinesweeperGameProps {
  initialDifficulty: MinesweeperDifficulty;
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function MinesweeperGame(props: MinesweeperGameProps) {
  const [difficulty, setDifficulty] = useState<MinesweeperDifficulty>(props.initialDifficulty);
  return (
    <MinesweeperSession
      key={difficulty}
      {...props}
      difficulty={difficulty}
      onChangeDifficulty={(d) => {
        feedback('toggle', 'light');
        setDifficulty(d);
      }}
    />
  );
}

interface SessionProps extends MinesweeperGameProps {
  difficulty: MinesweeperDifficulty;
  onChangeDifficulty: (d: MinesweeperDifficulty) => void;
}

function MinesweeperSession({
  difficulty,
  onChangeDifficulty,
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SessionProps) {
  const cfg = MINESWEEPER_CONFIG[difficulty];
  const initial = useMemo(() => {
    const saved = loadMinesweeperProgress();
    if (saved && saved.difficulty === difficulty && saved.grid?.length === cfg.rows) {
      return saved;
    }
    return {
      difficulty,
      rows: cfg.rows,
      cols: cfg.cols,
      mines: cfg.mines,
      grid: createEmptyMinefield(difficulty),
      initialized: false,
      elapsedSeconds: 0,
      won: false,
      lost: false,
    };
  }, [difficulty, cfg.rows, cfg.cols, cfg.mines]);

  const [grid, setGrid] = useState<MinesweeperCell[][]>(initial.grid);
  const [initialized, setInitialized] = useState(initial.initialized);
  const [won, setWon] = useState(initial.won);
  const [lost, setLost] = useState(initial.lost);
  const [mode, setMode] = useState<'dig' | 'flag'>('dig');
  const [stats, setStats] = useState(() => loadMinesweeperStats());
  const [elapsedSeconds, setElapsedSeconds] = useTimer(initial.elapsedSeconds, initialized && !won && !lost);

  useEffect(() => {
    saveMinesweeperProgress({
      difficulty,
      rows: cfg.rows,
      cols: cfg.cols,
      mines: cfg.mines,
      grid,
      initialized,
      elapsedSeconds,
      won,
      lost,
    });
  }, [difficulty, cfg.rows, cfg.cols, cfg.mines, grid, initialized, elapsedSeconds, won, lost]);

  const flagsUsed = countFlags(grid);
  const minesLeft = cfg.mines - flagsUsed;

  const finalizeOutcome = useCallback(
    (nextGrid: MinesweeperCell[][], hitMine: boolean) => {
      if (hitMine) {
        setLost(true);
        setStats(recordMinesweeperResult(difficulty, false, elapsedSeconds));
        feedback('check-bad', 'warning');
      } else if (isMinesweeperWon(nextGrid)) {
        // Auto-flag remaining mines cleanly on victory
        const clean = cloneMinefield(nextGrid);
        for (const row of clean) {
          for (const cell of row) {
            if (cell.mine) cell.flagged = true;
          }
        }
        setGrid(clean);
        setWon(true);
        setStats(recordMinesweeperResult(difficulty, true, elapsedSeconds));
        feedback('win', 'success');
      }
    },
    [difficulty, elapsedSeconds]
  );

  const handleTap = (r: number, c: number) => {
    if (won || lost) return;
    const cell = grid[r][c];

    if (mode === 'flag' && initialized && !cell.revealed) {
      const next = cloneMinefield(grid);
      next[r][c].flagged = !next[r][c].flagged;
      setGrid(next);
      feedback('toggle', 'light');
      return;
    }

    if (!initialized) {
      const fresh = generateNoGuessMinefield(difficulty, r, c);
      const res = revealMineCell(fresh, r, c);
      setInitialized(true);
      setGrid(res.grid);
      feedback('check-ok', 'light');
      finalizeOutcome(res.grid, res.hitMine);
      return;
    }

    if (cell.revealed && cell.adjacent > 0) {
      const res = chordMineCell(grid, r, c);
      if (res.revealedCount > 0 || res.hitMine) {
        setGrid(res.grid);
        if (!res.hitMine) feedback('key', 'light');
        finalizeOutcome(res.grid, res.hitMine);
      }
      return;
    }

    if (cell.flagged || cell.revealed) return;
    const res = revealMineCell(grid, r, c);
    setGrid(res.grid);
    if (!res.hitMine) feedback('tap', 'light');
    finalizeOutcome(res.grid, res.hitMine);
  };

  const handleRestart = () => {
    setGrid(createEmptyMinefield(difficulty));
    setInitialized(false);
    setWon(false);
    setLost(false);
    setMode('dig');
    setElapsedSeconds(0);
    saveMinesweeperProgress(null);
    feedback('toggle', 'light');
  };

  const bestForDiff = stats.bestTimes[difficulty];

  return (
    <>
      <TopBar
        title="Minesweeper"
        subtitle={`No-guess · ${cfg.label}`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="ms-body">
        <div className="su-top-strip">
          <div className="su-diff-switch" role="tablist" aria-label="Minesweeper difficulty">
            {(['easy', 'medium'] as MinesweeperDifficulty[]).map((d) => (
              <button
                key={d}
                type="button"
                role="tab"
                id={`ms-diff-${d}`}
                aria-selected={difficulty === d}
                className={`su-diff-btn ${difficulty === d ? 'active' : ''}`}
                onClick={() => onChangeDifficulty(d)}
              >
                {d === 'easy' ? '8×8' : '8×10'}
              </button>
            ))}
          </div>

          <span className="timer-pill tabular" id="ms-mines-left">
            <Flag size={13} /> {minesLeft}
          </span>

          <span className="timer-pill tabular">
            <Clock size={13} /> {formatDuration(elapsedSeconds)}
          </span>
        </div>

        <div className="ms-stage">
          <div
            className="ms-board"
            id="ms-board"
            style={{
              gridTemplateColumns: `repeat(${cfg.cols}, 1fr)`,
              gridTemplateRows: `repeat(${cfg.rows}, 1fr)`,
            }}
            role="grid"
            aria-label="Minesweeper grid"
          >
            {grid.map((row, r) =>
              row.map((cell, c) => (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  id={`ms-cell-${r}-${c}`}
                  role="gridcell"
                  aria-label={
                    cell.revealed
                      ? cell.mine
                        ? 'Mine'
                        : cell.adjacent === 0
                          ? 'Empty'
                          : `${cell.adjacent} nearby`
                      : cell.flagged
                        ? 'Flagged'
                        : 'Hidden'
                  }
                  className={[
                    'ms-cell',
                    cell.revealed ? 'revealed' : 'hidden',
                    cell.revealed && cell.mine ? 'mine' : '',
                    cell.flagged && !cell.revealed ? 'flagged' : '',
                    cell.revealed && cell.adjacent > 0 ? `ms-n-${cell.adjacent}` : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => handleTap(r, c)}
                >
                  {cell.revealed ? (
                    cell.mine ? (
                      <Bomb size={16} />
                    ) : cell.adjacent > 0 ? (
                      <span className="tabular">{cell.adjacent}</span>
                    ) : null
                  ) : cell.flagged ? (
                    <Flag size={15} fill="currentColor" />
                  ) : null}
                </button>
              ))
            )}
          </div>
        </div>

        <div className="ng-controls">
          <div className="ng-mode-pair" role="group" aria-label="Tap action">
            <button
              type="button"
              id="btn-ms-dig"
              className={`btn ng-mode-btn ${mode === 'dig' ? 'active' : ''}`}
              onClick={() => {
                setMode('dig');
                feedback('toggle', 'light');
              }}
            >
              <Pickaxe size={16} /> Dig
            </button>
            <button
              type="button"
              id="btn-ms-flag"
              className={`btn ng-mode-btn ${mode === 'flag' ? 'active flag' : ''}`}
              onClick={() => {
                setMode('flag');
                feedback('toggle', 'light');
              }}
            >
              <Flag size={15} /> Flag
            </button>
          </div>
          <div className="ng-util-row">
            <span className="ms-best-label tabular">
              <Trophy size={13} /> Best: {bestForDiff !== undefined ? formatDuration(bestForDiff) : '—'}
            </span>
            <button type="button" id="btn-ms-restart" className="mini-action-btn" onClick={handleRestart}>
              <RotateCcw size={14} /> New
            </button>
          </div>
        </div>
      </div>

      {won && (
        <CompletionSheet
          title="Field cleared!"
          subtitle={`No-guess ${cfg.label}`}
          elapsedSeconds={elapsedSeconds}
          streak={stats.totalWins}
          thirdStatLabel="Best"
          thirdStatValue={bestForDiff !== undefined ? formatDuration(bestForDiff) : formatDuration(elapsedSeconds)}
          primaryLabel="Play Again"
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Time', firstValue: formatDuration(elapsedSeconds), second: 'Wins' }}
          onPrimary={handleRestart}
          onSecondary={onBack}
          accent="slate"
        />
      )}

      {lost && (
        <CompletionSheet
          title="Boom — try again"
          subtitle="Every opening is logically solvable"
          elapsedSeconds={elapsedSeconds}
          streak={stats.totalWins}
          thirdStatLabel="Flags"
          thirdStatValue={String(flagsUsed)}
          primaryLabel="Retry"
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Time', firstValue: formatDuration(elapsedSeconds), second: 'Wins' }}
          onPrimary={handleRestart}
          onSecondary={onBack}
          accent="slate"
        />
      )}
    </>
  );
}
