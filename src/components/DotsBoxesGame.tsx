import { RotateCcw } from 'lucide-react';
import { Fragment, useEffect, useState } from 'react';
import {
  applyDotsBoxesMove,
  chooseAiEdge,
  createDotsBoxesState,
  type DotsBoxesEdge,
} from '../lib/dotsBoxes';
import { feedback } from '../lib/feedback';
import {
  loadDotsBoxesProgress,
  loadDotsBoxesStats,
  recordDotsBoxesResult,
  saveDotsBoxesProgress,
} from '../lib/storage';
import type {
  AppSettings,
  DotsBoxesMode,
  DotsBoxesProgress,
  DotsBoxesSize,
  DotsBoxesStats,
} from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface DotsBoxesGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function DotsBoxesGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: DotsBoxesGameProps) {
  const [progress, setProgress] = useState<DotsBoxesProgress>(() => {
    const saved = loadDotsBoxesProgress();
    if (saved && !saved.gameOver && (saved.size === 4 || saved.size === 5)) return saved;
    return createDotsBoxesState(4, 'ai');
  });
  const [stats, setStats] = useState<DotsBoxesStats>(() => loadDotsBoxesStats());
  const [showWin, setShowWin] = useState(false);

  useEffect(() => {
    saveDotsBoxesProgress(progress);
  }, [progress]);

  // AI turn loop
  useEffect(() => {
    if (progress.mode !== 'ai' || progress.currentPlayer !== 2 || progress.gameOver) return;
    const id = window.setTimeout(() => {
      const edge = chooseAiEdge(progress);
      if (!edge) return;
      const res = applyDotsBoxesMove(progress, edge);
      if (!res) return;
      setProgress(res.next);
      if (res.next.gameOver) {
        const youWon = res.next.scores[0] > res.next.scores[1];
        feedback(youWon ? 'win' : 'check-bad', youWon ? 'success' : 'warning');
        setStats(recordDotsBoxesResult(youWon, false));
        window.setTimeout(() => setShowWin(true), 320);
      } else if (res.boxesCompleted > 0) {
        feedback('tap', 'light');
      } else {
        feedback('key', 'light');
      }
    }, 340);
    return () => window.clearTimeout(id);
  }, [progress]);

  const startFresh = (size: DotsBoxesSize, mode: DotsBoxesMode) => {
    feedback('toggle', 'light');
    setShowWin(false);
    setProgress(createDotsBoxesState(size, mode));
  };

  const handleEdgeTap = (edge: DotsBoxesEdge) => {
    if (progress.gameOver) return;
    if (progress.mode === 'ai' && progress.currentPlayer === 2) return;

    const res = applyDotsBoxesMove(progress, edge);
    if (!res) return;

    setProgress(res.next);
    if (res.next.gameOver) {
      const p1Won = res.next.scores[0] > res.next.scores[1];
      const isPvp = res.next.mode === 'pvp';
      feedback(p1Won || isPvp ? 'win' : 'check-bad', p1Won ? 'success' : 'light');
      setStats(recordDotsBoxesResult(!isPvp && p1Won, isPvp));
      window.setTimeout(() => setShowWin(true), 320);
    } else if (res.boxesCompleted > 0) {
      feedback('check-ok', 'medium');
    } else {
      feedback('tap', 'light');
    }
  };

  const { size, mode, hEdges, vEdges, boxes, currentPlayer, scores } = progress;
  const p2Label = mode === 'ai' ? 'AI' : 'P2';
  const p1Label = mode === 'ai' ? 'You' : 'P1';
  const winnerTitle =
    scores[0] === scores[1]
      ? 'Friendly draw!'
      : scores[0] > scores[1]
        ? `${p1Label} won!`
        : `${p2Label} won!`;

  return (
    <div className="screen game-locked">
      <TopBar
        title="Dots & Boxes"
        subtitle={`${size}×${size} · ${mode === 'ai' ? 'vs AI' : '2 Players'}`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="db-main">
        <div className="db-toolbar">
          <div className="segmented" role="tablist" aria-label="Board size">
            {([4, 5] as DotsBoxesSize[]).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                id={`btn-db-size-${s}`}
                aria-selected={size === s}
                className={`seg-btn ${size === s ? 'active' : ''}`}
                onClick={() => size !== s && startFresh(s, mode)}
              >
                {s}×{s}
              </button>
            ))}
          </div>

          <div className="segmented" role="tablist" aria-label="Opponent mode">
            <button
              type="button"
              role="tab"
              id="btn-db-ai"
              aria-selected={mode === 'ai'}
              className={`seg-btn ${mode === 'ai' ? 'active' : ''}`}
              onClick={() => mode !== 'ai' && startFresh(size, 'ai')}
            >
              vs AI
            </button>
            <button
              type="button"
              role="tab"
              id="btn-db-pvp"
              aria-selected={mode === 'pvp'}
              className={`seg-btn ${mode === 'pvp' ? 'active' : ''}`}
              onClick={() => mode !== 'pvp' && startFresh(size, 'pvp')}
            >
              2P
            </button>
          </div>

          <button
            type="button"
            className="icon-btn bordered sm"
            id="btn-db-new"
            onClick={() => startFresh(size, mode)}
            aria-label="New match"
            title="New match"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <div className="db-score-strip">
          <div className={`db-player-pill p1 ${currentPlayer === 1 && !progress.gameOver ? 'active' : ''}`}>
            <span className="db-player-name">{p1Label}</span>
            <span className="db-player-score tabular" id="db-score-1">
              {scores[0]}
            </span>
          </div>
          <div className="db-turn-label">
            {progress.gameOver
              ? 'Match over'
              : currentPlayer === 1
                ? p1Label === 'You'
                  ? 'Your turn'
                  : 'P1’s turn'
                : mode === 'ai'
                  ? 'AI thinking…'
                  : 'P2’s turn'}
          </div>
          <div className={`db-player-pill p2 ${currentPlayer === 2 && !progress.gameOver ? 'active' : ''}`}>
            <span className="db-player-name">{p2Label}</span>
            <span className="db-player-score tabular" id="db-score-2">
              {scores[1]}
            </span>
          </div>
        </div>

        <div className="db-board-wrap">
          <div
            className="db-grid"
            style={{
              gridTemplateColumns: `repeat(${size}, 14px 1fr) 14px`,
              gridTemplateRows: `repeat(${size}, 14px 1fr) 14px`,
            }}
            role="grid"
            aria-label="Dots and Boxes board"
          >
            {Array.from({ length: size * 2 + 1 }, (_, gr) =>
              Array.from({ length: size * 2 + 1 }, (_, gc) => {
                const isEvenR = gr % 2 === 0;
                const isEvenC = gc % 2 === 0;
                const r = Math.floor(gr / 2);
                const c = Math.floor(gc / 2);

                if (isEvenR && isEvenC) {
                  return <span key={`${gr}-${gc}`} className="db-dot" aria-hidden="true" />;
                }

                if (isEvenR && !isEvenC) {
                  const owner = hEdges[r][c];
                  return (
                    <button
                      key={`${gr}-${gc}`}
                      type="button"
                      id={`db-h-${r}-${c}`}
                      className={`db-edge h ${owner === 1 ? 'p1' : owner === 2 ? 'p2' : ''}`}
                      onClick={() => handleEdgeTap({ dir: 'h', r, c })}
                      disabled={owner !== 0 || progress.gameOver}
                      aria-label={`Horizontal edge row ${r + 1} col ${c + 1}`}
                    />
                  );
                }

                if (!isEvenR && isEvenC) {
                  const owner = vEdges[r][c];
                  return (
                    <button
                      key={`${gr}-${gc}`}
                      type="button"
                      id={`db-v-${r}-${c}`}
                      className={`db-edge v ${owner === 1 ? 'p1' : owner === 2 ? 'p2' : ''}`}
                      onClick={() => handleEdgeTap({ dir: 'v', r, c })}
                      disabled={owner !== 0 || progress.gameOver}
                      aria-label={`Vertical edge row ${r + 1} col ${c + 1}`}
                    />
                  );
                }

                const boxOwner = boxes[r][c];
                return (
                  <Fragment key={`${gr}-${gc}`}>
                    <div
                      className={`db-box ${boxOwner === 1 ? 'p1' : boxOwner === 2 ? 'p2' : ''}`}
                      aria-hidden="true"
                    >
                      {boxOwner === 1 ? p1Label[0] : boxOwner === 2 ? p2Label[0] : ''}
                    </div>
                  </Fragment>
                );
              })
            )}
          </div>
        </div>
      </main>

      {showWin && (
        <CompletionSheet
          title={winnerTitle}
          subtitle={`${p1Label} ${scores[0]} – ${scores[1]} ${p2Label}`}
          elapsedSeconds={0}
          streak={stats.totalWins}
          thirdStatLabel="Matches"
          thirdStatValue={String(stats.totalGames)}
          statLabelsOverride={{
            first: 'Final',
            firstValue: `${scores[0]}–${scores[1]}`,
            second: 'AI Wins',
          }}
          primaryLabel="Play Again"
          onPrimary={() => startFresh(size, mode)}
          secondaryLabel="Home Hub"
          onSecondary={onBack}
          accent="slate"
        />
      )}
    </div>
  );
}
