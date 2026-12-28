import { ArrowLeftRight, RotateCcw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BUBBLE_CANVAS_H,
  BUBBLE_CANVAS_W,
  BUBBLE_DANGER_ROW,
  BUBBLE_DIAMETER,
  BUBBLE_MAX_ROWS,
  BUBBLE_PALETTE,
  BUBBLE_RADIUS,
  BUBBLE_ROW_STEP,
  BUBBLE_TOP_OFFSET,
  SHOOTER_X,
  SHOOTER_Y,
  SHOTS_PER_DROP,
  cellCenter,
  cloneBubbleGrid,
  colsForRow,
  computeAimPath,
  countBubbles,
  findFloatingBubbles,
  findMatchCluster,
  findNearestEmptyCell,
  generateLevelGrid,
  isDangerCrossed,
  pickPlayableColor,
  pushTopRow,
} from '../lib/bubbleShooter';
import { feedback } from '../lib/feedback';
import {
  loadBubbleProgress,
  loadBubbleStats,
  recordBubbleStats,
  saveBubbleProgress,
} from '../lib/storage';
import type { AppSettings, BubbleColorId } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface BubbleShooterGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

interface FlyingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColorId;
}

interface PopParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  life: number;
}

interface FallingBubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: BubbleColorId;
}

interface SimState {
  grid: Array<Array<BubbleColorId | null>>;
  level: number;
  score: number;
  currentColor: BubbleColorId;
  nextColor: BubbleColorId;
  shotsUntilDrop: number;
  aimAngle: number;
  isAiming: boolean;
  flying: FlyingBubble | null;
  particles: PopParticle[];
  falling: FallingBubble[];
  gameOver: boolean;
  levelCleared: boolean;
}

function createSim(freshLevel = 1, keepScore = 0): SimState {
  const grid = generateLevelGrid(freshLevel);
  const currentColor = pickPlayableColor(grid);
  let nextColor = pickPlayableColor(grid);
  for (let i = 0; i < 6 && nextColor === currentColor; i++) {
    nextColor = pickPlayableColor(grid);
  }
  return {
    grid,
    level: freshLevel,
    score: keepScore,
    currentColor,
    nextColor,
    shotsUntilDrop: SHOTS_PER_DROP,
    aimAngle: -Math.PI / 2,
    isAiming: false,
    flying: null,
    particles: [],
    falling: [],
    gameOver: false,
    levelCleared: false,
  };
}

function loadInitialSim(): SimState {
  const saved = loadBubbleProgress();
  if (saved && saved.grid?.length === BUBBLE_MAX_ROWS) {
    return {
      grid: saved.grid,
      level: saved.level,
      score: saved.score,
      currentColor: saved.currentColor,
      nextColor: saved.nextColor,
      shotsUntilDrop: saved.shotsUntilDrop,
      aimAngle: -Math.PI / 2,
      isAiming: false,
      flying: null,
      particles: [],
      falling: [],
      gameOver: saved.gameOver,
      levelCleared: countBubbles(saved.grid) === 0,
    };
  }
  return createSim(1, 0);
}

function drawBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: BubbleColorId,
  theme: 'light' | 'dark',
  alpha = 1,
  showSymbol = true
) {
  const pal = BUBBLE_PALETTE[theme][color];
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.14, x, y, r);
  grad.addColorStop(0, pal.highlight);
  grad.addColorStop(0.42, pal.fill);
  grad.addColorStop(1, pal.shade);
  ctx.beginPath();
  ctx.arc(x, y, r - 0.8, 0, Math.PI * 2);
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = pal.stroke;
  ctx.stroke();

  // Soft glossy highlight pill
  ctx.beginPath();
  ctx.ellipse(x - r * 0.3, y - r * 0.34, r * 0.28, r * 0.15, -0.65, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fill();

  // Subtle geometric emblem for colorblind accessibility
  if (showSymbol) {
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.fillStyle = 'rgba(255,255,255,0.68)';
    ctx.lineWidth = 1.75;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const s = r * 0.32;
    ctx.beginPath();
    if (color === 0) {
      // Solid dot
      ctx.arc(x, y + 1, s * 0.55, 0, Math.PI * 2);
      ctx.fill();
    } else if (color === 1) {
      // Ring
      ctx.arc(x, y + 1, s * 0.82, 0, Math.PI * 2);
      ctx.stroke();
    } else if (color === 2) {
      // Triangle
      ctx.moveTo(x, y + 1 - s);
      ctx.lineTo(x + s * 0.92, y + 1 + s * 0.72);
      ctx.lineTo(x - s * 0.92, y + 1 + s * 0.72);
      ctx.closePath();
      ctx.stroke();
    } else if (color === 3) {
      // Diamond
      ctx.moveTo(x, y + 1 - s);
      ctx.lineTo(x + s * 0.85, y + 1);
      ctx.lineTo(x, y + 1 + s);
      ctx.lineTo(x - s * 0.85, y + 1);
      ctx.closePath();
      ctx.stroke();
    } else {
      // Plus
      ctx.moveTo(x - s * 0.8, y + 1);
      ctx.lineTo(x + s * 0.8, y + 1);
      ctx.moveTo(x, y + 1 - s * 0.8);
      ctx.lineTo(x, y + 1 + s * 0.8);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function BubbleShooterGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: BubbleShooterGameProps) {
  const [initialSim] = useState<SimState>(() => loadInitialSim());
  const simRef = useRef<SimState>(initialSim);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<'light' | 'dark'>(settings.theme);
  const symbolsRef = useRef<boolean>(settings.colorblindSymbols !== false);

  const [hud, setHud] = useState(() => ({
    score: initialSim.score,
    level: initialSim.level,
    shotsUntilDrop: initialSim.shotsUntilDrop,
    currentColor: initialSim.currentColor,
    nextColor: initialSim.nextColor,
    bestScore: loadBubbleStats().bestScore,
    remaining: countBubbles(initialSim.grid),
    gameOver: initialSim.gameOver,
    levelCleared: initialSim.levelCleared,
  }));

  useEffect(() => {
    themeRef.current = settings.theme;
    symbolsRef.current = settings.colorblindSymbols !== false;
  }, [settings.theme, settings.colorblindSymbols]);

  const syncHudAndPersist = useCallback((poppedAdded = 0) => {
    const s = simRef.current;
    const stats = poppedAdded > 0 || s.score > 0 ? recordBubbleStats(s.score, s.level, poppedAdded) : loadBubbleStats();
    saveBubbleProgress({
      level: s.level,
      score: s.score,
      grid: s.grid,
      currentColor: s.currentColor,
      nextColor: s.nextColor,
      shotsUntilDrop: s.shotsUntilDrop,
      gameOver: s.gameOver,
    });
    setHud({
      score: s.score,
      level: s.level,
      shotsUntilDrop: s.shotsUntilDrop,
      currentColor: s.currentColor,
      nextColor: s.nextColor,
      bestScore: stats.bestScore,
      remaining: countBubbles(s.grid),
      gameOver: s.gameOver,
      levelCleared: s.levelCleared,
    });
  }, []);

  const spawnPopBurst = useCallback((x: number, y: number, color: BubbleColorId) => {
    const pal = BUBBLE_PALETTE[themeRef.current][color];
    const s = simRef.current;
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * 2 * i) / 6 + Math.random() * 0.4;
      const spd = 1.4 + Math.random() * 2.2;
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 3.5 + Math.random() * 2.8,
        color: pal.fill,
        alpha: 0.9,
        life: 1,
      });
    }
  }, []);

  const landFlyingBubble = useCallback(
    (x: number, y: number, color: BubbleColorId) => {
      const s = simRef.current;
      const target = findNearestEmptyCell(s.grid, x, y);
      if (!target) {
        s.gameOver = true;
        feedback('check-bad', 'warning');
        syncHudAndPersist(0);
        return;
      }

      const [tr, tc] = target;
      const nextGrid = cloneBubbleGrid(s.grid);
      nextGrid[tr][tc] = color;
      s.grid = nextGrid;

      const cluster = findMatchCluster(s.grid, tr, tc);
      let poppedCount = 0;

      if (cluster.length >= 3) {
        for (const [r, c] of cluster) {
          const pos = cellCenter(r, c);
          spawnPopBurst(pos.x, pos.y, s.grid[r][c]!);
          s.grid[r][c] = null;
          poppedCount++;
        }
        const floating = findFloatingBubbles(s.grid);
        for (const [r, c] of floating) {
          const pos = cellCenter(r, c);
          s.falling.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * 1.4,
            vy: -0.8 - Math.random() * 1.2,
            color: s.grid[r][c]!,
          });
          s.grid[r][c] = null;
          poppedCount++;
        }
        const bonus = cluster.length * 30 + floating.length * 45;
        s.score += bonus;
        feedback(floating.length > 0 ? 'check-ok' : 'key', floating.length > 0 ? 'medium' : 'light');
      } else {
        s.shotsUntilDrop -= 1;
        feedback('tap', 'light');
        if (s.shotsUntilDrop <= 0) {
          const pushed = pushTopRow(s.grid, s.level);
          s.grid = pushed.nextGrid;
          s.shotsUntilDrop = SHOTS_PER_DROP;
          if (pushed.hitDanger) {
            s.gameOver = true;
            feedback('check-bad', 'warning');
          }
        }
      }

      if (countBubbles(s.grid) === 0) {
        s.levelCleared = true;
        s.score += 250;
        feedback('win', 'success');
      } else if (isDangerCrossed(s.grid)) {
        s.gameOver = true;
        feedback('check-bad', 'warning');
      }

      const activeColors = new Set<BubbleColorId>();
      for (const row of s.grid) {
        for (const cell of row) {
          if (cell !== null) activeColors.add(cell);
        }
      }
      const nextCurr =
        activeColors.size === 0 || activeColors.has(s.nextColor)
          ? s.nextColor
          : pickPlayableColor(s.grid);
      s.currentColor = nextCurr;
      s.nextColor = pickPlayableColor(s.grid);

      syncHudAndPersist(poppedCount);
    },
    [spawnPopBurst, syncHudAndPersist]
  );

  // 60fps Canvas loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = BUBBLE_CANVAS_W * dpr;
    canvas.height = BUBBLE_CANVAS_H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let rafId = 0;

    const frame = () => {
      const s = simRef.current;
      const theme = themeRef.current;

      // Update flying bubble
      if (s.flying) {
        const speedSubSteps = 2;
        for (let step = 0; step < speedSubSteps; step++) {
          if (!s.flying) break;
          s.flying.x += s.flying.vx / speedSubSteps;
          s.flying.y += s.flying.vy / speedSubSteps;

          const minX = BUBBLE_RADIUS + 4;
          const maxX = BUBBLE_CANVAS_W - BUBBLE_RADIUS - 4;
          if (s.flying.x <= minX) {
            s.flying.x = minX;
            s.flying.vx = Math.abs(s.flying.vx);
          } else if (s.flying.x >= maxX) {
            s.flying.x = maxX;
            s.flying.vx = -Math.abs(s.flying.vx);
          }

          let collided = s.flying.y <= BUBBLE_TOP_OFFSET;
          if (!collided) {
            const hitSq = (BUBBLE_DIAMETER - 4) * (BUBBLE_DIAMETER - 4);
            for (let r = 0; r < BUBBLE_MAX_ROWS && !collided; r++) {
              const cols = colsForRow(r);
              for (let c = 0; c < cols; c++) {
                if (s.grid[r][c] === null) continue;
                const center = cellCenter(r, c);
                const dx = s.flying.x - center.x;
                const dy = s.flying.y - center.y;
                if (dx * dx + dy * dy <= hitSq) {
                  collided = true;
                  break;
                }
              }
            }
          }

          if (collided) {
            const landed = s.flying;
            s.flying = null;
            landFlyingBubble(landed.x, landed.y, landed.color);
            break;
          }
        }
      }

      // Update pop particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const p = s.particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.08;
        p.life -= 0.045;
        p.alpha = Math.max(0, p.life);
        if (p.life <= 0) s.particles.splice(i, 1);
      }

      // Update falling detached bubbles
      for (let i = s.falling.length - 1; i >= 0; i--) {
        const fb = s.falling[i];
        fb.x += fb.vx;
        fb.y += fb.vy;
        fb.vy += 0.34;
        if (fb.y > BUBBLE_CANVAS_H + 30) s.falling.splice(i, 1);
      }

      // Render background
      ctx.clearRect(0, 0, BUBBLE_CANVAS_W, BUBBLE_CANVAS_H);
      ctx.fillStyle = theme === 'dark' ? '#17201C' : '#FBF9F4';
      ctx.fillRect(0, 0, BUBBLE_CANVAS_W, BUBBLE_CANVAS_H);

      // Soft top ceiling strip
      ctx.fillStyle = theme === 'dark' ? 'rgba(105,181,157,0.12)' : 'rgba(42,107,88,0.08)';
      ctx.fillRect(0, 0, BUBBLE_CANVAS_W, 12);

      // Calm dashed danger threshold
      const dangerY = BUBBLE_TOP_OFFSET + BUBBLE_DANGER_ROW * BUBBLE_ROW_STEP - BUBBLE_RADIUS * 0.5;
      ctx.save();
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = theme === 'dark' ? 'rgba(228,127,124,0.38)' : 'rgba(181,69,66,0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(12, dangerY);
      ctx.lineTo(BUBBLE_CANVAS_W - 12, dangerY);
      ctx.stroke();
      ctx.restore();

      // Aim trajectory preview
      if (!s.flying && !s.gameOver && !s.levelCleared) {
        const path = computeAimPath(s.grid, s.aimAngle);
        const pal = BUBBLE_PALETTE[theme][s.currentColor];
        ctx.save();
        for (let i = 1; i < path.points.length; i++) {
          const pt = path.points[i];
          const fade = Math.max(0.18, 1 - i / path.points.length);
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, s.isAiming ? 3.2 : 2.3, 0, Math.PI * 2);
          ctx.fillStyle = pal.fill;
          ctx.globalAlpha = s.isAiming ? fade * 0.85 : fade * 0.38;
          ctx.fill();
        }
        if (path.target) {
          const tc = cellCenter(path.target[0], path.target[1]);
          ctx.beginPath();
          ctx.arc(tc.x, tc.y, BUBBLE_RADIUS - 3, 0, Math.PI * 2);
          ctx.strokeStyle = pal.fill;
          ctx.globalAlpha = s.isAiming ? 0.72 : 0.3;
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.stroke();
        }
        ctx.restore();
      }

      // Draw placed bubbles
      const showSym = symbolsRef.current;
      for (let r = 0; r < BUBBLE_MAX_ROWS; r++) {
        const cols = colsForRow(r);
        for (let c = 0; c < cols; c++) {
          const cell = s.grid[r][c];
          if (cell === null) continue;
          const pos = cellCenter(r, c);
          drawBubble(ctx, pos.x, pos.y, BUBBLE_RADIUS, cell, theme, 1, showSym);
        }
      }

      // Draw falling bubbles
      for (const fb of s.falling) {
        drawBubble(ctx, fb.x, fb.y, BUBBLE_RADIUS - 1, fb.color, theme, 0.9, showSym);
      }

      // Draw pop particles
      for (const p of s.particles) {
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.restore();
      }

      // Draw shooter pedestal ring
      ctx.save();
      ctx.beginPath();
      ctx.arc(SHOOTER_X, SHOOTER_Y, BUBBLE_RADIUS + 8, 0, Math.PI * 2);
      ctx.fillStyle = theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(30,36,33,0.05)';
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.12)' : 'rgba(30,36,33,0.12)';
      ctx.stroke();
      ctx.restore();

      // Current loaded bubble or flying bubble
      if (s.flying) {
        drawBubble(ctx, s.flying.x, s.flying.y, BUBBLE_RADIUS, s.flying.color, theme, 1, showSym);
      } else if (!s.gameOver && !s.levelCleared) {
        drawBubble(ctx, SHOOTER_X, SHOOTER_Y, BUBBLE_RADIUS, s.currentColor, theme, 1, showSym);
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);
    return () => window.cancelAnimationFrame(rafId);
  }, [landFlyingBubble]);

  const pointerToAngle = (clientX: number, clientY: number): number => {
    const canvas = canvasRef.current;
    if (!canvas) return -Math.PI / 2;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * BUBBLE_CANVAS_W;
    const y = ((clientY - rect.top) / rect.height) * BUBBLE_CANVAS_H;
    const raw = Math.atan2(y - SHOOTER_Y, x - SHOOTER_X);
    // Clamp strictly upward so players can't accidentally shoot backward
    const minAngle = -Math.PI + 0.18;
    const maxAngle = -0.18;
    if (raw > 0) {
      return x < SHOOTER_X ? minAngle : maxAngle;
    }
    return Math.max(minAngle, Math.min(maxAngle, raw));
  };

  const fireShot = (angle: number) => {
    const s = simRef.current;
    if (s.flying || s.gameOver || s.levelCleared) return;
    const speed = 13.5;
    s.flying = {
      x: SHOOTER_X,
      y: SHOOTER_Y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color: s.currentColor,
    };
    feedback('tap', 'light');
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (s.gameOver || s.levelCleared || s.flying) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const angle = pointerToAngle(e.clientX, e.clientY);
    s.aimAngle = angle;
    s.isAiming = true;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.isAiming) return;
    s.aimAngle = pointerToAngle(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const s = simRef.current;
    if (!s.isAiming) return;
    s.isAiming = false;
    const angle = pointerToAngle(e.clientX, e.clientY);
    s.aimAngle = angle;
    fireShot(angle);
  };

  const handleSwap = () => {
    const s = simRef.current;
    if (s.flying || s.gameOver || s.levelCleared) return;
    const tmp = s.currentColor;
    s.currentColor = s.nextColor;
    s.nextColor = tmp;
    feedback('toggle', 'light');
    syncHudAndPersist(0);
  };

  const handleRestart = () => {
    simRef.current = createSim(1, 0);
    feedback('toggle', 'light');
    syncHudAndPersist(0);
  };

  const handleNextLevel = () => {
    const s = simRef.current;
    simRef.current = createSim(s.level + 1, s.score);
    feedback('check-ok', 'medium');
    syncHudAndPersist(0);
  };

  const nextPal = BUBBLE_PALETTE[settings.theme][hud.nextColor];
  const showSymbols = settings.colorblindSymbols !== false;

  return (
    <>
      <TopBar
        title="Bubble Shooter"
        subtitle={`Level ${hud.level} · ${hud.remaining} left`}
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <div className="bs-body">
        <div className="bp-score-strip">
          <div className="bp-score-box">
            <span className="bp-score-label">Score</span>
            <span className="bp-score-value tabular" id="bs-score">
              {hud.score}
            </span>
          </div>
          <div className="bp-score-box center">
            <span className="bp-score-label">Drop In</span>
            <span className="bp-score-value tabular" id="bs-drop">
              {hud.shotsUntilDrop}
            </span>
          </div>
          <div className="bp-score-box right">
            <span className="bp-score-label">
              <Trophy size={11} /> Best
            </span>
            <span className="bp-score-value tabular" id="bs-best">
              {hud.bestScore}
            </span>
          </div>
        </div>

        <div className="bs-canvas-stage">
          <canvas
            ref={canvasRef}
            id="bs-canvas"
            className="bs-canvas"
            aria-label="Bubble Shooter game canvas"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={() => {
              simRef.current.isAiming = false;
            }}
          />
        </div>

        <div className="bs-controls">
          <button
            type="button"
            id="btn-bs-swap"
            className="bs-swap-btn"
            onClick={handleSwap}
            aria-label={`Swap current bubble with next (${nextPal.name})`}
          >
            <span
              className="bs-next-dot"
              style={{
                background: `radial-gradient(circle at 32% 32%, ${nextPal.highlight}, ${nextPal.fill} 45%, ${nextPal.shade})`,
                borderColor: nextPal.stroke,
              }}
            >
              {showSymbols && (
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                  {hud.nextColor === 0 && <circle cx="8" cy="8.5" r="2.6" fill="rgba(255,255,255,0.75)" />}
                  {hud.nextColor === 1 && <circle cx="8" cy="8.5" r="3.6" stroke="rgba(255,255,255,0.8)" strokeWidth="1.7" />}
                  {hud.nextColor === 2 && <path d="M8 4.2L12.1 11.4H3.9L8 4.2Z" stroke="rgba(255,255,255,0.8)" strokeWidth="1.7" strokeLinejoin="round" />}
                  {hud.nextColor === 3 && <path d="M8 4.2L11.8 8.5L8 12.8L4.2 8.5L8 4.2Z" stroke="rgba(255,255,255,0.8)" strokeWidth="1.7" strokeLinejoin="round" />}
                  {hud.nextColor === 4 && <path d="M8 4.5V12.5M4 8.5H12" stroke="rgba(255,255,255,0.8)" strokeWidth="1.7" strokeLinecap="round" />}
                </svg>
              )}
            </span>
            <ArrowLeftRight size={16} />
            <span>Swap Next</span>
          </button>

          <div className="bs-drop-dots" aria-label={`${hud.shotsUntilDrop} non-clearing shots before ceiling drops`}>
            {Array.from({ length: SHOTS_PER_DROP }, (_, i) => (
              <span
                key={i}
                className={`bs-drop-dot ${i < hud.shotsUntilDrop ? 'active' : ''}`}
              />
            ))}
          </div>

          <button
            type="button"
            id="btn-bs-restart"
            className="mini-action-btn"
            onClick={handleRestart}
            aria-label="Restart Bubble Shooter"
          >
            <RotateCcw size={14} /> New
          </button>
        </div>
      </div>

      {hud.levelCleared && (
        <CompletionSheet
          title={`Level ${hud.level} cleared!`}
          subtitle="+250 level clear bonus"
          elapsedSeconds={0}
          streak={hud.level}
          thirdStatLabel="Best"
          thirdStatValue={String(hud.bestScore)}
          primaryLabel={`Level ${hud.level + 1}`}
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Score', firstValue: String(hud.score), second: 'Level' }}
          onPrimary={handleNextLevel}
          onSecondary={onBack}
          accent="slate"
        />
      )}

      {hud.gameOver && !hud.levelCleared && (
        <CompletionSheet
          title="Board full"
          subtitle={hud.score >= hud.bestScore && hud.score > 0 ? 'New personal best!' : `Reached level ${hud.level}`}
          elapsedSeconds={0}
          streak={hud.level}
          thirdStatLabel="Best"
          thirdStatValue={String(hud.bestScore)}
          primaryLabel="Play Again"
          secondaryLabel="Home"
          statLabelsOverride={{ first: 'Score', firstValue: String(hud.score), second: 'Level' }}
          onPrimary={handleRestart}
          onSecondary={onBack}
          accent="slate"
        />
      )}
    </>
  );
}
