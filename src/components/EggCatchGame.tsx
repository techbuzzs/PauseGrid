import { Heart, RotateCcw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BASKET_HEIGHT,
  BASKET_WIDTH,
  BASKET_Y,
  EGG_HEIGHT,
  EGG_WIDTH,
  GROUND_Y,
  clampBasketX,
  createInitialEggCatchState,
  stepEggCatch,
  type EggCatchState,
  type EggKind,
} from '../lib/eggCatch';
import { feedback } from '../lib/feedback';
import { loadEggCatchStats, recordEggCatchResult } from '../lib/storage';
import type { AppSettings, EggCatchStats } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface EggCatchGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

function getEggPalette(kind: EggKind, isDark: boolean) {
  switch (kind) {
    case 'sage':
      return { base: isDark ? '#58A38B' : '#4E9A82', band: isDark ? '#DDF3EC' : '#F4FBF8' };
    case 'slate':
      return { base: isDark ? '#6EA3CE' : '#4E82AD', band: isDark ? '#E3EFF9' : '#F3F8FC' };
    case 'amber':
      return { base: isDark ? '#DF9E5B' : '#D58742', band: isDark ? '#FFF2E2' : '#FFF9F0' };
    case 'teal':
      return { base: isDark ? '#62B0B4' : '#4A9195', band: isDark ? '#E0F5F6' : '#F2FAFA' };
    case 'gold':
      return { base: isDark ? '#F0C25B' : '#E0AA3E', band: '#FFFDF2' };
  }
}

