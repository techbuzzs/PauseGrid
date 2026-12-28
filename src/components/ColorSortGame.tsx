import { Grid, Plus, RotateCcw, Trophy, Undo2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  COLOR_SORT_PALETTE,
  TUBE_CAPACITY,
  addEmptyTube,
  applyPour,
  cloneTubes,
  generateColorSortLevel,
  isColorSortSolved,
  isTubeComplete,
} from '../lib/colorSort';
import { feedback } from '../lib/feedback';
import {
  loadColorSortProgress,
  loadColorSortStats,
  recordColorSortClear,
  saveColorSortProgress,
} from '../lib/storage';
import type { AppSettings, ColorSortColorId, ColorSortProgress } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { HowToPlaySheet } from './HowToPlaySheet';
import { TopBar } from './TopBar';

interface ColorSortGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

function loadInitial(levelFallback = 1): ColorSortProgress {
  const saved = loadColorSortProgress();
  if (saved && Array.isArray(saved.tubes) && saved.tubes.length >= 3) {
    return saved;
  }
  const gen = generateColorSortLevel(levelFallback);
  return {
    level: levelFallback,
    tubes: gen.tubes,
    capacity: gen.capacity,
    moves: 0,
    history: [],
    extraTubeUsed: false,
    won: false,
  };
}

