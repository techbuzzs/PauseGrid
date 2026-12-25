import { useEffect, useMemo, useState } from 'react';
import { BlockPuzzleGame } from './components/BlockPuzzleGame';
import { BubbleShooterGame } from './components/BubbleShooterGame';
import { CrosswordArchive } from './components/CrosswordArchive';
import { CrosswordGame } from './components/CrosswordGame';
import { Game2048 } from './components/Game2048';
import { HomeHub } from './components/HomeHub';
import { SudokuGame } from './components/SudokuGame';
import { WordSearchGame } from './components/WordSearchGame';
import { useSettings } from './hooks/useSettings';
import { getDailyCrossword } from './lib/crossword';
import { getTodayKey } from './lib/date';
import type { Screen } from './types/game';

export default function App() {
  const { settings, toggleTheme, toggleAudio, toggleHaptics } = useSettings();
  const [screen, setScreen] = useState<Screen>({ view: 'home' });
  const todayKey = useMemo(() => getTodayKey(), []);
  const dailyCrossword = useMemo(() => getDailyCrossword(todayKey), [todayKey]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [screen.view]);

  const isGameLocked =
    screen.view === 'crossword' ||
    screen.view === 'sudoku' ||
    screen.view === 'block-puzzle' ||
    screen.view === 'bubble-shooter' ||
    screen.view === '2048' ||
    screen.view === 'word-search';

  return (
    <div className={`app-shell ${isGameLocked ? 'game-locked' : ''}`}>
      {screen.view === 'home' && (
        <HomeHub
          todayKey={todayKey}
          settings={settings}
          onNavigate={setScreen}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'crossword-archive' && (
        <CrosswordArchive
          todayKey={todayKey}
          settings={settings}
          onBack={() => setScreen({ view: 'home' })}
          onSelectPuzzle={(puzzleId, isDaily) =>
            setScreen({ view: 'crossword', puzzleId, isDaily })
          }
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'crossword' && (
        <CrosswordGame
          puzzleId={screen.puzzleId ?? dailyCrossword.id}
          isDaily={screen.isDaily ?? true}
          todayKey={todayKey}
          settings={settings}
          onBack={() => setScreen({ view: 'home' })}
          onOpenArchive={() => setScreen({ view: 'crossword-archive' })}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'sudoku' && (
        <SudokuGame
          initialDifficulty={screen.difficulty ?? 'easy'}
          dateKey={screen.dateKey ?? todayKey}
          settings={settings}
          onBack={() => setScreen({ view: 'home' })}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'block-puzzle' && (
        <BlockPuzzleGame
          settings={settings}
          onBack={() => setScreen({ view: 'home' })}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'bubble-shooter' && (
        <BubbleShooterGame
          settings={settings}
          onBack={() => setScreen({ view: 'home' })}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === '2048' && (
        <Game2048
          settings={settings}
          onBack={() => setScreen({ view: 'home' })}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'word-search' && (
        <WordSearchGame
          initialThemeId={screen.themeId}
          initialIsDaily={screen.isDaily ?? true}
          todayKey={todayKey}
          settings={settings}
          onBack={() => setScreen({ view: 'home' })}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}
    </div>
  );
}