function drawEggScene(
  ctx: CanvasRenderingContext2D,
  sim: EggCatchState,
  isDark: boolean
) {
  const sky = isDark ? '#151C18' : '#F5F2EA';
  const meadow = isDark ? '#233229' : '#DDE8DD';
  const meadowLine = isDark ? '#497B65' : '#85AD95';
  const basketFill = isDark ? '#B9834D' : '#BA8047';
  const basketRim = isDark ? '#DFAA6F' : '#8E5B2B';

  ctx.clearRect(0, 0, EGG_WIDTH, EGG_HEIGHT);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, EGG_WIDTH, EGG_HEIGHT);

  // Soft meadow ground
  ctx.fillStyle = meadow;
  ctx.fillRect(0, GROUND_Y, EGG_WIDTH, EGG_HEIGHT - GROUND_Y);
  ctx.strokeStyle = meadowLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, GROUND_Y);
  ctx.lineTo(EGG_WIDTH, GROUND_Y);
  ctx.stroke();

  // Falling Easter eggs
  for (const egg of sim.eggs) {
    const pal = getEggPalette(egg.kind, isDark);
    ctx.save();
    ctx.translate(egg.x, egg.y);
    ctx.rotate(Math.sin(egg.wobblePhase) * 0.08);

    // Egg silhouette
    ctx.fillStyle = pal.base;
    ctx.beginPath();
    ctx.ellipse(0, 0, egg.radiusX, egg.radiusY, 0, 0, Math.PI * 2);
    ctx.fill();

    // Decorative stripe band
    ctx.fillStyle = pal.band;
    ctx.beginPath();
    ctx.ellipse(0, -1, egg.radiusX * 0.92, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dots
    ctx.beginPath();
    ctx.arc(-4.5, 6, 1.8, 0, Math.PI * 2);
    ctx.arc(0, 7.5, 1.8, 0, Math.PI * 2);
    ctx.arc(4.5, 6, 1.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Particles
  for (const p of sim.particles) {
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Woven Basket
  ctx.save();
  ctx.translate(sim.basketX, BASKET_Y);
  const bx = -BASKET_WIDTH / 2;

  // Basket body
  ctx.fillStyle = basketFill;
  ctx.strokeStyle = basketRim;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(bx + 3, 2);
  ctx.lineTo(bx + BASKET_WIDTH - 3, 2);
  ctx.lineTo(bx + BASKET_WIDTH - 10, BASKET_HEIGHT);
  ctx.lineTo(bx + 10, BASKET_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Basket rim
  ctx.fillStyle = basketRim;
  ctx.beginPath();
  ctx.roundRect(bx - 2, -2, BASKET_WIDTH + 4, 6, 3);
  ctx.fill();
  ctx.restore();

  // Level Up Banner
  if (sim.levelBannerTimer > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, sim.levelBannerTimer * 1.4);
    ctx.fillStyle = isDark ? 'rgba(26, 34, 30, 0.9)' : 'rgba(255, 255, 255, 0.92)';
    ctx.strokeStyle = isDark ? '#69B59D' : '#2A6B58';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(EGG_WIDTH / 2 - 68, 56, 136, 34, 999);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isDark ? '#ECE9E1' : '#1E2421';
    ctx.font = '700 14px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Level ${sim.level} · Faster!`, EGG_WIDTH / 2, 73);
    ctx.restore();
  }
}

export function EggCatchGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: EggCatchGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<EggCatchState>(createInitialEggCatchState());
  const keysRef = useRef<{ left: boolean; right: boolean }>({ left: false, right: false });

  const [hud, setHud] = useState({ score: 0, level: 1, lives: 3, status: 'ready' as EggCatchState['status'] });
  const [stats, setStats] = useState<EggCatchStats>(() => loadEggCatchStats());
  const [showOver, setShowOver] = useState(false);
  const isDark = settings.theme === 'dark';

  const resetGame = useCallback(() => {
    simRef.current = createInitialEggCatchState();
    setHud({ score: 0, level: 1, lives: 3, status: 'ready' });
    setShowOver(false);
    feedback('tap', 'light');
  }, []);

  const moveBasketToClientX = useCallback((clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    const localX = ((clientX - rect.left) / rect.width) * EGG_WIDTH;
    const sim = simRef.current;
    if (sim.status === 'gameover') return;
    simRef.current = {
      ...sim,
      status: 'playing',
      targetBasketX: clampBasketX(localX),
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keysRef.current.left = true;
        if (simRef.current.status === 'ready') {
          simRef.current = { ...simRef.current, status: 'playing' };
        }
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keysRef.current.right = true;
        if (simRef.current.status === 'ready') {
          simRef.current = { ...simRef.current, status: 'playing' };
        }
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keysRef.current.left = false;
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keysRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let overTimer: number | null = null;

    const loop = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      let cur = simRef.current;
      if (cur.status === 'playing') {
        const dir = (keysRef.current.right ? 1 : 0) - (keysRef.current.left ? 1 : 0);
        if (dir !== 0) {
          cur = {
            ...cur,
            targetBasketX: clampBasketX(cur.targetBasketX + dir * 340 * Math.min(0.05, dt)),
          };
        }
      }

      const { next, events } = stepEggCatch(cur, dt);
      simRef.current = next;

      if (
        next.score !== cur.score ||
        next.level !== cur.level ||
        next.lives !== cur.lives ||
        next.status !== cur.status
      ) {
        setHud({ score: next.score, level: next.level, lives: next.lives, status: next.status });
      }

      if (events.leveledUp) {
        feedback('win', 'medium');
      } else if (events.caught > 0) {
        feedback('check-ok', 'light');
      }
      if (events.missed > 0 && !events.gameOverNow) {
        feedback('check-bad', 'warning');
      }
      if (events.gameOverNow) {
        feedback('check-bad', 'warning');
        setStats(recordEggCatchResult(next.score, next.level, next.caughtCount));
        overTimer = window.setTimeout(() => setShowOver(true), 350);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = EGG_WIDTH * dpr;
        const targetH = EGG_HEIGHT * dpr;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          drawEggScene(ctx, next, isDark);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (overTimer !== null) window.clearTimeout(overTimer);
    };
  }, [isDark]);

  return (
    <div className="screen game-locked">
      <TopBar
        title="Easter Egg"
        subtitle={`Level ${hud.level} · Catch`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="ec-main">
        <div className="ec-hud">
          <div className="ec-hud-stat">
            <span className="ec-hud-label">Level</span>
            <span className="ec-hud-val tabular" id="ec-level">
              {hud.level}
            </span>
          </div>
          <div className="ec-hud-stat">
            <span className="ec-hud-label">Score</span>
            <span className="ec-hud-val tabular" id="ec-score">
              {hud.score}
            </span>
          </div>
          <div className="ec-lives" aria-label={`${hud.lives} lives remaining`}>
            {[0, 1, 2].map((i) => (
              <Heart
                key={i}
                size={16}
                className={`ec-heart ${i < hud.lives ? 'on' : 'off'}`}
                fill={i < hud.lives ? 'currentColor' : 'none'}
              />
            ))}
          </div>
          <div className="ec-hud-stat">
            <span className="ec-hud-label">Best</span>
            <span className="ec-hud-val tabular" id="ec-best">
              <Trophy size={12} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 2 }} />
              {Math.max(stats.bestScore, hud.score)}
            </span>
          </div>
          <button
            type="button"
            className="icon-btn bordered sm"
            id="btn-ec-reset"
            onClick={resetGame}
            aria-label="Restart game"
            title="Restart"
          >
            <RotateCcw size={15} />
          </button>
        </div>

        <div className="ec-canvas-stage">
          <div className="ec-canvas-wrap">
            <canvas
              ref={canvasRef}
              id="ec-canvas"
              className="ec-canvas"
              aria-label="Easter Egg catch canvas. Slide or tap to move the basket."
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                moveBasketToClientX(e.clientX);
              }}
              onPointerMove={(e) => {
                if (e.buttons > 0 || e.pointerType === 'touch') {
                  moveBasketToClientX(e.clientX);
                }
              }}
            />
            {hud.status === 'ready' && (
              <div className="cp-ready-hint" aria-hidden="true">
                Slide or tap to catch eggs
              </div>
            )}
          </div>
        </div>
      </main>

      {showOver && (
        <CompletionSheet
          title="Basket full!"
          subtitle={`Reached Level ${hud.level} · ${hud.score >= stats.bestScore && hud.score > 0 ? 'New best!' : 'Nice reflexes'}`}
          elapsedSeconds={0}
          streak={hud.level}
          thirdStatLabel="Best Score"
          thirdStatValue={String(stats.bestScore)}
          statLabelsOverride={{
            first: 'Score',
            firstValue: String(hud.score),
            second: 'Level',
          }}
          primaryLabel="Play Again"
          onPrimary={resetGame}
          secondaryLabel="Home Hub"
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </div>
  );
}
