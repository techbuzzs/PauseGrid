import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
  Trophy,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { feedback } from '../lib/feedback';
import {
  canMove2048,
  clone2048Board,
  createInitial2048Board,
  getHighestTile,
  move2048,
  spawnRandomTile,
} from '../lib/game2048';
import {
  load2048Progress,
  load2048Stats,
  record2048Stats,
  save2048Progress,
} from '../lib/storage';
import type {
  AppSettings,
  Game2048Progress,
  Game2048Snapshot,
  Grid2048Size,
  MoveDirection,
} from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { HowToPlaySheet } from './HowToPlaySheet';
import { TopBar } from './TopBar';

interface Game2048Props {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

const MAX_HISTORY = 12;

export function Game2048(props: Game2048Props) {
  const [size, setSize] = useState<Grid2048Size>(4);
  return (
    <Game2048Session
      key={`g2048-${size}`}
      {...props}
      size={size}
      onChangeSize={(s) => {
        feedback('toggle', 'light');
        setSize(s);
      }}
    />
  );
}

interface SessionProps extends Game2048Props {
  size: Grid2048Size;
  onChangeSize: (size: Grid2048Size) => void;
}

function loadInitial(size: Grid2048Size): Game2048Progress {
  const saved = load2048Progress(size);
  if (saved && saved.board?.length === size) return saved;
  return {
    size,
    board: createInitial2048Board(size),
    score: 0,
    history: [],
    won: false,
    keepPlaying: false,
    gameOver: false,
  };
}

function Game2048Session({
  size,
  onChangeSize,
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: SessionProps) {
  const initial = useMemo(() => loadInitial(size), [size]);
  const [board, setBoard] = useState<number[][]>(initial.board);
  const [score, setScore] = useState(initial.score);
  const [history, setHistory] = useState<Game2048Snapshot[]>(initial.history);
  const [won, setWon] = useState(initial.won);
  const [keepPlaying, setKeepPlaying] = useState(initial.keepPlaying);
  const [gameOver, setGameOver] = useState(initial.gameOver);
  const [bestScore, setBestScore] = useState(() => {
    const st = load2048Stats();
    return size === 5 ? st.bestScore5x5 ?? 0 : st.bestScore;
  });
  const [spawnKey, setSpawnKey] = useState('');
  const [mergeKeys, setMergeKeys] = useState<Set<string>>(() => new Set());
  const [showWinSheet, setShowWinSheet] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [moveAnim, setMoveAnim] = useState<{ dir: MoveDirection; seq: number } | null>(null);
  const nudgeTimerRef = useRef<number | null>(null);

  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    return () => {
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    save2048Progress({ size, board, score, history, won, keepPlaying, gameOver }, size);
  }, [size, board, score, history, won, keepPlaying, gameOver]);

  const applyMove = useCallback(
    (dir: MoveDirection) => {
      if (gameOver || showWinSheet || showHelp) return;
      const result = move2048(board, dir);
      if (!result.moved) {
        feedback('tap', 'light');
        return;
      }

      const prevSnap: Game2048Snapshot = { board: clone2048Board(board), score };
      const { board: afterSpawn, spawned } = spawnRandomTile(result.board);
      const nextScore = score + result.scoreGained;
      const highest = getHighestTile(afterSpawn);
      const hit2048Now = !won && highest >= 2048;
      const nextWon = won || highest >= 2048;
      const nextGameOver = !canMove2048(afterSpawn);

      setHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), prevSnap]);
      setBoard(afterSpawn);
      setScore(nextScore);
      setWon(nextWon);
      setGameOver(nextGameOver);

      const seq = Date.now();
      setMoveAnim({ dir, seq });
      if (nudgeTimerRef.current !== null) window.clearTimeout(nudgeTimerRef.current);
      nudgeTimerRef.current = window.setTimeout(() => setMoveAnim(null), 190);

      if (spawned) setSpawnKey(`${spawned.row},${spawned.col},${seq}`);
      setMergeKeys(new Set(result.mergedCells.map(([r, c]) => `${r},${c}`)));

      const updatedStats = record2048Stats(nextScore, highest, hit2048Now, size);
      setBestScore(size === 5 ? updatedStats.bestScore5x5 ?? 0 : updatedStats.bestScore);

