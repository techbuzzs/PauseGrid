import { ChevronLeft, HelpCircle, Moon, Sun, Vibrate, Volume2, VolumeX } from 'lucide-react';
import { useContext, type ReactNode } from 'react';
import type { AppSettings } from '../types/game';
import { HelpContext } from './HelpContext';

interface TopBarProps {
  title?: string;
  subtitle?: string;
  onBack?: () => void;
  onHelp?: () => void;
  rightSlot?: ReactNode;
  settings: AppSettings;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
  variant?: 'home' | 'sub';
}

export function TopBar({
  title,
  subtitle,
  onBack,
  onHelp,
  rightSlot,
  settings,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
  variant = 'sub',
}: TopBarProps) {
  const contextHelp = useContext(HelpContext);
  const effectiveHelp = onHelp ?? contextHelp;

  if (variant === 'home') {
    return (
      <header className="top-bar top-bar-home">
        <div className="top-bar-left">
          <div className="brand-mark">
            <div className="brand-icon" aria-hidden="true">
              <span />
              <span />
              <span />
              <span />
            </div>
            <h1 className="brand-name">PauseGrid</h1>
          </div>
        </div>
        <div className="top-bar-right">
          {rightSlot}
          <button
            type="button"
            className="icon-btn bordered"
            id="btn-toggle-theme"
            onClick={onToggleTheme}
            aria-label={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            title={settings.theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </div>
      </header>
    );
  }

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <button
          type="button"
          className="icon-btn"
          id="btn-nav-back"
          onClick={onBack}
          aria-label="Back"
        >
          <ChevronLeft size={22} />
        </button>
      </div>
      <div className="top-bar-center">
        {title && <span className="top-bar-title">{title}</span>}
        {subtitle && <span className="top-bar-subtitle">{subtitle}</span>}
      </div>
      <div className="top-bar-right">
        {rightSlot}
        {effectiveHelp && (
          <button
            type="button"
            className="icon-btn"
            id="btn-top-help"
            onClick={effectiveHelp}
            aria-label="How to play"
            title="How to play"
          >
            <HelpCircle size={18} />
          </button>
        )}
        <button
          type="button"
          className={`icon-btn ${settings.audioEnabled ? '' : 'muted'}`}
          id="btn-top-audio"
          onClick={onToggleAudio}
          aria-label={settings.audioEnabled ? 'Mute sound effects' : 'Enable sound effects'}
          title={settings.audioEnabled ? 'Audio on' : 'Audio off'}
        >
          {settings.audioEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
        <button
          type="button"
          className={`icon-btn ${settings.hapticsEnabled ? 'active' : ''}`}
          id="btn-top-haptics"
          onClick={onToggleHaptics}
          aria-label={settings.hapticsEnabled ? 'Disable haptics' : 'Enable haptics'}
          title={settings.hapticsEnabled ? 'Haptics on' : 'Haptics off'}
        >
          <Vibrate size={18} />
        </button>
        <button
          type="button"
          className="icon-btn"
          id="btn-top-theme"
          onClick={onToggleTheme}
          aria-label={settings.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>
    </header>
  );
}
