import { Flame, RotateCcw, Sparkles, Trophy, Undo2 } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BLOCK_BOARD_SIZE,
  canPieceFitAnywhere,
  canPlacePiece,
  createEmptyBlockBoard,
  generateBlockTray,
  getPreviewClears,
  isBlockGameOver,
  placePieceAndClear,
} from '../lib/blockPuzzle';
import { feedback } from '../lib/feedback';
import {
  loadBlockProgress,
  loadBlockStats,
  recordBlockScore,
  saveBlockProgress,
} from '../lib/storage';
import type { AppSettings, BlockColorId, BlockPiece, BlockPuzzleProgress, BlockSnapshot } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface BlockPuzzleGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

interface DragState {
  slotIdx: number;
  piece: BlockPiece;
  clientX: number;
  clientY: number;
  startX: number;
  startY: number;
  moved: boolean;
}

interface FloatBadge {
  id: number;
  text: string;
  sub?: string;
}

const TOUCH_LIFT_PX = 68;

function makeInitialProgress(): BlockPuzzleProgress {
  const saved = loadBlockProgress();
  if (saved && saved.board?.length === BLOCK_BOARD_SIZE && saved.tray?.length === 3) {
    return saved;
  }
  const board = createEmptyBlockBoard();
  return {
    board,
    tray: generateBlockTray(board),
    score: 0,
    combo: 0,
    linesCleared: 0,
    gameOver: false,
    lastSnapshot: null,
  };
}

