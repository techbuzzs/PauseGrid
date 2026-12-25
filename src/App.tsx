import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BlockPuzzleGame } from './components/BlockPuzzleGame';
import { BubbleShooterGame } from './components/BubbleShooterGame';
import { CrosswordArchive } from './components/CrosswordArchive';
import { CrosswordGame } from './components/CrosswordGame';
import { Game2048 } from './components/Game2048';
import { HomeHub } from './components/HomeHub';
import { MinesweeperGame } from './components/MinesweeperGame';
import { NonogramGame } from './components/NonogramGame';
import { PwaUpdateToast } from './components/PwaUpdateToast';
import { SudokuGame } from './components/SudokuGame';
import { WordSearchArchive } from './components/WordSearchArchive';
import { WordSearchGame } from './components/WordSearchGame';
import { useSettings } from './hooks/useSettings';
import { getDailyCrossword } from './lib/crossword';
import { getTodayKey } from './lib/date';
import type { Screen } from './types/game';

export default function App() {
  const { settings, toggleTheme, toggleAudio, toggleHaptics, updateSettings } = useSettings();
  const [screen, setScreen] = useState<Screen>({ view: 'home' });
  const todayKey = useMemo(() => getTodayKey(), []);
  const dailyCrossword = useMemo(() => getDailyCrossword(todayKey), [todayKey]);
  const handlingPopRef = useRef(false);

  const navigate = useCallback((next: Screen) => {
    setScreen(next);
    if (!handlingPopRef.current && next.view !== 'home') {
      try {
        window.history.pushState({ pausegridView: next.view }, '');
      } catch {
        // Ignore restricted history contexts
      }
    }
  }, []);

  const goHome = useCallback(() => {
    setScreen({ view: 'home' });
    if (window.history.state?.pausegridView) {
      try {
        window.history.back();
      } catch {
        // Ignore
      }
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      handlingPopRef.current = true;
      setScreen({ view: 'home' });
      window.setTimeout(() => {
        handlingPopRef.current = false;
      }, 0);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [screen.view]);

  const isGameLocked =
    screen.view === 'crossword' ||
    screen.view === 'sudoku' ||
    screen.view === 'block-puzzle' ||
    screen.view === 'bubble-shooter' ||
    screen.view === '2048' ||
    screen.view === 'word-search' ||
    screen.view === 'nonogram' ||
    screen.view === 'minesweeper';

  return (
    <div className={`app-shell ${isGameLocked ? 'game-locked' : ''}`}>
      <PwaUpdateToast />

      {screen.view === 'home' && (
        <HomeHub
          todayKey={todayKey}
          settings={settings}
          onNavigate={navigate}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
          onUpdateSettings={updateSettings}
        />
      )}

      {screen.view === 'crossword-archive' && (
        <CrosswordArchive
          todayKey={todayKey}
          settings={settings}
          onBack={goHome}
          onSelectPuzzle={(puzzleId, isDaily) =>
            navigate({ view: 'crossword', puzzleId, isDaily })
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
          onBack={goHome}
          onOpenArchive={() => navigate({ view: 'crossword-archive' })}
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
          onBack={goHome}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'block-puzzle' && (
        <BlockPuzzleGame
          settings={settings}
          onBack={goHome}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'bubble-shooter' && (
        <BubbleShooterGame
          settings={settings}
          onBack={goHome}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === '2048' && (
        <Game2048
          settings={settings}
          onBack={goHome}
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
          onBack={goHome}
          onOpenArchive={() => navigate({ view: 'word-search-archive' })}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'word-search-archive' && (
        <WordSearchArchive
          todayKey={todayKey}
          settings={settings}
          onBack={goHome}
          onSelectTheme={(themeId, isDaily) =>
            navigate({ view: 'word-search', themeId, isDaily })
          }
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'nonogram' && (
        <NonogramGame
          initialSize={screen.size ?? 5}
          dateKey={screen.dateKey ?? todayKey}
          settings={settings}
          onBack={goHome}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}

      {screen.view === 'minesweeper' && (
        <MinesweeperGame
          initialDifficulty={screen.difficulty ?? 'easy'}
          settings={settings}
          onBack={goHome}
          onToggleTheme={toggleTheme}
          onToggleAudio={toggleAudio}
          onToggleHaptics={toggleHaptics}
        />
      )}
    </div>
  );
}
