import { RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useTimer } from '../hooks/useTimer';
import { formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  autoMoveCard,
  canAutoFinish,
  cloneSolitaireState,
  dealSolitaire,
  drawFromStock,
  isRedSuit,
  isSolitaireWon,
  moveToFoundation,
  moveToTableau,
  rankLabel,
  stepAutoFinish,
  suitGlyph,
  type SolitaireSource,
} from '../lib/solitaire';
import {
  loadSolitaireProgress,
  loadSolitaireStats,
  recordSolitaireResult,
  saveSolitaireProgress,
} from '../lib/storage';
import type {
  AppSettings,
  SolitaireCard,
  SolitaireProgress,
  SolitaireState,
  SolitaireStats,
} from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { HowToPlaySheet } from './HowToPlaySheet';
import { TopBar } from './TopBar';

interface SolitaireGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

function createFreshProgress(): SolitaireProgress {
  return {
    ...dealSolitaire(),
    elapsedSeconds: 0,
    won: false,
    history: [],
  };
}

function isSameSource(a: SolitaireSource | null, b: SolitaireSource): boolean {
  if (!a || a.zone !== b.zone) return false;
  if (a.zone === 'waste') return true;
  if (a.zone === 'foundation' && b.zone === 'foundation') return a.index === b.index;
  if (a.zone === 'tableau' && b.zone === 'tableau') return a.col === b.col && a.cardIndex === b.cardIndex;
  return false;
}

export function SolitaireGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SolitaireGameProps) {
  const [sessionKey, setSessionKey] = useState(0);

  return (
    <SolitaireSession
      key={sessionKey}
      settings={settings}
      onBack={onBack}
      onNewDeal={() => {
        feedback('tap', 'light');
        saveSolitaireProgress(null);
        setSessionKey((k) => k + 1);
      }}
      onToggleTheme={onToggleTheme}
      onToggleAudio={onToggleAudio}
      onToggleHaptics={onToggleHaptics}
    />
  );
}

interface SessionProps extends SolitaireGameProps {
  onNewDeal: () => void;
}

