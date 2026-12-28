import { Capacitor } from '@capacitor/core';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpContext } from './components/HelpContext';
import { HomeHub } from './components/HomeHub';
import { HowToPlaySheet } from './components/HowToPlaySheet';
import { PwaUpdateToast } from './components/PwaUpdateToast';

const BlockPuzzleGame = lazy(() => import('./components/BlockPuzzleGame').then((m) => ({ default: m.BlockPuzzleGame })));
const BubbleShooterGame = lazy(() => import('./components/BubbleShooterGame').then((m) => ({ default: m.BubbleShooterGame })));
const ColorSortGame = lazy(() => import('./components/ColorSortGame').then((m) => ({ default: m.ColorSortGame })));
const CopterGame = lazy(() => import('./components/CopterGame').then((m) => ({ default: m.CopterGame })));
const CrosswordArchive = lazy(() => import('./components/CrosswordArchive').then((m) => ({ default: m.CrosswordArchive })));
const CrosswordGame = lazy(() => import('./components/CrosswordGame').then((m) => ({ default: m.CrosswordGame })));
const DotsBoxesGame = lazy(() => import('./components/DotsBoxesGame').then((m) => ({ default: m.DotsBoxesGame })));
const EggCatchGame = lazy(() => import('./components/EggCatchGame').then((m) => ({ default: m.EggCatchGame })));
const Game2048 = lazy(() => import('./components/Game2048').then((m) => ({ default: m.Game2048 })));
const LudoGame = lazy(() => import('./components/LudoGame').then((m) => ({ default: m.LudoGame })));
const MemoryMatchGame = lazy(() => import('./components/MemoryMatchGame').then((m) => ({ default: m.MemoryMatchGame })));
const MinesweeperGame = lazy(() => import('./components/MinesweeperGame').then((m) => ({ default: m.MinesweeperGame })));
const NonogramGame = lazy(() => import('./components/NonogramGame').then((m) => ({ default: m.NonogramGame })));
const SolitaireGame = lazy(() => import('./components/SolitaireGame').then((m) => ({ default: m.SolitaireGame })));
const SudokuGame = lazy(() => import('./components/SudokuGame').then((m) => ({ default: m.SudokuGame })));
const WordSearchArchive = lazy(() => import('./components/WordSearchArchive').then((m) => ({ default: m.WordSearchArchive })));
const WordSearchGame = lazy(() => import('./components/WordSearchGame').then((m) => ({ default: m.WordSearchGame })));
const WordNestGame = lazy(() => import('./components/WordNestGame').then((m) => ({ default: m.WordNestGame })));
const WordieGame = lazy(() => import('./components/WordieGame').then((m) => ({ default: m.WordieGame })));
import { useSettings } from './hooks/useSettings';
import { getDailyCrossword } from './lib/crossword';
import { getTodayKey } from './lib/date';
import { feedback } from './lib/feedback';
import { GAME_GUIDES, type GameGuideId } from './lib/guides';
import { syncDailyReminder } from './lib/reminders';
import type { Screen } from './types/game';

export default function App() {
  const { settings, toggleTheme, toggleAudio, toggleHaptics, updateSettings } = useSettings();
  const [screen, setScreen] = useState<Screen>({ view: 'home' });
  const [showGuide, setShowGuide] = useState<GameGuideId | null>(null);
  const todayKey = useMemo(() => getTodayKey(), []);
  const dailyCrossword = useMemo(() => getDailyCrossword(todayKey), [todayKey]);
  const handlingPopRef = useRef(false);

  useEffect(() => {
    if (Capacitor.isNativePlatform() && settings.reminderEnabled) {
      void syncDailyReminder(true, settings.reminderTime ?? '20:00');
    }
    // Only re-sync once on launch if already enabled on native Android
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const navigate = useCallback((next: Screen) => {
    setShowGuide(null);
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
    setShowGuide(null);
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
    const onPopState = (event: PopStateEvent) => {
      handlingPopRef.current = true;
      const state = event.state as { pausegridView?: string; pausegridModal?: string } | null;
      if (state?.pausegridView && !state?.pausegridModal) {
        setShowGuide(null);
      } else {
        setShowGuide(null);
        setScreen({ view: 'home' });
      }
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

  const activeGuideId =
    screen.view in GAME_GUIDES ? (screen.view as GameGuideId) : null;

  const openHelp = useMemo(() => {
    if (!activeGuideId) return null;
    return () => {
      feedback('tap', 'light');
      setShowGuide(activeGuideId);
      try {
        window.history.pushState({ pausegridView: activeGuideId, pausegridModal: 'guide' }, '');
      } catch {
        // Ignore restricted history contexts
      }
    };
  }, [activeGuideId]);

  const closeGuide = useCallback(() => {
    setShowGuide(null);
    if (window.history.state?.pausegridModal === 'guide') {
      try {
        window.history.back();
      } catch {
        // Ignore
      }
    }
  }, []);

  const isGameLocked =
    screen.view === 'crossword' ||
    screen.view === 'sudoku' ||
    screen.view === 'block-puzzle' ||
    screen.view === 'bubble-shooter' ||
    screen.view === '2048' ||
    screen.view === 'word-search' ||
    screen.view === 'nonogram' ||
    screen.view === 'minesweeper' ||
    screen.view === 'memory-match' ||
    screen.view === 'solitaire' ||
    screen.view === 'copter' ||
    screen.view === 'wordie' ||
    screen.view === 'dots-boxes' ||
    screen.view === 'egg-catch' ||
    screen.view === 'word-nest' ||
    screen.view === 'color-sort' ||
    screen.view === 'ludo';

  return (
    <HelpContext.Provider value={openHelp}>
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

        <Suspense fallback={<div className="lazy-fallback">Loading…</div>}>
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

        {screen.view === 'memory-match' && (
          <MemoryMatchGame
            initialSize={screen.size ?? 16}
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'solitaire' && (
          <SolitaireGame
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'copter' && (
          <CopterGame
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'wordie' && (
          <WordieGame
            todayKey={screen.dateKey ?? todayKey}
            initialMode={screen.mode ?? 'daily'}
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'dots-boxes' && (
          <DotsBoxesGame
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'egg-catch' && (
          <EggCatchGame
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'word-nest' && (
          <WordNestGame
            todayKey={screen.dateKey ?? todayKey}
            initialMode={screen.mode ?? 'daily'}
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'color-sort' && (
          <ColorSortGame
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        {screen.view === 'ludo' && (
          <LudoGame
            settings={settings}
            onBack={goHome}
            onToggleTheme={toggleTheme}
            onToggleAudio={toggleAudio}
            onToggleHaptics={toggleHaptics}
          />
        )}

        </Suspense>

        {showGuide && <HowToPlaySheet gameId={showGuide} onClose={closeGuide} />}
      </div>
    </HelpContext.Provider>
  );
}