      if (hit2048Now && !keepPlaying) {
        feedback('win', 'success');
        setShowWinSheet(true);
      } else if (nextGameOver) {
        feedback('check-bad', 'warning');
      } else if (result.scoreGained > 0) {
        feedback('check-ok', result.scoreGained >= 64 ? 'medium' : 'light');
      } else {
        feedback('key', 'light');
      }
    },
    [board, score, won, keepPlaying, gameOver, showWinSheet, showHelp, size]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showWinSheet) return;
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        applyMove('up');
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        applyMove('down');
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        applyMove('left');
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        applyMove('right');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [applyMove, showWinSheet]);

  const handleUndo = () => {
    if (history.length === 0) return;
    const last = history[history.length - 1];
    setBoard(last.board);
    setScore(last.score);
    setHistory((prev) => prev.slice(0, -1));
    setGameOver(false);
    setMergeKeys(new Set());
    setSpawnKey('');
    feedback('undo', 'light');
  };

  const handleRestart = () => {
    const fresh = createInitial2048Board(size);
    setBoard(fresh);
    setScore(0);
    setHistory([]);
    setWon(false);
    setKeepPlaying(false);
    setGameOver(false);
    setShowWinSheet(false);
    setMergeKeys(new Set());
    setSpawnKey('');
    save2048Progress(
      { size, board: fresh, score: 0, history: [], won: false, keepPlaying: false, gameOver: false },
      size
    );
    feedback('toggle', 'light');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    swipeStartRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    if (Math.max(absX, absY) < 26) return;
    if (absX > absY) applyMove(dx > 0 ? 'right' : 'left');
    else applyMove(dy > 0 ? 'down' : 'up');
  };

  const highestTile = getHighestTile(board);

  return (
    <>
      <TopBar
        title="2048 Merge"
        subtitle={size === 5 ? '5×5 Zen Mode' : 'Classic 4×4'}
        onBack={onBack}
        onHelp={() => setShowHelp(true)}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="g2048-body">
        <div className="su-top-strip">
          <div className="su-diff-switch" role="tablist" aria-label="2048 board size">
            {([4, 5] as Grid2048Size[]).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                id={`g2048-size-${s}`}
                aria-selected={size === s}
                className={`su-diff-btn ${size === s ? 'active' : ''}`}
                onClick={() => onChangeSize(s)}
              >
                {s === 4 ? '4×4' : '5×5 Zen'}
              </button>
            ))}
          </div>
          <span className="timer-pill tabular">
            <Trophy size={13} /> Best {bestScore}
          </span>
        </div>

        <div className="bp-score-strip">
          <div className="bp-score-box">
            <span className="bp-score-label">Score</span>
            <span className="bp-score-value tabular" id="g2048-score">
              {score}
            </span>
          </div>
          <div className="bp-score-box center">
            <span className="bp-score-label">Peak</span>
            <span className="bp-score-value tabular" id="g2048-peak">
              {highestTile}
            </span>
          </div>
          <div className="bp-score-box right">
            <span className="bp-score-label">Best</span>
            <span className="bp-score-value tabular" id="g2048-best">
              {bestScore}
            </span>
          </div>
        </div>

        <div className="g2048-stage">
          <div
            className={[
              'g2048-board',
              size === 5 ? 'size-5' : '',
              moveAnim ? `shift-${moveAnim.dir} ${moveAnim.seq % 2 === 0 ? 'alt' : ''}` : '',
            ]
              .filter(Boolean)
              .join(' ')}
            id="g2048-board"
            role="grid"
            aria-label={`${size} by ${size} 2048 board`}
            style={{
              gridTemplateColumns: `repeat(${size}, 1fr)`,
              gridTemplateRows: `repeat(${size}, 1fr)`,
            }}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              swipeStartRef.current = null;
            }}
          >
            {board.map((row, r) =>
              row.map((val, c) => {
                const key = `${r},${c}`;
                const isSpawn = spawnKey.startsWith(`${r},${c},`);
                const isMerge = mergeKeys.has(key);
                const tileClass = val > 2048 ? 't-super' : val > 0 ? `t-${val}` : '';
                return (
                  <div
                    key={key}
                    role="gridcell"
                    id={`g2048-cell-${r}-${c}`}
                    aria-label={val > 0 ? `Row ${r + 1}, col ${c + 1}, ${val}` : `Row ${r + 1}, col ${c + 1}, empty`}
                    className={[
                      'g2048-cell',
                      val > 0 ? 'filled' : '',
                      tileClass,
                      isSpawn ? 'spawn' : '',
                      isMerge ? 'merge' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {val > 0 && <span className="tabular">{val}</span>}
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="g2048-controls">
          <button
            type="button"
            id="btn-2048-undo"
            className="su-tool-btn"
            style={{ width: 68, flexShrink: 0 }}
            onClick={handleUndo}
            disabled={history.length === 0}
          >
            <Undo2 size={18} />
            Undo
          </button>

          <div className="g2048-dpad" role="group" aria-label="Move tiles">
            <button type="button" id="btn-2048-left" className="g2048-arrow" onClick={() => applyMove('left')} aria-label="Move left">
              <ArrowLeft size={20} />
            </button>
            <div className="g2048-dpad-col">
              <button type="button" id="btn-2048-up" className="g2048-arrow" onClick={() => applyMove('up')} aria-label="Move up">
                <ArrowUp size={20} />
              </button>
              <button type="button" id="btn-2048-down" className="g2048-arrow" onClick={() => applyMove('down')} aria-label="Move down">
                <ArrowDown size={20} />
              </button>
            </div>
            <button type="button" id="btn-2048-right" className="g2048-arrow" onClick={() => applyMove('right')} aria-label="Move right">
              <ArrowRight size={20} />
            </button>
          </div>

          <button
            type="button"
            id="btn-2048-restart"
            className="su-tool-btn"
            style={{ width: 68, flexShrink: 0 }}
            onClick={handleRestart}
          >
            <RotateCcw size={18} />
            New
          </button>
        </div>
      </div>

      {showHelp && <HowToPlaySheet gameId="2048" onClose={() => setShowHelp(false)} />}

      {showWinSheet && (
        <CompletionSheet
          title="You reached 2048!"
          subtitle="Keep merging or start a fresh grid"
          elapsedSeconds={0}
          streak={highestTile}
          thirdStatLabel="Best"
          thirdStatValue={String(bestScore)}
          primaryLabel="Keep Playing"
          secondaryLabel="New Game"
          statLabelsOverride={{ first: 'Score', firstValue: String(score), second: 'Peak' }}
          onPrimary={() => {
            setKeepPlaying(true);
            setShowWinSheet(false);
          }}
          onSecondary={handleRestart}
          accent="sage"
        />
      )}

      {gameOver && !showWinSheet && (
        <CompletionSheet
          title="No more merges"
          subtitle={score >= bestScore && score > 0 ? 'New personal best!' : `Reached ${highestTile}`}
          elapsedSeconds={0}
          streak={highestTile}
          thirdStatLabel="Best"
          thirdStatValue={String(bestScore)}
          primaryLabel="Play Again"
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Score', firstValue: String(score), second: 'Peak' }}
          onPrimary={handleRestart}
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </>
  );
}