function SolitaireSession({
  settings,
  onBack,
  onNewDeal,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SessionProps) {
  const [progress, setProgress] = useState<SolitaireProgress>(() => {
    const saved = loadSolitaireProgress();
    if (saved && !saved.won && Array.isArray(saved.tableau) && saved.tableau.length === 7) {
      return saved;
    }
    return createFreshProgress();
  });
  const [stats, setStats] = useState<SolitaireStats>(() => loadSolitaireStats());
  const [selected, setSelected] = useState<SolitaireSource | null>(null);
  const [autoFinishing, setAutoFinishing] = useState(false);
  const [showWin, setShowWin] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const [elapsed] = useTimer(progress.elapsedSeconds, !progress.won && !showHelp);

  useEffect(() => {
    saveSolitaireProgress({ ...progress, elapsedSeconds: elapsed });
  }, [progress, elapsed]);

  const commitState = useCallback(
    (nextState: SolitaireState, prevSnapshot: SolitaireState, sound: 'tap' | 'key' | 'check-ok' = 'tap') => {
      const won = isSolitaireWon(nextState);
      setProgress((prev) => ({
        ...nextState,
        elapsedSeconds: elapsed,
        won,
        history: [...prev.history.slice(-24), prevSnapshot],
      }));
      setSelected(null);
      if (won) {
        setAutoFinishing(false);
        feedback('win', 'success');
        const nextStats = recordSolitaireResult(true, nextState.score, elapsed);
        setStats(nextStats);
        window.setTimeout(() => setShowWin(true), 320);
      } else {
        feedback(sound, 'light');
      }
    },
    [elapsed]
  );

  // Auto-finish stepping loop when active
  useEffect(() => {
    if (!autoFinishing || progress.won) return;
    const id = window.setTimeout(() => {
      const snapshot = cloneSolitaireState(progress);
      const next = stepAutoFinish(progress);
      if (next) {
        commitState(next, snapshot, 'check-ok');
      } else {
        setAutoFinishing(false);
      }
    }, 95);
    return () => window.clearTimeout(id);
  }, [autoFinishing, progress, commitState]);

  const handleDraw = () => {
    if (progress.won || autoFinishing) return;
    setSelected(null);
    const snapshot = cloneSolitaireState(progress);
    const next = drawFromStock(progress);
    if (next) commitState(next, snapshot, 'tap');
  };

  const handleUndo = () => {
    if (progress.history.length === 0 || progress.won || autoFinishing) return;
    feedback('undo', 'light');
    setSelected(null);
    setProgress((prev) => {
      const last = prev.history[prev.history.length - 1];
      return {
        ...last,
        elapsedSeconds: elapsed,
        won: false,
        history: prev.history.slice(0, -1),
      };
    });
  };

  const handleCardTap = (source: SolitaireSource) => {
    if (progress.won || autoFinishing) return;

    // If tapping a second target while a card is already selected, try placing it
    if (selected && !isSameSource(selected, source)) {
      const snapshot = cloneSolitaireState(progress);
      if (source.zone === 'tableau') {
        const placed = moveToTableau(progress, selected, source.col);
        if (placed) {
          commitState(placed, snapshot, 'key');
          return;
        }
      } else if (source.zone === 'foundation') {
        const placed = moveToFoundation(progress, selected, source.index);
        if (placed) {
          commitState(placed, snapshot, 'check-ok');
          return;
        }
      }
    }

    // Smart single-tap auto-move!
    const snapshot = cloneSolitaireState(progress);
    const auto = autoMoveCard(progress, source);
    if (auto) {
      const wentToFoundation =
        auto.foundations.reduce((s, p) => s + p.length, 0) >
        progress.foundations.reduce((s, p) => s + p.length, 0);
      commitState(auto, snapshot, wentToFoundation ? 'check-ok' : 'key');
      return;
    }

    // Toggle selection if auto-move didn't find a spot
    if (isSameSource(selected, source)) {
      setSelected(null);
    } else {
      feedback('tap', 'light');
      setSelected(source);
    }
  };

  const handleEmptyTableauTap = (colIdx: number) => {
    if (!selected || progress.won || autoFinishing) return;
    const snapshot = cloneSolitaireState(progress);
    const moved = moveToTableau(progress, selected, colIdx);
    if (moved) {
      commitState(moved, snapshot, 'key');
    } else {
      setSelected(null);
    }
  };

  const handleEmptyFoundationTap = (fIdx: number) => {
    if (!selected || progress.won || autoFinishing) return;
    const snapshot = cloneSolitaireState(progress);
    const moved = moveToFoundation(progress, selected, fIdx);
    if (moved) {
      commitState(moved, snapshot, 'check-ok');
    } else {
      setSelected(null);
    }
  };

  const autoFinishReady = canAutoFinish(progress) && !autoFinishing;
  const wasteTop = progress.waste[progress.waste.length - 1] ?? null;

  const renderCardFace = (card: SolitaireCard, compact = false) => {
    const red = isRedSuit(card.suit);
    return (
      <div className={`sol-card-face ${red ? 'red' : 'black'} ${compact ? 'compact' : ''}`}>
        <div className="sol-card-top">
          <span className="sol-rank">{rankLabel(card.rank)}</span>
          <span className="sol-suit-sm">{suitGlyph(card.suit)}</span>
        </div>
        {!compact && <div className="sol-suit-center">{suitGlyph(card.suit)}</div>}
      </div>
    );
  };

  return (
    <div className="screen game-locked">
      <TopBar
        title="Solitaire"
        subtitle="Draw 1 · Calm"
        onBack={onBack}
        onHelp={() => setShowHelp(true)}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="sol-main">
        <div className="sol-hud">
          <div className="sol-hud-stat">
            <span className="sol-hud-label">Score</span>
            <span className="sol-hud-val" id="sol-score">
              {progress.score}
            </span>
          </div>
          <div className="sol-hud-stat">
            <span className="sol-hud-label">Moves</span>
            <span className="sol-hud-val" id="sol-moves">
              {progress.moves}
            </span>
          </div>
          <div className="sol-hud-stat">
            <span className="sol-hud-label">Time</span>
            <span className="sol-hud-val">{formatDuration(elapsed)}</span>
          </div>
          <div className="sol-hud-actions">
            <button
              type="button"
              className="icon-btn bordered sm"
              id="btn-sol-undo"
              onClick={handleUndo}
              disabled={progress.history.length === 0 || autoFinishing}
              aria-label="Undo move"
              title="Undo"
            >
              <Undo2 size={16} />
            </button>
            <button
              type="button"
              className="icon-btn bordered sm"
              id="btn-sol-new"
              onClick={onNewDeal}
              aria-label="New deal"
              title="New deal"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>

        {/* Top row: Stock + Waste + 4 Foundations */}
        <div className="sol-top-row">
          <div className="sol-stock-group">
            <button
              type="button"
              id="btn-sol-stock"
              className={`sol-slot sol-stock ${progress.stock.length === 0 ? 'empty' : ''}`}
              onClick={handleDraw}
              aria-label={progress.stock.length > 0 ? `Draw card (${progress.stock.length} left)` : 'Recycle waste'}
            >
              {progress.stock.length > 0 ? (
                <div className="sol-card-back">
                  <span className="sol-back-count">{progress.stock.length}</span>
                </div>
              ) : (
                <RotateCcw size={16} className="sol-slot-icon" aria-hidden="true" />
              )}
            </button>

            <div className="sol-slot">
              {wasteTop ? (
                <button
                  type="button"
                  id="btn-sol-waste"
                  className={`sol-card-btn ${isSameSource(selected, { zone: 'waste' }) ? 'selected' : ''}`}
                  onClick={() => handleCardTap({ zone: 'waste' })}
                  aria-label={`Waste ${rankLabel(wasteTop.rank)} of ${wasteTop.suit}`}
                >
                  {renderCardFace(wasteTop)}
                </button>
              ) : (
                <div className="sol-slot-empty" aria-hidden="true" />
              )}
            </div>
          </div>

          <div className="sol-foundations">
            {progress.foundations.map((pile, fIdx) => {
              const top = pile[pile.length - 1] ?? null;
              const isSel = isSameSource(selected, { zone: 'foundation', index: fIdx });
              return (
                <div key={fIdx} className="sol-slot">
                  {top ? (
                    <button
                      type="button"
                      className={`sol-card-btn ${isSel ? 'selected' : ''}`}
                      onClick={() => handleCardTap({ zone: 'foundation', index: fIdx })}
                      aria-label={`Foundation ${fIdx + 1}: ${rankLabel(top.rank)} of ${top.suit}`}
                    >
                      {renderCardFace(top)}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="sol-slot-empty foundation"
                      onClick={() => handleEmptyFoundationTap(fIdx)}
                      aria-label={`Empty foundation ${fIdx + 1}`}
                    >
                      <span>A</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tableau: 7 columns */}
        <div className="sol-tableau" role="region" aria-label="Solitaire tableau">
          {progress.tableau.map((col, colIdx) => (
            <div key={colIdx} className="sol-col">
              {col.length === 0 ? (
                <button
                  type="button"
                  className="sol-slot-empty tableau"
                  onClick={() => handleEmptyTableauTap(colIdx)}
                  aria-label={`Empty column ${colIdx + 1}`}
                >
                  <span>K</span>
                </button>
              ) : (
                col.map((card, cardIdx) => {
                  const isTop = cardIdx === col.length - 1;
                  let topOffset = 0;
                  for (let i = 0; i < cardIdx; i++) {
                    topOffset += col[i].faceUp ? 24 : 11;
                  }
                  const src: SolitaireSource = { zone: 'tableau', col: colIdx, cardIndex: cardIdx };
                  const isSel = isSameSource(selected, src);
                  return card.faceUp ? (
                    <button
                      key={card.id}
                      type="button"
                      style={{ top: `${topOffset}px`, zIndex: cardIdx + 1 }}
                      className={`sol-t-card ${isSel ? 'selected' : ''} ${isTop ? 'is-top' : ''}`}
                      onClick={() => handleCardTap(src)}
                      aria-label={`${rankLabel(card.rank)} of ${card.suit}`}
                    >
                      {renderCardFace(card, !isTop)}
                    </button>
                  ) : (
                    <div
                      key={card.id}
                      style={{ top: `${topOffset}px`, zIndex: cardIdx + 1 }}
                      className="sol-t-card facedown"
                      aria-hidden="true"
                    >
                      <div className="sol-card-back" />
                    </div>
                  );
                })
              )}
            </div>
          ))}
        </div>

        {autoFinishReady && (
          <div className="sol-autofinish-bar">
            <button
              type="button"
              id="btn-sol-autofinish"
              className="btn-primary sol-autofinish-btn"
              onClick={() => setAutoFinishing(true)}
            >
              <Sparkles size={16} />
              <span>Auto-Finish</span>
            </button>
          </div>
        )}
      </main>

      {showHelp && <HowToPlaySheet gameId="solitaire" onClose={() => setShowHelp(false)} />}

      {showWin && (
        <CompletionSheet
          title="Cleared the deck"
          subtitle={`Score ${progress.score} · ${progress.moves} moves`}
          elapsedSeconds={elapsed}
          streak={stats.totalWins}
          thirdStatLabel="Best Score"
          thirdStatValue={stats.bestScore > 0 ? String(stats.bestScore) : '—'}
          statLabelsOverride={{
            first: 'Score',
            firstValue: String(progress.score),
            second: 'Wins',
          }}
          primaryLabel="New deal"
          onPrimary={() => {
            setShowWin(false);
            onNewDeal();
          }}
          secondaryLabel="Home Hub"
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </div>
  );
}
