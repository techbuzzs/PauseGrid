import { CheckCircle2, Clock } from 'lucide-react';
import { formatDuration } from '../lib/date';
import { feedback } from '../lib/feedback';
import { loadWordSearchProgress } from '../lib/storage';
import { WORD_SEARCH_THEMES, getDailyWordSearchTheme } from '../lib/wordSearch';
import type { AppSettings } from '../types/game';
import { TopBar } from './TopBar';

interface WordSearchArchiveProps {
  todayKey: string;
  settings: AppSettings;
  onBack: () => void;
  onSelectTheme: (themeId: string, isDaily: boolean) => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

export function WordSearchArchive({
  todayKey,
  settings,
  onBack,
  onSelectTheme,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: WordSearchArchiveProps) {
  const daily = getDailyWordSearchTheme(todayKey);
  const solvedCount = WORD_SEARCH_THEMES.filter((t) => {
    const key = t.id === daily.id ? `daily-${todayKey}` : `theme-${t.id}`;
    return loadWordSearchProgress(key)?.completed;
  }).length;

  return (
    <>
      <TopBar
        title="Word Search Themes"
        subtitle={`${solvedCount} of ${WORD_SEARCH_THEMES.length} solved`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="archive-scroll">
        <div className="archive-grid">
          {WORD_SEARCH_THEMES.map((theme, idx) => {
            const isToday = theme.id === daily.id;
            const key = isToday ? `daily-${todayKey}` : `theme-${theme.id}`;
            const prog = loadWordSearchProgress(key);
            const started = Boolean(prog && !prog.completed && prog.foundWords.length > 0);
            return (
              <button
                key={theme.id}
                type="button"
                id={`ws-archive-${theme.id}`}
                className={`archive-card ${prog?.completed ? 'solved' : ''}`}
                onClick={() => {
                  feedback('tap', 'light');
                  onSelectTheme(theme.id, isToday);
                }}
              >
                <div className="archive-card-top">
                  <span className="archive-num tabular">
                    #{String(idx + 1).padStart(2, '0')}
                    {isToday ? ' · TODAY' : ''}
                  </span>
                  {prog?.completed ? (
                    <CheckCircle2 size={16} color="var(--sage)" />
                  ) : started ? (
                    <Clock size={15} color="var(--amber)" />
                  ) : null}
                </div>
                <div className="archive-title">{theme.title}</div>
                <div className="archive-meta">
                  <span>{theme.words.length} words</span>
                  <span className="tabular">
                    {prog?.completed
                      ? formatDuration(prog.elapsedSeconds)
                      : started
                        ? `${prog!.foundWords.length}/${theme.words.length}`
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
