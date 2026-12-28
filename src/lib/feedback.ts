import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import type { AudioTheme, AudioVolume } from '../types/game';

type SoundKind = 'tap' | 'key' | 'erase' | 'toggle' | 'check-ok' | 'check-bad' | 'win' | 'undo';

let audioCtx: AudioContext | null = null;
let audioEnabled = true;
let hapticsEnabled = true;
let audioTheme: AudioTheme = 'soft';
let audioVolume: AudioVolume = 'full';

function getVolumeScale(): number {
  if (audioVolume === 'low') return 0.35;
  if (audioVolume === 'medium') return 0.65;
  return 1;
}

export function configureFeedback(
  audio: boolean,
  haptics: boolean,
  theme: AudioTheme = 'soft',
  volume: AudioVolume = 'full'
) {
  audioEnabled = audio;
  hapticsEnabled = haptics;
  audioTheme = theme;
  audioVolume = volume;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    try {
      audioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => undefined);
  }
  return audioCtx;
}

function playTone(
  ctx: AudioContext,
  freq: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
  startOffset = 0,
  endFreq?: number
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak * getVolumeScale()), now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.015);
}

export function playSound(kind: SoundKind) {
  if (!audioEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  if (audioTheme === 'wood') {
    switch (kind) {
      case 'tap':
        playTone(ctx, 310, 0.035, 0.055, 'triangle', 0, 170);
        break;
      case 'key':
        playTone(ctx, 390, 0.038, 0.06, 'triangle', 0, 210);
        break;
      case 'erase':
        playTone(ctx, 220, 0.045, 0.05, 'sine', 0, 125);
        break;
      case 'toggle':
        playTone(ctx, 280, 0.04, 0.048, 'triangle', 0, 340);
        break;
      case 'undo':
        playTone(ctx, 290, 0.045, 0.045, 'triangle', 0, 180);
        break;
      case 'check-ok':
        playTone(ctx, 392, 0.075, 0.055, 'triangle', 0, 320);
        playTone(ctx, 523.25, 0.095, 0.058, 'triangle', 0.065, 420);
        break;
      case 'check-bad':
        playTone(ctx, 195, 0.09, 0.055, 'triangle', 0, 145);
        playTone(ctx, 165, 0.1, 0.05, 'triangle', 0.075, 120);
        break;
      case 'win':
        playTone(ctx, 392, 0.12, 0.06, 'triangle', 0, 380);
        playTone(ctx, 493.88, 0.12, 0.06, 'triangle', 0.085, 480);
        playTone(ctx, 587.33, 0.14, 0.06, 'triangle', 0.17, 575);
        playTone(ctx, 783.99, 0.28, 0.06, 'sine', 0.26);
        break;
    }
    return;
  }

  if (audioTheme === 'marimba') {
    const playBar = (freq: number, dur: number, peak: number, offset = 0) => {
      playTone(ctx, freq, dur, peak, 'sine', offset);
      playTone(ctx, freq * 2, dur * 0.42, peak * 0.24, 'sine', offset);
    };
    switch (kind) {
      case 'tap':
        playBar(440, 0.085, 0.042);
        break;
      case 'key':
        playBar(587.33, 0.095, 0.045);
        break;
      case 'erase':
        playBar(329.63, 0.09, 0.036);
        break;
      case 'toggle':
        playBar(493.88, 0.09, 0.04);
        break;
      case 'undo':
        playBar(392, 0.1, 0.038);
        break;
      case 'check-ok':
        playBar(523.25, 0.14, 0.048, 0);
        playBar(659.25, 0.2, 0.048, 0.075);
        break;
      case 'check-bad':
        playBar(277.18, 0.14, 0.042, 0);
        playBar(246.94, 0.16, 0.04, 0.085);
        break;
      case 'win':
        playBar(523.25, 0.2, 0.052, 0);
        playBar(659.25, 0.22, 0.052, 0.09);
        playBar(783.99, 0.24, 0.052, 0.18);
        playBar(1046.5, 0.42, 0.05, 0.28);
        break;
    }
    return;
  }

  switch (kind) {
    case 'tap':
      playTone(ctx, 520, 0.04, 0.035, 'sine', 0, 460);
      break;
    case 'key':
      playTone(ctx, 640, 0.045, 0.04, 'triangle', 0, 560);
      break;
    case 'erase':
      playTone(ctx, 320, 0.055, 0.035, 'sine', 0, 210);
      break;
    case 'toggle':
      playTone(ctx, 440, 0.05, 0.03, 'sine', 0, 580);
      break;
    case 'undo':
      playTone(ctx, 420, 0.06, 0.03, 'sine', 0, 310);
      break;
    case 'check-ok':
      playTone(ctx, 523.25, 0.1, 0.045, 'sine', 0);
      playTone(ctx, 659.25, 0.14, 0.045, 'sine', 0.065);
      break;
    case 'check-bad':
      playTone(ctx, 250, 0.11, 0.04, 'triangle', 0, 210);
      playTone(ctx, 210, 0.13, 0.035, 'triangle', 0.08, 185);
      break;
    case 'win':
      playTone(ctx, 523.25, 0.16, 0.055, 'sine', 0);
      playTone(ctx, 659.25, 0.16, 0.05, 'sine', 0.09);
      playTone(ctx, 783.99, 0.2, 0.055, 'sine', 0.18);
      playTone(ctx, 1046.5, 0.38, 0.05, 'sine', 0.28);
      break;
  }
}

export function triggerHaptic(kind: 'light' | 'medium' | 'success' | 'warning' = 'light') {
  if (!hapticsEnabled) return;

  if (Capacitor.isNativePlatform()) {
    if (kind === 'success') {
      void Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
    } else if (kind === 'warning') {
      void Haptics.notification({ type: NotificationType.Warning }).catch(() => undefined);
    } else if (kind === 'medium') {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => undefined);
    } else {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
    }
    return;
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      const pattern =
        kind === 'success' ? [14, 30, 18] : kind === 'warning' ? [22, 24, 16] : kind === 'medium' ? 14 : 7;
      navigator.vibrate(pattern);
    } catch {
      // Ignore unsupported vibrate calls
    }
  }
}

export function feedback(kind: SoundKind, haptic: 'light' | 'medium' | 'success' | 'warning' = 'light') {
  playSound(kind);
  triggerHaptic(haptic);
}