export function ColorSortGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: ColorSortGameProps) {
  const [initial] = useState<ColorSortProgress>(() => loadInitial(1));
  const [level, setLevel] = useState(initial.level);
  const [tubes, setTubes] = useState<ColorSortColorId[][]>(initial.tubes);
  const [moves, setMoves] = useState(initial.moves);
  const [history, setHistory] = useState<ColorSortColorId[][][]>(initial.history);
  const [extraTubeUsed, setExtraTubeUsed] = useState(initial.extraTubeUsed);
  const [won, setWon] = useState(initial.won);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [showHelp, setShowHelp] = useState(false);
  const [showLevels, setShowLevels] = useState(false);
  const [pouring, setPouring] = useState<{ from: number; to: number } | null>(null);
  const [stats, setStats] = useState(() => loadColorSortStats());

  const showSymbols = settings.colorblindSymbols !== false;

  useEffect(() => {
    saveColorSortProgress({
      level,
      tubes,
      capacity: TUBE_CAPACITY,
      moves,
      history,
      extraTubeUsed,
      won,
    });
  }, [level, tubes, moves, history, extraTubeUsed, won]);

  const handleTubeClick = (idx: number) => {
    if (won) return;
    if (selectedIdx === null) {
      if (tubes[idx].length === 0) return;
      feedback('tap', 'light');
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      feedback('tap', 'light');
      setSelectedIdx(null);
      return;
    }

    const res = applyPour(tubes, selectedIdx, idx, TUBE_CAPACITY);
    if (!res) {
      if (tubes[idx].length > 0) {
        feedback('tap', 'light');
        setSelectedIdx(idx);
      } else {
        feedback('check-bad', 'light');
        setSelectedIdx(null);
      }
      return;
    }

    setHistory((prev) => [...prev.slice(-24), cloneTubes(tubes)]);
    if (!settings.reduceMotion) {
      setPouring({ from: selectedIdx, to: idx });
      window.setTimeout(() => setPouring(null), 260);
    }
    setTubes(res.nextTubes);
    const nextMoves = moves + 1;
    setMoves(nextMoves);
    setSelectedIdx(null);

    if (isColorSortSolved(res.nextTubes, TUBE_CAPACITY)) {
      setWon(true);
      feedback('win', 'success');
      setStats(recordColorSortClear(level, nextMoves));
    } else if (isTubeComplete(res.nextTubes[idx], TUBE_CAPACITY)) {
      feedback('check-ok', 'medium');
    } else {
      feedback('key', 'light');
    }
  };

  const handleUndo = () => {
    if (history.length === 0 || won) return;
    const prev = history[history.length - 1];
    setTubes(prev);
    setHistory((h) => h.slice(0, -1));
    setMoves((m) => Math.max(0, m - 1));
    setSelectedIdx(null);
    feedback('undo', 'light');
  };

  const handleExtraTube = () => {
    if (extraTubeUsed || won) return;
    setHistory((prev) => [...prev.slice(-24), cloneTubes(tubes)]);
    setTubes((prev) => addEmptyTube(prev));
    setExtraTubeUsed(true);
    setSelectedIdx(null);
    feedback('toggle', 'light');
  };

  const startLevel = (nextLevel: number) => {
    const gen = generateColorSortLevel(nextLevel);
    setLevel(nextLevel);
    setTubes(gen.tubes);
    setMoves(0);
    setHistory([]);
    setExtraTubeUsed(false);
    setWon(false);
    setSelectedIdx(null);
    setShowLevels(false);
    setPouring(null);
    feedback('toggle', 'light');
  };

  return (
    <>
      <TopBar
        title="Color Sort"
        subtitle={`Level ${level}`}
        onBack={onBack}
        onHelp={() => setShowHelp(true)}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="cs-body">
        <div className="bp-score-strip">
          <div className="bp-score-box">
            <span className="bp-score-label">Level</span>
            <span className="bp-score-value tabular" id="cs-level">{level}</span>
          </div>
          <div className="bp-score-box center">
            <span className="bp-score-label">Moves</span>
            <span className="bp-score-value tabular" id="cs-moves">{moves}</span>
          </div>
          <div className="bp-score-box right">
            <span className="bp-score-label"><Trophy size={11} /> Best Lv</span>
            <span className="bp-score-value tabular" id="cs-best">{stats.bestLevel}</span>
          </div>
        </div>

        <div className="cs-board" role="group" aria-label="Color Sort tubes">
          {tubes.map((tube, idx) => {
            const isSelected = selectedIdx === idx;
            const complete = isTubeComplete(tube, TUBE_CAPACITY);
            return (
              <button
                key={idx}
                type="button"
                id={`cs-tube-${idx}`}
                className={`cs-tube ${isSelected ? 'selected' : ''} ${complete ? 'complete' : ''} ${pouring?.from === idx ? 'pouring-from' : ''} ${pouring?.to === idx ? 'pouring-to' : ''}`}
                onClick={() => handleTubeClick(idx)}
                aria-label={`Tube ${idx + 1}, ${tube.length} of ${TUBE_CAPACITY} filled${complete ? ', complete' : ''}`}
              >
                <div className="cs-tube-inner">
                  {Array.from({ length: TUBE_CAPACITY }, (_, slot) => {
                    const colorId = tube[slot];
                    if (colorId === undefined) {
                      return <div key={slot} className="cs-layer empty" />;
                    }
                    const sw = COLOR_SORT_PALETTE[colorId];
                    const bg = settings.theme === 'dark' ? sw.dark : sw.light;
                    return (
                      <div
                        key={slot}
                        className="cs-layer filled"
                        style={{ backgroundColor: bg }}
                        title={sw.name}
                      >
                        {showSymbols && <span className="cs-sym">{sw.symbol}</span>}
                      </div>
                    );
                  })}
                </div>
              </button>
            );
          })}
        </div>

        {showLevels && (
          <div className="cs-level-grid" aria-label="Color Sort level selector">
            {Array.from({ length: Math.max(20, stats.bestLevel + 2) }, (_, i) => i + 1).map((lv) => (
              <button
                key={lv}
                type="button"
                className={`cs-level-pill tabular ${lv === level ? 'active' : ''} ${lv < stats.bestLevel ? 'cleared' : ''}`}
                onClick={() => startLevel(lv)}
              >
                {lv}
              </button>
            ))}
          </div>
        )}

        <div className="cs-controls">
          <button
            type="button"
            id="btn-cs-levels"
            className={`su-tool-btn ${showLevels ? 'active' : ''}`}
            onClick={() => {
              feedback('toggle', 'light');
              setShowLevels((v) => !v);
            }}
          >
            <Grid size={18} />
            Levels
          </button>
          <button
            type="button"
            id="btn-cs-undo"
            className="su-tool-btn"
            onClick={handleUndo}
            disabled={history.length === 0 || won}
          >
            <Undo2 size={18} />
            Undo
          </button>
          <button
            type="button"
            id="btn-cs-extra-tube"
            className="su-tool-btn"
            onClick={handleExtraTube}
            disabled={extraTubeUsed || won}
          >
            <Plus size={18} />
            +Tube
          </button>
          <button
            type="button"
            id="btn-cs-restart"
            className="su-tool-btn"
            onClick={() => startLevel(level)}
          >
            <RotateCcw size={18} />
            Reset
          </button>
        </div>
      </div>

      {showHelp && <HowToPlaySheet gameId="color-sort" onClose={() => setShowHelp(false)} />}

      {won && (
        <CompletionSheet
          title={`Level ${level} sorted!`}
          subtitle={`Cleared calmly in ${moves} moves`}
          elapsedSeconds={0}
          streak={stats.totalCleared}
          thirdStatLabel="Best Lv"
          thirdStatValue={String(stats.bestLevel)}
          primaryLabel={`Level ${level + 1}`}
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Moves', firstValue: String(moves), second: 'Cleared' }}
          onPrimary={() => startLevel(level + 1)}
          onSecondary={onBack}
          accent="slate"
        />
      )}
    </>
  );
}
