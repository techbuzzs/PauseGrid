import { RotateCcw, Trophy } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  COPTER_HEIGHT,
  COPTER_WIDTH,
  COPTER_X,
  createInitialCopterState,
  stepCopter,
  type CopterSimState,
} from '../lib/copter';
import { feedback } from '../lib/feedback';
import { loadCopterStats, recordCopterResult } from '../lib/storage';
import type { AppSettings, CopterStats } from '../types/game';
import { CompletionSheet } from './CompletionSheet';
import { TopBar } from './TopBar';

interface CopterGameProps {
  settings: AppSettings;
  onBack: () => void;
  onToggleTheme: () => void;
  onToggleAudio: () => void;
  onToggleHaptics: () => void;
}

function drawCopterScene(
  ctx: CanvasRenderingContext2D,
  sim: CopterSimState,
  isDark: boolean
) {
  const skyBg = isDark ? '#151C18' : '#F2EFE6';
  const caveFill = isDark ? '#24322B' : '#C9D6CC';
  const caveEdge = isDark ? '#4F8F78' : '#2A6B58';
  const obsFill = isDark ? '#384D43' : '#8CA697';
  const obsStroke = isDark ? '#69B59D' : '#2A6B58';
  const trailColor = isDark ? 'rgba(218, 224, 219,' : 'rgba(42, 107, 88,';
  const heliBody = isDark ? '#E2A568' : '#C27835';
  const heliCabin = isDark ? '#7AB1DA' : '#315F83';
  const heliDark = isDark ? '#ECE9E1' : '#242B27';

  ctx.clearRect(0, 0, COPTER_WIDTH, COPTER_HEIGHT);
  ctx.fillStyle = skyBg;
  ctx.fillRect(0, 0, COPTER_WIDTH, COPTER_HEIGHT);

  // Subtle horizontal distance grid lines
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(30,36,33,0.035)';
  ctx.lineWidth = 1;
  for (let y = 60; y < COPTER_HEIGHT; y += 60) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(COPTER_WIDTH, y);
    ctx.stroke();
  }

  // Cave ceiling & floor
  if (sim.slices.length > 1) {
    // Ceiling
    ctx.fillStyle = caveFill;
    ctx.beginPath();
    ctx.moveTo(sim.slices[0].x, 0);
    for (const s of sim.slices) {
      ctx.lineTo(s.x, s.top);
    }
    ctx.lineTo(sim.slices[sim.slices.length - 1].x, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = caveEdge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    sim.slices.forEach((s, idx) => {
      if (idx === 0) ctx.moveTo(s.x, s.top);
      else ctx.lineTo(s.x, s.top);
    });
    ctx.stroke();

    // Floor
    ctx.fillStyle = caveFill;
    ctx.beginPath();
    ctx.moveTo(sim.slices[0].x, COPTER_HEIGHT);
    for (const s of sim.slices) {
      ctx.lineTo(s.x, s.bottom);
    }
    ctx.lineTo(sim.slices[sim.slices.length - 1].x, COPTER_HEIGHT);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = caveEdge;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    sim.slices.forEach((s, idx) => {
      if (idx === 0) ctx.moveTo(s.x, s.bottom);
      else ctx.lineTo(s.x, s.bottom);
    });
    ctx.stroke();
  }

  // Tunnel pillar obstacles
  for (const obs of sim.obstacles) {
    ctx.fillStyle = obsFill;
    ctx.strokeStyle = obsStroke;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 7);
    ctx.fill();
    ctx.stroke();
  }

  // Trail & burst particles
  for (const p of sim.particles) {
    ctx.fillStyle = `${trailColor} ${p.alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }

  // Draw Helicopter
  ctx.save();
  ctx.translate(COPTER_X, sim.y);
  const tilt = sim.status === 'crashed' ? 0.42 : Math.max(-0.32, Math.min(0.32, sim.vy * 0.00095));
  ctx.rotate(tilt);

  // Skids
  ctx.strokeStyle = heliDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-10, 9);
  ctx.lineTo(-10, 12);
  ctx.moveTo(8, 9);
  ctx.lineTo(8, 12);
  ctx.moveTo(-14, 12);
  ctx.lineTo(14, 12);
  ctx.stroke();

  // Tail boom + tail rotor
  ctx.strokeStyle = heliBody;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-10, 0);
  ctx.lineTo(-22, -2);
  ctx.stroke();

  ctx.strokeStyle = heliDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-22, -7);
  ctx.lineTo(-22, 3);
  ctx.stroke();

  // Fuselage body
  ctx.fillStyle = heliBody;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 9.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cockpit glass
  ctx.fillStyle = heliCabin;
  ctx.beginPath();
  ctx.ellipse(5, -1.5, 7, 5.5, 0, -Math.PI * 0.55, Math.PI * 0.45);
  ctx.fill();

  // Top rotor mast + spinning blade
  ctx.strokeStyle = heliDark;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -9);
  ctx.lineTo(0, -13);
  ctx.stroke();

  const bladeSpan = 10 + Math.abs(Math.sin(sim.rotorPhase)) * 16;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-bladeSpan, -13);
  ctx.lineTo(bladeSpan, -13);
  ctx.stroke();

  ctx.restore();
}

export function CopterGame({
  settings,
  onBack,
  onToggleTheme,
  onToggleAudio,
  onToggleHaptics,
}: CopterGameProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<CopterSimState>(createInitialCopterState());
  const [hudScore, setHudScore] = useState(0);
  const [status, setStatus] = useState<'ready' | 'playing' | 'crashed'>('ready');
  const [stats, setStats] = useState<CopterStats>(() => loadCopterStats());
  const [showCrashSheet, setShowCrashSheet] = useState(false);

  const isDark = settings.theme === 'dark';

  const resetFlight = useCallback(() => {
    simRef.current = createInitialCopterState();
    setHudScore(0);
    setStatus('ready');
    setShowCrashSheet(false);
    feedback('tap', 'light');
  }, []);

  const setHolding = useCallback((holding: boolean) => {
    const sim = simRef.current;
    if (sim.status === 'crashed') return;
    if (holding && sim.status === 'ready') {
      simRef.current = { ...sim, status: 'playing', holding: true };
      setStatus('playing');
      feedback('toggle', 'light');
      return;
    }
    simRef.current = { ...sim, holding };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        if (!e.repeat) setHolding(true);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setHolding(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [setHolding]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let crashPopupTimer: number | null = null;

    const loop = (now: number) => {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      const prev = simRef.current;
      const next = stepCopter(prev, dt);
      simRef.current = next;

      if (next.score !== prev.score) {
        setHudScore(next.score);
      }

      if (prev.status === 'playing' && next.status === 'crashed') {
        setStatus('crashed');
        feedback('check-bad', 'warning');
        const nextStats = recordCopterResult(next.score);
        setStats(nextStats);
        crashPopupTimer = window.setTimeout(() => setShowCrashSheet(true), 420);
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const targetW = COPTER_WIDTH * dpr;
        const targetH = COPTER_HEIGHT * dpr;
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.save();
          ctx.scale(dpr, dpr);
          drawCopterScene(ctx, next, isDark);
          ctx.restore();
        }
      }

      rafId = window.requestAnimationFrame(loop);
    };

    rafId = window.requestAnimationFrame(loop);
    return () => {
      window.cancelAnimationFrame(rafId);
      if (crashPopupTimer !== null) window.clearTimeout(crashPopupTimer);
    };
  }, [isDark]);

  return (
    <div className="screen game-locked">
      <TopBar
        title="Copter"
        subtitle="Hold to fly · Calm"
        onBack={onBack}
        settings={settings}
        onToggleTheme={onToggleTheme}
        onToggleAudio={onToggleAudio}
        onToggleHaptics={onToggleHaptics}
      />

      <main className="cp-main">
        <div className="cp-hud">
          <div className="cp-hud-stat">
            <span className="cp-hud-label">Distance</span>
            <span className="cp-hud-val tabular" id="cp-score">
              {hudScore}m
            </span>
          </div>
          <div className="cp-hud-stat center">
            <span className="cp-hud-label">Best</span>
            <span className="cp-hud-val tabular" id="cp-best">
              <Trophy size={13} style={{ display: 'inline', verticalAlign: '-1px', marginRight: 3 }} />
              {Math.max(stats.bestScore, hudScore)}m
            </span>
          </div>
          <button
            type="button"
            className="icon-pill-btn"
            id="btn-cp-restart"
            onClick={resetFlight}
            aria-label="Restart flight"
          >
            <RotateCcw size={15} />
            <span>Reset</span>
          </button>
        </div>

        <div className="cp-canvas-stage">
          <div className="cp-canvas-wrap">
            <canvas
              ref={canvasRef}
              id="cp-canvas"
              className="cp-canvas"
              aria-label="Copter flight canvas. Hold to ascend, release to descend."
              onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                setHolding(true);
              }}
              onPointerUp={() => setHolding(false)}
              onPointerCancel={() => setHolding(false)}
            />
            {status === 'ready' && (
              <div className="cp-ready-hint" aria-hidden="true">
                Hold anywhere to fly
              </div>
            )}
          </div>
        </div>
      </main>

      {showCrashSheet && (
        <CompletionSheet
          title="Flight ended"
          subtitle={hudScore >= stats.bestScore && hudScore > 0 ? 'New personal best distance!' : 'Steady hands next run'}
          elapsedSeconds={0}
          streak={stats.totalFlights}
          thirdStatLabel="Best"
          thirdStatValue={`${stats.bestScore}m`}
          statLabelsOverride={{
            first: 'Distance',
            firstValue: `${hudScore}m`,
            second: 'Flights',
          }}
          primaryLabel="Fly Again"
          onPrimary={resetFlight}
          secondaryLabel="Home Hub"
          onSecondary={onBack}
          accent="sage"
        />
      )}
    </div>
  );
}
