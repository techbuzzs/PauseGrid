import { Capacitor } from '@capacitor/core';
import { StatusBar, Style } from '@capacitor/status-bar';
import { useCallback, useEffect, useState } from 'react';
import { configureFeedback, feedback } from '../lib/feedback';
import { loadSettings, saveSettings } from '../lib/storage';
import type { AppSettings } from '../types/game';

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  useEffect(() => {
    saveSettings(settings);
    configureFeedback(settings.audioEnabled, settings.hapticsEnabled, settings.audioTheme ?? 'soft', settings.audioVolume ?? 'full');

    const root = document.documentElement;
    root.setAttribute('data-theme', settings.theme);
    root.setAttribute('data-reduced-motion', settings.reduceMotion ? 'true' : 'false');

    const themeColor = settings.theme === 'dark' ? '#121715' : '#F6F3EC';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', themeColor);
    }

    if (Capacitor.isNativePlatform()) {
      void StatusBar.setStyle({
        style: settings.theme === 'dark' ? Style.Dark : Style.Light,
      }).catch(() => undefined);
      void StatusBar.setBackgroundColor({ color: themeColor }).catch(() => undefined);
    }
  }, [settings]);

  const toggleTheme = useCallback(() => {
    feedback('toggle', 'light');
    setSettings((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  }, []);

  const toggleAudio = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.audioEnabled;
      configureFeedback(next, prev.hapticsEnabled, prev.audioTheme ?? 'soft', prev.audioVolume ?? 'full');
      if (next) feedback('toggle', 'light');
      return { ...prev, audioEnabled: next };
    });
  }, []);

  const toggleHaptics = useCallback(() => {
    setSettings((prev) => {
      const next = !prev.hapticsEnabled;
      configureFeedback(prev.audioEnabled, next, prev.audioTheme ?? 'soft', prev.audioVolume ?? 'full');
      if (next) feedback('toggle', 'medium');
      return { ...prev, hapticsEnabled: next };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  return {
    settings,
    toggleTheme,
    toggleAudio,
    toggleHaptics,
    updateSettings,
  };
}
