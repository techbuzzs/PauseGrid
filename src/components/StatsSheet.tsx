import { Award, Bell, Download, Share2, Shield, Sparkles, Trash2, Upload, Volume2, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { formatDuration, getPreviousDateKey } from '../lib/date';
import { configureFeedback, feedback } from '../lib/feedback';
import { syncDailyReminder } from '../lib/reminders';
import { buildDailySummaryText, shareText } from '../lib/share';
import {
  exportAllDataJson,
  getActiveStreak,
  getDailyCompletionCounts,
  importAllDataJson,
  load2048Stats,
  loadBlockStats,
  loadBubbleStats,
  loadColorSortStats,
  loadCombinedStreak,
  loadCopterStats,
  loadCrosswordStats,
  loadDotsBoxesStats,
  loadEggCatchStats,
  loadLudoStats,
  loadMemoryMatchStats,
  loadMinesweeperStats,
  loadNonogramStats,
  loadSolitaireStats,
  loadSudokuStats,
  loadWordSearchStats,
  loadWordNestStats,
  loadWordieStats,
  resetAllGameData,
} from '../lib/storage';
import type { AppSettings, AudioTheme, AudioVolume } from '../types/game';

interface StatsSheetProps {
  todayKey: string;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onClose: () => void;
  onDataChanged: () => void;
}

const AUDIO_THEMES: Array<{ id: AudioTheme; label: string }> = [
  { id: 'soft', label: 'Soft' },
  { id: 'wood', label: 'Wood' },
  { id: 'marimba', label: 'Marimba' },
];

const AUDIO_VOLUMES: Array<{ id: AudioVolume; label: string }> = [
  { id: 'low', label: 'Low' },
  { id: 'medium', label: 'Med' },
  { id: 'full', label: 'Full' },
];

export function StatsSheet({
  todayKey,
  settings,
  onUpdateSettings,
  onClose,
  onDataChanged,
}: StatsSheetProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const combined = loadCombinedStreak(todayKey);
  const cw = loadCrosswordStats();
  const su = loadSudokuStats();
  const ws = loadWordSearchStats();
  const ng = loadNonogramStats();
  const bp = loadBlockStats();
  const bs = loadBubbleStats();
  const g2 = load2048Stats();
  const ms = loadMinesweeperStats();
  const mm = loadMemoryMatchStats();
  const sol = loadSolitaireStats();
  const cp = loadCopterStats();
  const wd = loadWordieStats();
  const db = loadDotsBoxesStats();
  const ec = loadEggCatchStats();
  const wn = loadWordNestStats();
  const cs = loadColorSortStats();
  const ld = loadLudoStats();
  const dailyCounts = useMemo(() => getDailyCompletionCounts(), []);

  // Build 28-day heatmap oldest -> today
  const heatmapDays = useMemo(() => {
    const keys: string[] = [];
    let cursor = todayKey;
    for (let i = 0; i < 28; i++) {
      keys.unshift(cursor);
      cursor = getPreviousDateKey(cursor);
    }
    return keys.map((k) => ({ dateKey: k, count: dailyCounts[k] ?? 0 }));
  }, [todayKey, dailyCounts]);

  const fmtTime = (secs: number | null | undefined) =>
    secs === null || secs === undefined ? '—' : formatDuration(secs);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2400);
  };

  const handleShare = async () => {
    const cwDone = cw.completedDates.includes(todayKey);
    const suDone = su.completedDates.includes(todayKey);
    const wsDone = ws.completedDates.includes(todayKey);
    const ngDone = ng.completedDates.includes(todayKey);
    const done = (cwDone ? 1 : 0) + (suDone ? 1 : 0) + (wsDone ? 1 : 0) + (ngDone ? 1 : 0);
    const text = buildDailySummaryText({
      dateKey: todayKey,
      done,
      total: 4,
      streak: combined.current,
      cwDone,
      suDone,
      wsDone,
      ngDone,
    });
    const res = await shareText('PauseGrid Daily', text);
    if (res === 'copied') showNotice('Daily summary copied');
    else if (res === 'shared') showNotice('Shared!');
    else showNotice('Share not supported here');
  };

  const handleExport = () => {
    const json = exportAllDataJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pausegrid-backup-${todayKey}.json`;
    a.click();
    URL.revokeObjectURL(url);
    feedback('check-ok', 'light');
    showNotice('Backup downloaded');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importAllDataJson(text);
    if (res.ok) {
      feedback('win', 'success');
      showNotice(`Restored ${res.count} items`);
      onDataChanged();
    } else {
      feedback('check-bad', 'warning');
      showNotice(res.error ?? 'Import failed');
    }
    e.target.value = '';
  };

  const handleReminderToggle = async () => {
    const next = !settings.reminderEnabled;
    const time = settings.reminderTime ?? '20:00';
    const result = await syncDailyReminder(next, time);
    if (next && result.permission === 'denied') {
      onUpdateSettings({ reminderEnabled: false });
      feedback('check-bad', 'warning');
      showNotice('Notification permission denied');
      return;
    }
    onUpdateSettings({ reminderEnabled: next, reminderTime: time });
    feedback('toggle', 'light');
    showNotice(
      next
        ? result.native
          ? `Native reminder scheduled (${time})`
          : `Daily reminder set (${time})`
        : 'Reminder turned off'
    );
  };

  const handleReminderTimeChange = async (time: string) => {
    onUpdateSettings({ reminderTime: time });
    if (settings.reminderEnabled) {
      const result = await syncDailyReminder(true, time);
      if (result.permission === 'denied') {
        onUpdateSettings({ reminderEnabled: false });
        showNotice('Notification permission denied');
        return;
      }
      showNotice(`Reminder updated to ${time}`);
    }
  };

  const handleAudioTheme = (theme: AudioTheme) => {
    configureFeedback(true, settings.hapticsEnabled, theme, settings.audioVolume ?? 'full');
    feedback('check-ok', 'light');
    onUpdateSettings({ audioTheme: theme, audioEnabled: true });
  };

  const handleAudioVolume = (volume: AudioVolume) => {
    configureFeedback(true, settings.hapticsEnabled, settings.audioTheme ?? 'soft', volume);
    feedback('tap', 'light');
    onUpdateSettings({ audioVolume: volume, audioEnabled: true });
  };

  const handleResetClick = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      feedback('tap', 'medium');
      return;
    }
    resetAllGameData();
    feedback('undo', 'warning');
    onDataChanged();
    onClose();
  };

  const activeAudioTheme: AudioTheme = settings.audioTheme ?? 'soft';
  const activeAudioVolume: AudioVolume = settings.audioVolume ?? 'full';
  const totalDailies = cw.totalSolved + su.totalSolved + ws.totalSolved + ng.totalSolved + wd.totalWins + wn.totalCompleted;
  const milestones = [
    { id: 'first', label: 'First Pause', unlocked: totalDailies >= 1 },
    { id: 'week', label: '7-Day Calm', unlocked: combined.best >= 7 },
    { id: 'hive', label: 'Word Weaver', unlocked: wn.totalWordsFound >= 10 },
    { id: 'lines', label: '100 Lines', unlocked: bp.totalLinesCleared >= 100 },
    { id: 'sort', label: 'Color Sorter', unlocked: cs.totalCleared >= 3 },
    { id: 'ludo', label: 'Ludo Home', unlocked: ld.totalWinsVsAi >= 1 || ld.pvpGames >= 1 },
  ];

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
              Stats &amp; Settings
            </h2>
            <p className="sheet-subtitle" style={{ textAlign: 'left' }}>
              Offline on this device · v5.0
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

        {notice && <div className="stats-notice">{notice}</div>}

        <div className="stats-overview">
          <div className="stats-kpi">
            <span className="stats-kpi-val tabular">{combined.current}d</span>
            <span className="stats-kpi-lbl">
              Streak{combined.freezeActive ? ' (Freeze)' : ''}
            </span>
          </div>
          <div className="stats-kpi">
            <span className="stats-kpi-val tabular">{combined.best}d</span>
            <span className="stats-kpi-lbl">Best</span>
          </div>
          <div className="stats-kpi">
            <span className="stats-kpi-val tabular">
              {cw.totalSolved + su.totalSolved + ws.totalSolved + ng.totalSolved + wd.totalWins + wn.totalCompleted}
            </span>
            <span className="stats-kpi-lbl">Dailies</span>
          </div>
        </div>

        {/* 28-Day Streak Heatmap */}
        <div className="heatmap-card" aria-label="Last 28 days activity heatmap">
          <div className="heatmap-header">
            <span>Last 28 days</span>
            {combined.freezeActive && (
              <span className="freeze-pill">
                <Shield size={11} /> Streak freeze active
              </span>
            )}
          </div>
          <div className="heatmap-grid">
            {heatmapDays.map((day) => {
              const level = Math.min(4, day.count);
              return (
                <span
                  key={day.dateKey}
                  className={`hm-cell hm-${level} ${day.dateKey === todayKey ? 'today' : ''}`}
                  title={`${day.dateKey}: ${day.count} daily done`}
                />
              );
            })}
          </div>
        </div>

        {/* Sound Theme Picker */}
        <div className="stats-pref-card">
          <div className="stats-pref-row">
            <span className="stats-pref-label">
              <Volume2 size={14} aria-hidden="true" />
              Audio Theme
            </span>
            <div className="audio-theme-pills" role="radiogroup" aria-label="Audio theme">
              {AUDIO_THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  id={`btn-audio-theme-${t.id}`}
                  aria-checked={activeAudioTheme === t.id}
                  className={`audio-pill ${activeAudioTheme === t.id ? 'active' : ''}`}
                  onClick={() => handleAudioTheme(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          <div className="stats-pref-row">
            <span className="stats-pref-label">
              <Volume2 size={14} aria-hidden="true" />
              Volume
            </span>
            <div className="audio-theme-pills" role="radiogroup" aria-label="Audio volume">
              {AUDIO_VOLUMES.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  role="radio"
                  id={`btn-audio-vol-${v.id}`}
                  aria-checked={activeAudioVolume === v.id}
                  className={`audio-pill ${activeAudioVolume === v.id ? 'active' : ''}`}
                  onClick={() => handleAudioVolume(v.id)}
                >
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div className="stats-pref-row">
            <span className="stats-pref-label">
              <Sparkles size={14} aria-hidden="true" />
              Reduce Motion
            </span>
            <button
              type="button"
              id="btn-toggle-reduce-motion"
              className={`mini-action-btn ${settings.reduceMotion ? 'active' : ''}`}
              onClick={() => {
                onUpdateSettings({ reduceMotion: !settings.reduceMotion });
                feedback('toggle', 'light');
              }}
            >
              {settings.reduceMotion ? 'On' : 'Off'}
            </button>
          </div>

          <div className="stats-pref-row">
            <span className="stats-pref-label">
              <Bell size={14} aria-hidden="true" />
              Daily Reminder
            </span>
            <div className="reminder-controls">
              {settings.reminderEnabled && (
                <input
                  type="time"
                  id="input-reminder-time"
                  className="reminder-time-input"
                  value={settings.reminderTime ?? '20:00'}
                  onChange={(e) => void handleReminderTimeChange(e.target.value)}
                  aria-label="Daily reminder time"
                />
              )}
              <button
                type="button"
                id="btn-toggle-reminder"
                className={`mini-action-btn ${settings.reminderEnabled ? 'active' : ''}`}
                onClick={() => void handleReminderToggle()}
              >
                {settings.reminderEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </div>
        </div>

        {/* Quick Share + Preferences */}
        <div className="stats-toggles">
          <button type="button" id="btn-stats-share" className="mini-action-btn" onClick={() => void handleShare()}>
            <Share2 size={14} /> Share Today
          </button>
          <button
            type="button"
            id="btn-toggle-symbols"
            className={`mini-action-btn ${settings.colorblindSymbols !== false ? 'active' : ''}`}
            onClick={() => {
              onUpdateSettings({ colorblindSymbols: settings.colorblindSymbols === false });
              feedback('toggle', 'light');
            }}
          >
            Bubble Shapes: {settings.colorblindSymbols !== false ? 'On' : 'Off'}
          </button>
        </div>

        <div className="milestones-card" aria-label="Gentle milestones">
          <div className="heatmap-header">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Award size={14} aria-hidden="true" /> Gentle Milestones
            </span>
            <span className="tabular">{milestones.filter((m) => m.unlocked).length}/{milestones.length}</span>
          </div>
          <div className="milestones-grid">
            {milestones.map((m) => (
              <span key={m.id} className={`milestone-chip ${m.unlocked ? 'unlocked' : ''}`}>
                {m.label}
              </span>
            ))}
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
            <span className="stats-game">Nonogram</span>
            <span className="stats-detail tabular">
              {ng.totalSolved} solved · 5×5 {fmtTime(ng.bestTimes[5])} · 10×10 {fmtTime(ng.bestTimes[10])}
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
              4×4 Best {g2.bestScore} · 5×5 {g2.bestScore5x5 ?? 0} · Peak {g2.highestTile || '—'}
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Minesweeper</span>
            <span className="stats-detail tabular">
              {ms.totalWins} wins · 8×8 {fmtTime(ms.bestTimes.easy)} · 8×10 {fmtTime(ms.bestTimes.medium)}
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Memory Match</span>
            <span className="stats-detail tabular">
              {mm.totalWins} wins · 4×4 {mm.bestMoves[16] ?? '—'}m · 4×5 {mm.bestMoves[20] ?? '—'}m
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Solitaire</span>
            <span className="stats-detail tabular">
              {sol.totalWins} wins · Best {sol.bestScore} · {fmtTime(sol.bestTimeSeconds)}
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Copter</span>
            <span className="stats-detail tabular">
              Best {cp.bestScore}m · {cp.totalFlights} flights
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Wordie</span>
            <span className="stats-detail tabular">
              {wd.totalWins}/{wd.totalPlayed} wins · {getActiveStreak(wd, todayKey)}d streak
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Dots &amp; Boxes</span>
            <span className="stats-detail tabular">
              {db.totalWins} AI wins · {db.totalGames} matches
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Easter Egg</span>
            <span className="stats-detail tabular">
              Best {ec.bestScore} · Lv {ec.bestLevel} · {ec.totalCaught} caught
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Word Nest</span>
            <span className="stats-detail tabular">
              Best {wn.bestScore} pts · {wn.totalWordsFound} words · {getActiveStreak(wn, todayKey)}d
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Color Sort</span>
            <span className="stats-detail tabular">
              Best Lv {cs.bestLevel} · {cs.totalCleared} cleared
            </span>
          </div>
          <div className="stats-row">
            <span className="stats-game">Ludo</span>
            <span className="stats-detail tabular">
              {ld.totalWinsVsAi} AI wins · {ld.totalGames} matches
            </span>
          </div>
        </div>

        {/* Backup / Restore JSON */}
        <div className="stats-backup-row">
          <button type="button" id="btn-export-data" className="btn btn-ghost" style={{ flex: 1 }} onClick={handleExport}>
            <Download size={15} /> Export JSON
          </button>
          <button
            type="button"
            id="btn-import-data"
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={15} /> Import JSON
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            style={{ display: 'none' }}
            onChange={(e) => void handleImportFile(e)}
          />
        </div>

        <div className="stats-links">
          <a href="./privacy.html" className="stats-link">Privacy Policy</a>
          <span aria-hidden="true">·</span>
          <a
            href="https://github.com/techbuzzs/PauseGrid"
            target="_blank"
            rel="noopener noreferrer"
            className="stats-link"
          >
            Source &amp; Support
          </a>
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
