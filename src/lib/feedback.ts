import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';

type SoundKind = 'tap' | 'key' | 'erase' | 'toggle' | 'check-ok' | 'check-bad' | 'win' | 'undo';

let audioCtx: AudioContext | null = null;
let audioEnabled = true;
let hapticsEnabled = true;

export function configureFeedback(audio: boolean, haptics: boolean) {
  audioEnabled = audio;
  hapticsEnabled = haptics;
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
  gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.01);
}

export function playSound(kind: SoundKind) {
  if (!audioEnabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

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