export function BlockPuzzleGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: BlockPuzzleGameProps) {
  const initial = useMemo(() => makeInitialProgress(), []);
  const [board, setBoard] = useState<Array<Array<BlockColorId | null>>>(initial.board);
  const [tray, setTray] = useState<Array<BlockPiece | null>>(initial.tray);
  const [score, setScore] = useState(initial.score);
  const [combo, setCombo] = useState(initial.combo);
  const [linesCleared, setLinesCleared] = useState(initial.linesCleared);
  const [gameOver, setGameOver] = useState(initial.gameOver);
  const [lastSnapshot, setLastSnapshot] = useState<BlockSnapshot | null>(initial.lastSnapshot ?? null);
  const [bestScore, setBestScore] = useState(() => loadBlockStats().bestScore);

  const [selectedSlot, setSelectedSlot] = useState<number | null>(null);
  const [drag, setDrag] = useState<DragState | null>(null);
  const [hoverTarget, setHoverTarget] = useState<{ row: number; col: number } | null>(null);
  const [clearingSet, setClearingSet] = useState<Set<string>>(() => new Set());
  const [floatBadge, setFloatBadge] = useState<FloatBadge | null>(null);
  const [showGameOverSheet, setShowGameOverSheet] = useState(initial.gameOver);

  const boardRef = useRef<HTMLDivElement | null>(null);
  const badgeIdRef = useRef(0);
  const clearTimerRef = useRef<number | null>(null);
  const badgeTimerRef = useRef<number | null>(null);

  // Persist progress cleanly
  useEffect(() => {
    saveBlockProgress({ board, tray, score, combo, linesCleared, gameOver, lastSnapshot });
  }, [board, tray, score, combo, linesCleared, gameOver, lastSnapshot]);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
      if (badgeTimerRef.current) window.clearTimeout(badgeTimerRef.current);
    };
  }, []);

  const showFloat = useCallback((text: string, sub?: string) => {
    badgeIdRef.current += 1;
    setFloatBadge({ id: badgeIdRef.current, text, sub });
    if (badgeTimerRef.current) window.clearTimeout(badgeTimerRef.current);
    badgeTimerRef.current = window.setTimeout(() => setFloatBadge(null), 950);
  }, []);

  const computeGridTarget = useCallback(
    (clientX: number, clientY: number, piece: BlockPiece, liftPx: number): { row: number; col: number } | null => {
      const el = boardRef.current;
      if (!el) return null;
      const rect = el.getBoundingClientRect();
      const cellSize = rect.width / BLOCK_BOARD_SIZE;
      const liftedY = clientY - liftPx;
      // Compute piece top-left relative to grid so center of piece tracks pointer cleanly
      const pieceW = piece.cols * cellSize;
      const pieceH = piece.rows * cellSize;
      const rawCol = Math.round((clientX - rect.left - pieceW / 2) / cellSize);
      const rawRow = Math.round((liftedY - rect.top - pieceH / 2) / cellSize);
      if (rawRow < -1 || rawRow >= BLOCK_BOARD_SIZE || rawCol < -1 || rawCol >= BLOCK_BOARD_SIZE) {
        return null;
      }
      const row = Math.max(0, Math.min(BLOCK_BOARD_SIZE - piece.rows, rawRow));
      const col = Math.max(0, Math.min(BLOCK_BOARD_SIZE - piece.cols, rawCol));
      if (!canPlacePiece(board, piece, row, col)) return null;
      return { row, col };
    },
    [board]
  );

  const commitPlacement = useCallback(
    (slotIdx: number, piece: BlockPiece, row: number, col: number) => {
      if (gameOver || !canPlacePiece(board, piece, row, col)) return;

      const result = placePieceAndClear(board, piece, row, col, combo);
      const nextScore = score + result.pointsEarned;
      const nextLines = linesCleared + result.linesCount;

      const nextTray = tray.map((p, idx) => (idx === slotIdx ? null : p));
      const allPlaced = nextTray.every((p) => p === null);
      const finalTray = allPlaced ? generateBlockTray(result.nextBoard) : nextTray;
      const nextGameOver = isBlockGameOver(result.nextBoard, finalTray);

      if (result.clearedCells.length > 0) {
        const nextSet = new Set(result.clearedCells.map(([r, c]) => `${r},${c}`));
        setClearingSet(nextSet);
        if (clearTimerRef.current) window.clearTimeout(clearTimerRef.current);
        clearTimerRef.current = window.setTimeout(() => setClearingSet(new Set()), 280);
        feedback('check-ok', result.linesCount >= 2 ? 'success' : 'medium');
        const sub = result.nextCombo >= 2 ? `Combo ×${result.nextCombo}` : result.linesCount >= 2 ? `${result.linesCount} lines!` : undefined;
        showFloat(`+${result.pointsEarned}`, sub);
      } else {
        feedback('key', 'light');
      }

      const snapshot: BlockSnapshot = {
        board: board.map((r) => [...r]),
        tray: [...tray],
        score,
        combo,
        linesCleared,
      };
      setLastSnapshot(snapshot);
      setBoard(result.nextBoard);
      setTray(finalTray);
      setScore(nextScore);
      setCombo(result.nextCombo);
      setLinesCleared(nextLines);
      setSelectedSlot(null);
      setHoverTarget(null);

      const updatedStats = recordBlockScore(nextScore, result.linesCount, nextGameOver);
      setBestScore(updatedStats.bestScore);

      if (nextGameOver) {
        setGameOver(true);
        window.setTimeout(() => {
          setShowGameOverSheet(true);
          feedback('win', 'medium');
        }, 320);
      }
    },
    [board, tray, score, combo, linesCleared, gameOver, showFloat]
  );

  const handleTrayPointerDown = (e: React.PointerEvent, slotIdx: number, piece: BlockPiece) => {
    if (gameOver) return;
    if (!canPieceFitAnywhere(board, piece)) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const lift = e.pointerType === 'touch' ? TOUCH_LIFT_PX : 10;
    setDrag({
      slotIdx,
      piece,
      clientX: e.clientX,
      clientY: e.clientY,
      startX: e.clientX,
      startY: e.clientY,
      moved: false,
    });
    setHoverTarget(computeGridTarget(e.clientX, e.clientY, piece, lift));
  };

  const handleTrayPointerMove = (e: React.PointerEvent) => {
    if (!drag) return;
    const dist = Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY);
    const moved = drag.moved || dist > 8;
    const lift = e.pointerType === 'touch' ? TOUCH_LIFT_PX : 10;
    setDrag((prev) => (prev ? { ...prev, clientX: e.clientX, clientY: e.clientY, moved } : null));
    if (moved) {
      setHoverTarget(computeGridTarget(e.clientX, e.clientY, drag.piece, lift));
    }
  };

  const handleTrayPointerUp = (e: React.PointerEvent) => {
    if (!drag) return;
    const lift = e.pointerType === 'touch' ? TOUCH_LIFT_PX : 10;
    if (!drag.moved) {
      // Tap-to-select toggle for effortless one-handed play
      setSelectedSlot((prev) => (prev === drag.slotIdx ? null : drag.slotIdx));
      feedback('tap', 'light');
      setHoverTarget(null);
      setDrag(null);
      return;
    }
    const target = computeGridTarget(e.clientX, e.clientY, drag.piece, lift);
    if (target) {
      commitPlacement(drag.slotIdx, drag.piece, target.row, target.col);
    } else {
      feedback('erase', 'light');
      setHoverTarget(null);
    }
    setDrag(null);
  };

  const handleTrayPointerCancel = () => {
    setDrag(null);
    setHoverTarget(null);
  };

  // Tap-to-place when a tray piece is selected
  const handleCellTap = (row: number, col: number) => {
    if (gameOver || selectedSlot === null) return;
    const piece = tray[selectedSlot];
    if (!piece) return;
    // Center the tapped cell inside the piece when possible
    const startR = Math.max(0, Math.min(BLOCK_BOARD_SIZE - piece.rows, row - Math.floor(piece.rows / 2)));
    const startC = Math.max(0, Math.min(BLOCK_BOARD_SIZE - piece.cols, col - Math.floor(piece.cols / 2)));
    if (canPlacePiece(board, piece, startR, startC)) {
      commitPlacement(selectedSlot, piece, startR, startC);
    } else if (canPlacePiece(board, piece, row, col)) {
      commitPlacement(selectedSlot, piece, row, col);
    } else {
      feedback('check-bad', 'warning');
    }
  };

  const handleRestart = () => {
    const freshBoard = createEmptyBlockBoard();
    const freshTray = generateBlockTray(freshBoard);
    setBoard(freshBoard);
    setTray(freshTray);
    setScore(0);
    setCombo(0);
    setLinesCleared(0);
    setGameOver(false);
    setShowGameOverSheet(false);
    setSelectedSlot(null);
    setDrag(null);
    setHoverTarget(null);
    setClearingSet(new Set());
    setLastSnapshot(null);
    saveBlockProgress({
      board: freshBoard,
      tray: freshTray,
      score: 0,
      combo: 0,
      linesCleared: 0,
      gameOver: false,
      lastSnapshot: null,
    });
    feedback('toggle', 'light');
  };

  const handleUndo = () => {
    if (!lastSnapshot) return;
    setBoard(lastSnapshot.board);
    setTray(lastSnapshot.tray);
    setScore(lastSnapshot.score);
    setCombo(lastSnapshot.combo);
    setLinesCleared(lastSnapshot.linesCleared);
    setGameOver(false);
    setShowGameOverSheet(false);
    setLastSnapshot(null);
    setSelectedSlot(null);
    setHoverTarget(null);
    feedback('undo', 'light');
  };

  const activePiece = drag ? drag.piece : selectedSlot !== null ? tray[selectedSlot] : null;
  const previewGhostSet = useMemo(() => {
    const set = new Set<string>();
    if (!activePiece || !hoverTarget) return set;
    for (const [dr, dc] of activePiece.shape) {
      set.add(`${hoverTarget.row + dr},${hoverTarget.col + dc}`);
    }
    return set;
  }, [activePiece, hoverTarget]);

  const previewClears = useMemo(() => {
    if (!activePiece || !hoverTarget) return { rows: new Set<number>(), cols: new Set<number>() };
    const { rows, cols } = getPreviewClears(board, activePiece, hoverTarget.row, hoverTarget.col);
    return { rows: new Set(rows), cols: new Set(cols) };
  }, [board, activePiece, hoverTarget]);

  const dragLift = drag && drag.moved ? TOUCH_LIFT_PX : 0;

  return (
    <>
      <TopBar
        title="Block Puzzle"
        subtitle="Relaxed 8×8 · No timer"
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="bp-body">
        {/* Score Strip */}
        <div className="bp-score-strip">
          <div className="bp-score-box">
            <span className="bp-score-label">Score</span>
            <span className="bp-score-value tabular" id="bp-score">
              {score}
            </span>
          </div>
          <div className="bp-score-box center">
            <span className="bp-score-label">
              {combo >= 2 ? (
                <>
                  <Flame size={11} /> Combo
                </>
              ) : (
                'Lines'
              )}
            </span>
            <span className={`bp-score-value tabular ${combo >= 2 ? 'accent' : ''}`} id="bp-lines">
              {combo >= 2 ? `×${combo}` : linesCleared}
            </span>
          </div>
          <div className="bp-score-box right">
            <span className="bp-score-label">
              <Trophy size={11} /> Best
            </span>
            <span className="bp-score-value tabular" id="bp-best">
              {bestScore}
            </span>
          </div>
        </div>

        {/* 8x8 Board */}
        <div className="bp-board-stage">
          {floatBadge && (
            <div key={floatBadge.id} className="bp-float-badge" role="status" aria-live="polite">
              <Sparkles size={14} />
              <span>{floatBadge.text}</span>
              {floatBadge.sub && <span className="bp-float-sub">{floatBadge.sub}</span>}
            </div>
          )}

          <div
            ref={boardRef}
            className="bp-board"
            role="grid"
            aria-label="8 by 8 Block Puzzle board"
          >
            {Array.from({ length: BLOCK_BOARD_SIZE }, (_, r) =>
              Array.from({ length: BLOCK_BOARD_SIZE }, (_, c) => {
                const cell = board[r][c];
                const key = `${r},${c}`;
                const isGhost = previewGhostSet.has(key);
                const isWillClear = previewClears.rows.has(r) || previewClears.cols.has(c);
                const isClearing = clearingSet.has(key);

                return (
                  <button
                    key={key}
                    type="button"
                    role="gridcell"
                    id={`bp-cell-${r}-${c}`}
                    aria-label={`Row ${r + 1}, col ${c + 1}${cell ? ', filled' : ', empty'}`}
                    className={[
                      'bp-cell',
                      cell ? `filled bp-c-${cell}` : '',
                      isGhost && activePiece ? `ghost bp-c-${activePiece.color}` : '',
                      isWillClear ? 'will-clear' : '',
                      isClearing ? 'clearing' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    onClick={() => handleCellTap(r, c)}
                  />
                );
              })
            )}
          </div>
        </div>

        {/* Piece Tray */}
        <div className="bp-tray-area">
          <div className="bp-tray-hint">
            <span>
              {selectedSlot !== null
                ? 'Tap a square to place'
                : 'Drag or tap to place'}
            </span>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                id="btn-bp-undo"
                className="mini-action-btn"
                onClick={handleUndo}
                disabled={!lastSnapshot}
                aria-label="Undo last placement"
              >
                <Undo2 size={13} /> Undo
              </button>
              <button
                type="button"
                id="btn-bp-restart"
                className="mini-action-btn"
                onClick={handleRestart}
                aria-label="Restart Block Puzzle"
              >
                <RotateCcw size={13} /> New
              </button>
            </div>
          </div>

          <div className="bp-tray" role="group" aria-label="Available block pieces">
            {tray.map((piece, idx) => {
              if (!piece) {
                return <div key={`empty-${idx}`} className="bp-tray-slot empty" aria-hidden="true" />;
              }
              const fits = canPieceFitAnywhere(board, piece);
              const isDragging = drag?.slotIdx === idx && drag.moved;
              const isSelected = selectedSlot === idx;
              return (
                <button
                  key={piece.id}
                  type="button"
                  id={`bp-piece-${idx}`}
                  className={[
                    'bp-tray-slot',
                    isSelected ? 'selected' : '',
                    !fits ? 'blocked' : '',
                    isDragging ? 'dragging' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={`Piece ${idx + 1}, ${piece.shape.length} blocks${!fits ? ', cannot fit' : ''}`}
                  aria-pressed={isSelected}
                  onPointerDown={(e) => handleTrayPointerDown(e, idx, piece)}
                  onPointerMove={handleTrayPointerMove}
                  onPointerUp={handleTrayPointerUp}
                  onPointerCancel={handleTrayPointerCancel}
                >
                  <div
                    className="bp-mini-piece"
                    style={{
                      gridTemplateColumns: `repeat(${piece.cols}, 1fr)`,
                      gridTemplateRows: `repeat(${piece.rows}, 1fr)`,
                    }}
                  >
                    {Array.from({ length: piece.rows * piece.cols }, (_, k) => {
                      const pr = Math.floor(k / piece.cols);
                      const pc = k % piece.cols;
                      const active = piece.shape.some(([sr, sc]) => sr === pr && sc === pc);
                      return (
                        <span
                          key={k}
                          className={`bp-mini-cell ${active ? `filled bp-c-${piece.color}` : ''}`}
                        />
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Floating dragged piece */}
      {drag && drag.moved && (
        <div
          className="bp-drag-ghost"
          aria-hidden="true"
          style={{
            left: drag.clientX,
            top: drag.clientY - dragLift,
            gridTemplateColumns: `repeat(${drag.piece.cols}, 1fr)`,
            gridTemplateRows: `repeat(${drag.piece.rows}, 1fr)`,
          }}
        >
          {Array.from({ length: drag.piece.rows * drag.piece.cols }, (_, k) => {
            const pr = Math.floor(k / drag.piece.cols);
            const pc = k % drag.piece.cols;
            const active = drag.piece.shape.some(([sr, sc]) => sr === pr && sc === pc);
            return (
              <span
                key={k}
                className={`bp-drag-cell ${active ? `filled bp-c-${drag.piece.color}` : ''}`}
              />
            );
          })}
        </div>
      )}

      {showGameOverSheet && (
        <CompletionSheet
          title="No more moves"
          subtitle={score >= bestScore && score > 0 ? 'New personal best!' : 'Nice calm session'}
          elapsedSeconds={0}
          streak={linesCleared}
          thirdStatLabel="Best"
          thirdStatValue={String(bestScore)}
          primaryLabel="Play Again"
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Score', firstValue: String(score), second: 'Lines' }}
          onPrimary={handleRestart}
          onSecondary={() => {
            setShowGameOverSheet(false);
            onBack();
          }}
          accent="sage"
        />
      )}
    </>
  );
}
