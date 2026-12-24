import { CheckCircle2, Clock } from 'lucide-react';
import { useState } from 'react';
import { CROSSWORD_PUZZLES, getDailyCrossword } from '../lib/crossword';
import { formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import { loadCrosswordProgress } from '../lib/storage';
import type { AppSettings, PuzzleDifficulty } from '../types/game';
import { TopBar } from './TopBar';

interface CrosswordArchiveProps {
  todayKey: string;
  settings: AppSettings;
  onBack: () => void;
  onSelectPuzzle: (puzzleId: string, isDaily: boolean) => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function CrosswordArchive({
  todayKey,
  settings,
  onBack,
  onSelectPuzzle,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: CrosswordArchiveProps) {
  const [filter, setFilter] = useState<'All' | PuzzleDifficulty>('All');
  const daily = getDailyCrossword(todayKey);

  const solvedCount = CROSSWORD_PUZZLES.filter((p) => loadCrosswordProgress(p.id)?.completed).length;
  const filtered = filter === 'All' ? CROSSWORD_PUZZLES : CROSSWORD_PUZZLES.filter((p) => p.difficulty === filter);

  return (
    <>
      <TopBar
        title="Crossword Archive"
        subtitle={`${solvedCount} of ${CROSSWORD_PUZZLES.length} solved`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="archive-scroll">
        <div className="filter-pills" role="tablist" aria-label="Filter puzzles by difficulty">
          {(['All', 'Easy', 'Medium', 'Hard'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={filter === tab}
              className={`filter-pill ${filter === tab ? 'active' : ''}`}
              onClick={() => {
                feedback('tap', 'light');
                setFilter(tab);
              }}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="archive-grid">
          {filtered.map((puzzle) => {
            const prog = loadCrosswordProgress(puzzle.id);
            const isToday = puzzle.id === daily.id;
            const started = Boolean(prog && !prog.completed && prog.entries.flat().some(Boolean));
            return (
              <button
                key={puzzle.id}
                type="button"
                id={`archive-item-${puzzle.id}`}
                className={`archive-card ${prog?.completed ? 'solved' : ''}`}
                onClick={() => {
                  feedback('tap', 'light');
                  onSelectPuzzle(puzzle.id, isToday);
                }}
              >
                <div className="archive-card-top">
                  <span className="archive-num tabular">
                    #{String(puzzle.index).padStart(2, '0')}
                    {isToday ? ' · TODAY' : ''}
                  </span>
                  {prog?.completed ? (
                    <CheckCircle2 size={16} color="var(--sage)" />
                  ) : started ? (
                    <Clock size={15} color="var(--amber)" />
                  ) : null}
                </div>
                <div className="archive-title">{puzzle.title}</div>
                <div className="archive-meta">
                  <span>{puzzle.difficulty}</span>
                  <span className="tabular">
                    {prog?.completed
                      ? formatDuration(prog.elapsedSeconds)
                      : started
                        ? formatDuration(prog!.elapsedSeconds)
                        : 'Play'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </>
  );
}
