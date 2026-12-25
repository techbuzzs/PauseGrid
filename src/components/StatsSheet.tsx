import { Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import {
  getActiveStreak,
  load2048Stats,
  loadBlockStats,
  loadBubbleStats,
  loadCombinedStreak,
  loadCrosswordStats,
  loadSudokuStats,
  loadWordSearchStats,
  resetAllGameData,
} from '../lib/storage';

interface StatsSheetProps {
  todayKey: string;
  onClose: () => void;
  onDataReset: () => void;
}

export function StatsSheet({ todayKey, onClose, onDataReset }: StatsSheetProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  const combined = loadCombinedStreak(todayKey);
  const cw = loadCrosswordStats();
  const su = loadSudokuStats();
  const ws = loadWordSearchStats();
  const bp = loadBlockStats();
  const bs = loadBubbleStats();
  const g2 = load2048Stats();

  const fmtTime = (secs: number | null | undefined) =>
    secs === null || secs === undefined ? '—' : formatDuration(secs);

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      feedback('tap', 'medium');
      return;
    }
    resetAllGameData();
    feedback('undo', 'warning');
    onDataReset();
    onClose();
  };

  return (
    <div
      className="sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-sheet-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet-card stats-sheet">
        <div className="stats-header">
          <div>
            <h2 className="sheet-title" id="stats-sheet-title" style={{ textAlign: 'left' }}>
              Stats &amp; Data
            </h2>
            <p className="sheet-subtitle" style={{ textAlign: 'left' }}>
              Stored offline on this device · v3.0
            </p>
          </div>
          <button
            type="button"
            className="icon-btn bordered"
            id="btn-close-stats"
            onClick={onClose}
            aria-label="Close stats"
          >
            <X size={18} />
          </button>
        </div>

        <div className="stats-overview">
          <div className="stats-kpi">
            <span className="stats-kpi-val tabular">{combined.current}d</span>
            <span className="stats-kpi-lbl">Streak</span>
          </div>
          <div className="stats-kpi">
            <span className="stats-kpi-val tabular">{combined.best}d</span>
            <span className="stats-kpi-lbl">Best</span>
          </div>
          <div className="stats-kpi">
            <span className="stats-kpi-val tabular">{cw.totalSolved + su.totalSolved + ws.totalSolved}</span>
            <span className="stats-kpi-lbl">Dailies</span>
          </div>
        </div>

        <div className="stats-list">
          <div className="stats-row">
            <span className="stats-game">5×5 Mini Crossword</span>
            <span className="stats-detail tabular">
              {cw.totalSolved} solved · Best {fmtTime(cw.bestTimeSeconds)} · {getActiveStreak(cw, todayKey)}d
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">9×9 Sudoku</span>
            <span className="stats-detail tabular">
              {su.totalSolved} solved · E {fmtTime(su.bestTimes.easy)} · M {fmtTime(su.bestTimes.medium)} · H {fmtTime(su.bestTimes.hard)}
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Word Search</span>
            <span className="stats-detail tabular">
              {ws.totalSolved} solved · Best {fmtTime(ws.bestTimeSeconds)} · {getActiveStreak(ws, todayKey)}d
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Block Puzzle</span>
            <span className="stats-detail tabular">
              Best {bp.bestScore} · {bp.totalLinesCleared} lines
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Bubble Shooter</span>
            <span className="stats-detail tabular">
              Best {bs.bestScore} · Lv {bs.bestLevel} · {bs.totalPopped} popped
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">2048 Merge</span>
            <span className="stats-detail tabular">
              Best {g2.bestScore} · Peak {g2.highestTile || '—'} · {g2.totalWins} wins
            </span>
          </div>
        </div>

        <div className="stats-footer">
          <button
            type="button"
            id="btn-reset-data"
            className={`btn stats-reset-btn ${confirmReset ? 'confirm' : ''}`}
            onClick={handleResetClick}
          >
            <Trash2 size={15} />
            {confirmReset ? 'Tap again to clear all progress' : 'Reset local progress'}
          </button>
          {confirmReset && (
            <button
              type="button"
              className="btn btn-ghost"
              id="btn-cancel-reset"
              onClick={() => setConfirmReset(false)}
            >
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
