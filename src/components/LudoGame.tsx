import { Dices, RotateCcw } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { feedback } from '../lib/feedback';
import {
  LUDO_HOME_LANES,
  LUDO_SAFE_INDICES,
  LUDO_TEAMS,
  LUDO_TRACK,
  applyLudoMove,
  applyLudoRoll,
  chooseLudoAiMove,
  createInitialLudoState,
  getLegalTokenMoves,
  getLudoHopPath,
  getTokenBoardCoord,
  isAiTurn,
} from '../lib/ludo';
import {
  loadLudoProgress,
  loadLudoStats,
  recordLudoResult,
  saveLudoProgress,
} from '../lib/storage';
import type { AppSettings, LudoColorId, LudoMode, LudoProgress } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { HowToPlaySheet } from './HowToPlaySheet';
import { TopBar } from './TopBar';

interface LudoGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

const DIE_PIPS: Record<number, Array<[number, number]>> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[28, 28], [50, 50], [72, 72]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[28, 28], [72, 28], [50, 50], [28, 72], [72, 72]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

function loadInitialLudo(): LudoProgress {
  const saved = loadLudoProgress();
  if (saved && Array.isArray(saved.tokens) && saved.tokens.length === 4) return saved;
  return createInitialLudoState('ai');
}

export function LudoGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: LudoGameProps) {
  const [state, setState] = useState<LudoProgress>(() => loadInitialLudo());
  const [statusMsg, setStatusMsg] = useState<string>('Roll to start');
  const [showHelp, setShowHelp] = useState(false);
  const [stats, setStats] = useState(() => loadLudoStats());
  const [hopping, setHopping] = useState<{ color: LudoColorId; tokenIdx: number; step: number } | null>(null);

  const isDark = settings.theme === 'dark';
  const currentColor: LudoColorId = state.activePlayers[state.currentTurnIdx];
  const aiActive = isAiTurn(state);
  const legalMoves = useMemo(
    () =>
      state.phase === 'move' && state.dice !== null
        ? getLegalTokenMoves(state, currentColor, state.dice)
        : [],
    [state, currentColor]
  );

  useEffect(() => {
    saveLudoProgress(state);
  }, [state]);

  const handleRoll = useCallback(() => {
    if (state.phase !== 'roll') return;
    const value = 1 + Math.floor(Math.random() * 6);
    const next = applyLudoRoll(state, value);
    setState(next);
    feedback('tap', 'light');
    if (next.phase === 'roll') {
      setStatusMsg(`Rolled ${value} — no move, next turn`);
    } else {
      setStatusMsg(`Rolled ${value} — pick a glowing token`);
    }
  }, [state]);

  const finalizeMove = useCallback(
    (baseState: LudoProgress, tokenIdx: number) => {
      const { nextState, captured, reachedHome } = applyLudoMove(baseState, tokenIdx);
      setHopping(null);
      setState(nextState);
      if (nextState.phase === 'over' && nextState.winner !== null) {
        feedback('win', 'success');
        const wonVsAi = nextState.mode === 'ai' && nextState.winner === 0;
        const isPvp = nextState.mode !== 'ai';
        setStats(recordLudoResult(wonVsAi, isPvp));
        setStatusMsg(`${LUDO_TEAMS[nextState.winner].name} wins!`);
      } else if (captured) {
        feedback('check-ok', 'medium');
        setStatusMsg('Capture! Roll again');
      } else if (reachedHome) {
        feedback('check-ok', 'medium');
        setStatusMsg('Home! Roll again');
      } else if (baseState.dice === 6) {
        feedback('key', 'light');
        setStatusMsg('Rolled 6 — roll again');
      } else {
        feedback('key', 'light');
        const nextC = nextState.activePlayers[nextState.currentTurnIdx];
        setStatusMsg(`${LUDO_TEAMS[nextC].name}’s turn`);
      }
    },
    []
  );

  const handleMoveToken = useCallback(
    (color: LudoColorId, tokenIdx: number) => {
      if (hopping || state.phase !== 'move' || color !== currentColor || !legalMoves.includes(tokenIdx) || state.dice === null) return;
      const oldStep = state.tokens[color][tokenIdx];
      const path = getLudoHopPath(oldStep, state.dice);
      if (settings.reduceMotion || path.length <= 1) {
        finalizeMove(state, tokenIdx);
        return;
      }
      const snapshot = state;
      path.forEach((step, i) => {
        window.setTimeout(() => {
          setHopping({ color, tokenIdx, step });
          feedback('tap', 'light');
          if (i === path.length - 1) {
            window.setTimeout(() => finalizeMove(snapshot, tokenIdx), 110);
          }
        }, i * 120);
      });
    },
    [hopping, state, currentColor, legalMoves, settings.reduceMotion, finalizeMove]
  );

  // Calm AI auto-play
  useEffect(() => {
    if (!aiActive || showHelp || hopping || state.phase === 'over') return;
    const timer = window.setTimeout(() => {
      if (state.phase === 'roll') {
        handleRoll();
      } else if (state.phase === 'move') {
        const pick = chooseLudoAiMove(state);
        if (pick !== null) handleMoveToken(currentColor, pick);
      }
    }, 620);
    return () => window.clearTimeout(timer);
  }, [aiActive, state, showHelp, hopping, currentColor, handleRoll, handleMoveToken]);

  const switchMode = (nextMode: LudoMode) => {
    feedback('toggle', 'light');
    setState(createInitialLudoState(nextMode));
    setStatusMsg('Roll to start');
  };

  const resetGame = () => {
    feedback('toggle', 'light');
    setState(createInitialLudoState(state.mode));
    setStatusMsg('Roll to start');
  };

  const teamStyle = LUDO_TEAMS[currentColor];
  const cellSize = 20;

  return (
    <>
      <TopBar
        title="Ludo"
        subtitle={state.mode === 'ai' ? 'vs Calm AI' : state.mode === 'pvp2' ? '2P Pass & Play' : state.mode === 'pvp3' ? '3P Pass & Play' : '4P Pass & Play'}
        onBack={onBack}
        onHelp={() => setShowHelp(true)}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="ludo-body">
        <div className="su-top-strip">
          <div className="su-diff-switch" role="tablist" aria-label="Ludo mode">
            {([
              { id: 'ai', label: 'vs AI' },
              { id: 'pvp2', label: '2P' },
              { id: 'pvp3', label: '3P' },
              { id: 'pvp4', label: '4P' },
            ] as Array<{ id: LudoMode; label: string }>).map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                id={`ludo-mode-${m.id}`}
                aria-selected={state.mode === m.id}
                className={`su-diff-btn ${state.mode === m.id ? 'active' : ''}`}
                onClick={() => switchMode(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            id="btn-ludo-reset"
            className="icon-btn bordered"
            onClick={resetGame}
            aria-label="Restart Ludo"
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <div className="ludo-turn-bar">
          <span
            className="ludo-turn-dot"
            style={{ backgroundColor: isDark ? teamStyle.dark : teamStyle.light }}
          />
          <span className="ludo-turn-text">
            <strong>{teamStyle.name}</strong>{aiActive ? ' (AI)' : ''} · {statusMsg}
          </span>
        </div>

        <div className="ludo-board-wrap">
          <svg
            className="ludo-board"
            viewBox="0 0 300 300"
            role="application"
            aria-label="Ludo 15 by 15 board"
          >
            {/* Board surface */}
            <rect
              x="0"
              y="0"
              width="300"
              height="300"
              rx="14"
              fill={isDark ? '#1B231F' : '#FFFDF8'}
              stroke={isDark ? 'rgba(236,233,225,0.14)' : 'rgba(30,36,33,0.14)'}
              strokeWidth="2"
            />

            {/* 4 Corner Yards */}
            {([
              { c: 0 as LudoColorId, x: 0, y: 0 },
              { c: 1 as LudoColorId, x: 180, y: 0 },
              { c: 2 as LudoColorId, x: 180, y: 180 },
              { c: 3 as LudoColorId, x: 0, y: 180 },
            ]).map(({ c, x, y }) => {
              const t = LUDO_TEAMS[c];
              return (
                <g key={c}>
                  <rect x={x + 4} y={y + 4} width="112" height="112" rx="10" fill={isDark ? t.softDark : t.softLight} />
                  <rect
                    x={x + 22}
                    y={y + 22}
                    width="76"
                    height="76"
                    rx="10"
                    fill={isDark ? '#151C18' : '#FFFDF8'}
                    stroke={isDark ? t.dark : t.light}
                    strokeWidth="1.5"
                    opacity="0.9"
                  />
                </g>
              );
            })}

            {/* Track Cells */}
            {LUDO_TRACK.map(([r, c], idx) => {
              const isSafe = LUDO_SAFE_INDICES.has(idx);
              return (
                <g key={`track-${idx}`}>
                  <rect
                    x={c * cellSize}
                    y={r * cellSize}
                    width={cellSize}
                    height={cellSize}
                    fill={isSafe ? (isDark ? 'rgba(236,233,225,0.1)' : 'rgba(30,36,33,0.06)') : 'transparent'}
                    stroke={isDark ? 'rgba(236,233,225,0.16)' : 'rgba(30,36,33,0.14)'}
                    strokeWidth="0.9"
                  />
                  {isSafe && (
                    <circle
                      cx={c * cellSize + cellSize / 2}
                      cy={r * cellSize + cellSize / 2}
                      r="3"
                      fill={isDark ? 'rgba(236,233,225,0.35)' : 'rgba(30,36,33,0.28)'}
                    />
                  )}
                </g>
              );
            })}

            {/* 4 Colored Home Lanes */}
            {([0, 1, 2, 3] as LudoColorId[]).map((colorId) => {
              const t = LUDO_TEAMS[colorId];
              return LUDO_HOME_LANES[colorId].map(([r, c], i) => (
                <rect
                  key={`lane-${colorId}-${i}`}
                  x={c * cellSize}
                  y={r * cellSize}
                  width={cellSize}
                  height={cellSize}
                  fill={isDark ? t.dark : t.light}
                  opacity="0.32"
                  stroke={isDark ? 'rgba(236,233,225,0.14)' : 'rgba(30,36,33,0.12)'}
                  strokeWidth="0.8"
                />
              ));
            })}

            {/* Center Home Triangle */}
            <polygon points="120,120 150,150 120,180" fill={isDark ? LUDO_TEAMS[0].dark : LUDO_TEAMS[0].light} opacity="0.85" />
            <polygon points="120,120 180,120 150,150" fill={isDark ? LUDO_TEAMS[1].dark : LUDO_TEAMS[1].light} opacity="0.85" />
            <polygon points="180,120 180,180 150,150" fill={isDark ? LUDO_TEAMS[2].dark : LUDO_TEAMS[2].light} opacity="0.85" />
            <polygon points="120,180 180,180 150,150" fill={isDark ? LUDO_TEAMS[3].dark : LUDO_TEAMS[3].light} opacity="0.85" />
            <circle cx="150" cy="150" r="6" fill={isDark ? '#151C18' : '#FFFDF8'} />

            {/* Tokens */}
            {state.activePlayers.map((colorId) => {
              const t = LUDO_TEAMS[colorId];
              const fill = isDark ? t.dark : t.light;
              return state.tokens[colorId].map((step, tokenIdx) => {
                const renderStep =
                  hopping && hopping.color === colorId && hopping.tokenIdx === tokenIdx
                    ? hopping.step
                    : step;
                if (renderStep === 57) return null; // Finished
                const [r, c] = getTokenBoardCoord(colorId, tokenIdx, renderStep);
                const offset = step === -1 ? 0 : (tokenIdx - 1.5) * 2.2;
                const cx = c * cellSize + cellSize / 2 + offset * 0.4;
                const cy = r * cellSize + cellSize / 2 + offset * 0.4;
                const movable = !aiActive && colorId === currentColor && legalMoves.includes(tokenIdx);
                return (
                  <g
                    key={`tok-${colorId}-${tokenIdx}`}
                    className={`ludo-token ${movable ? 'movable' : ''}`}
                    onClick={() => handleMoveToken(colorId, tokenIdx)}
                    role={movable ? 'button' : undefined}
                    aria-label={movable ? `Move ${t.name} token ${tokenIdx + 1}` : undefined}
                  >
                    {movable && (
                      <circle cx={cx} cy={cy} r="10.5" fill="none" stroke={fill} strokeWidth="2" opacity="0.7" />
                    )}
                    <circle cx={cx} cy={cy} r="7.2" fill={fill} stroke="#FFFDF8" strokeWidth="1.8" />
                  </g>
                );
              });
            })}
          </svg>
        </div>

        <div className="ludo-controls">
          <button
            type="button"
            id="btn-ludo-roll"
            className="btn btn-sage ludo-roll-btn"
            disabled={state.phase !== 'roll' || aiActive}
            onClick={handleRoll}
          >
            {state.dice ? (
              <svg width="24" height="24" viewBox="0 0 100 100" aria-hidden="true">
                <rect x="6" y="6" width="88" height="88" rx="18" fill="#FFFDF8" />
                {DIE_PIPS[state.dice].map(([px, py], i) => (
                  <circle key={i} cx={px} cy={py} r="9" fill="#1E2421" />
                ))}
              </svg>
            ) : (
              <Dices size={20} />
            )}
            <span>
              {state.phase === 'roll'
                ? aiActive
                  ? 'AI rolling…'
                  : 'Roll Die'
                : `Rolled ${state.dice}`}
            </span>
          </button>
        </div>
      </div>

      {showHelp && <HowToPlaySheet gameId="ludo" onClose={() => setShowHelp(false)} />}

      {state.phase === 'over' && state.winner !== null && (
        <CompletionSheet
          title={`${LUDO_TEAMS[state.winner].name} wins!`}
          subtitle={
            state.mode === 'ai'
              ? state.winner === 0
                ? 'All 4 tokens home!'
                : 'Calm AI reached home first'
              : 'All 4 tokens reached home'
          }
          elapsedSeconds={0}
          streak={stats.totalWinsVsAi}
          thirdStatLabel="Matches"
          thirdStatValue={String(stats.totalGames)}
          primaryLabel="Play Again"
          secondaryLabel="Home"
          statLabelsOverride={{
            first: 'Mode',
            firstValue: state.mode === 'ai' ? 'vs AI' : state.mode === 'pvp2' ? '2P' : '4P',
            second: 'AI Wins',
          }}
          onPrimary={resetGame}
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </>
  );
}
