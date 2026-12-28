export const COPTER_WIDTH = 360;
export const COPTER_HEIGHT = 480;
export const COPTER_X = 92;
export const COPTER_RADIUS_X = 16;
export const COPTER_RADIUS_Y = 10;
export const TUNNEL_STEP = 12;

export interface TunnelSlice {
  x: number;
  top: number;
  bottom: number;
}

export interface CopterObstacle {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CopterParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  radius: number;
}

export interface CopterSimState {
  status: 'ready' | 'playing' | 'crashed';
  y: number;
  vy: number;
  holding: boolean;
  distance: number; // raw pixels flown
  score: number; // meters
  speed: number;
  rotorPhase: number;
  tunnelTopTarget: number;
  tunnelGap: number;
  tunnelSlope: number;
  nextObstacleDist: number;
  slices: TunnelSlice[];
  obstacles: CopterObstacle[];
  particles: CopterParticle[];
}

export function createInitialCopterState(): CopterSimState {
  const initialGap = 250;
  const startTop = (COPTER_HEIGHT - initialGap) / 2;
  const slices: TunnelSlice[] = [];
  const count = Math.ceil(COPTER_WIDTH / TUNNEL_STEP) + 4;
  for (let i = 0; i < count; i++) {
    slices.push({
      x: i * TUNNEL_STEP,
      top: startTop,
      bottom: startTop + initialGap,
    });
  }

  return {
    status: 'ready',
    y: COPTER_HEIGHT / 2,
    vy: 0,
    holding: false,
    distance: 0,
    score: 0,
    speed: 195,
    rotorPhase: 0,
    tunnelTopTarget: startTop,
    tunnelGap: initialGap,
    tunnelSlope: 0,
    nextObstacleDist: 260,
    slices,
    obstacles: [],
    particles: [],
  };
}

export function checkCopterCollision(state: CopterSimState): boolean {
  const left = COPTER_X - COPTER_RADIUS_X + 3;
  const right = COPTER_X + COPTER_RADIUS_X - 3;
  const top = state.y - COPTER_RADIUS_Y + 2;
  const bottom = state.y + COPTER_RADIUS_Y - 2;

  for (const s of state.slices) {
    if (s.x + TUNNEL_STEP < left || s.x > right) continue;
    if (top <= s.top || bottom >= s.bottom) {
      return true;
    }
  }

  for (const obs of state.obstacles) {
    if (
      right > obs.x + 2 &&
      left < obs.x + obs.width - 2 &&
      bottom > obs.y + 2 &&
      top < obs.y + obs.height - 2
    ) {
      return true;
    }
  }

  return false;
}

export function stepCopter(
  state: CopterSimState,
  dt: number,
  rand: () => number = Math.random
): CopterSimState {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));

  if (state.status === 'ready') {
    return {
      ...state,
      rotorPhase: state.rotorPhase + clampedDt * 24,
    };
  }

  if (state.status === 'crashed') {
    const particles = state.particles
      .map((p) => ({
        ...p,
        x: p.x + p.vx * clampedDt,
        y: p.y + p.vy * clampedDt,
        alpha: Math.max(0, p.alpha - clampedDt * 1.6),
      }))
      .filter((p) => p.alpha > 0.02);
    return { ...state, particles };
  }

  // Classic Copter physics: gravity pulls down, holding thrusts upward
  const gravity = 760;
  const thrust = -1680;
  const accel = state.holding ? gravity + thrust : gravity;
  const vy = Math.max(-340, Math.min(380, state.vy + accel * clampedDt));
  const y = state.y + vy * clampedDt;

  // Gently ramp speed & narrow gap as score climbs
  const speed = Math.min(310, 195 + state.score * 0.14);
  const dx = speed * clampedDt;
  const distance = state.distance + dx;
  const score = Math.floor(distance / 18);
  const tunnelGap = Math.max(162, 250 - score * 0.12);

  // Advance slices
  const slices = state.slices.map((s) => ({ ...s, x: s.x - dx }));
  while (slices.length > 0 && slices[0].x < -TUNNEL_STEP * 2) {
    slices.shift();
  }

  let tunnelTopTarget = state.tunnelTopTarget;
  let tunnelSlope = state.tunnelSlope;

  while (slices.length === 0 || slices[slices.length - 1].x < COPTER_WIDTH + TUNNEL_STEP * 2) {
    const last = slices[slices.length - 1];
    const nextX = last ? last.x + TUNNEL_STEP : 0;

    if (rand() < 0.18) {
      tunnelSlope = (rand() - 0.5) * 18;
    }
    tunnelTopTarget = Math.max(
      26,
      Math.min(COPTER_HEIGHT - tunnelGap - 26, tunnelTopTarget + tunnelSlope)
    );
    if (tunnelTopTarget <= 28 || tunnelTopTarget >= COPTER_HEIGHT - tunnelGap - 28) {
      tunnelSlope *= -0.6;
    }
    slices.push({
      x: nextX,
      top: tunnelTopTarget,
      bottom: tunnelTopTarget + tunnelGap,
    });
  }

  // Advance obstacles & spawn new ones inside the tunnel
  const obstacles = state.obstacles
    .map((o) => ({ ...o, x: o.x - dx }))
    .filter((o) => o.x + o.width > -20);

  let nextObstacleDist = state.nextObstacleDist - dx;
  if (nextObstacleDist <= 0) {
    const rightSlice = slices[slices.length - 1];
    const safeTop = rightSlice ? rightSlice.top : 60;
    const safeBottom = rightSlice ? rightSlice.bottom : COPTER_HEIGHT - 60;
    const avail = safeBottom - safeTop;
    const obsHeight = Math.min(82, Math.max(44, avail * (0.28 + rand() * 0.12)));
    const obsWidth = 22;
    const margin = 18;
    const minY = safeTop + margin;
    const maxY = Math.max(minY, safeBottom - obsHeight - margin);
    const obsY = minY + rand() * (maxY - minY);

    obstacles.push({
      x: COPTER_WIDTH + 20,
      y: obsY,
      width: obsWidth,
      height: obsHeight,
    });
    nextObstacleDist = Math.max(150, 245 - score * 0.12) + rand() * 85;
  }

  // Trail smoke particles
  const particles = state.particles
    .map((p) => ({
      ...p,
      x: p.x - dx * 0.9 + p.vx * clampedDt,
      y: p.y + p.vy * clampedDt,
      alpha: Math.max(0, p.alpha - clampedDt * 2.1),
      radius: p.radius + clampedDt * 6,
    }))
    .filter((p) => p.alpha > 0.03);

  if (particles.length < 18 && rand() < 0.75) {
    particles.push({
      x: COPTER_X - 18,
      y: y + (rand() - 0.5) * 4,
      vx: -20 - rand() * 20,
      vy: (rand() - 0.5) * 18,
      alpha: state.holding ? 0.55 : 0.3,
      radius: state.holding ? 4.5 : 3.2,
    });
  }

  const nextState: CopterSimState = {
    ...state,
    y,
    vy,
    distance,
    score,
    speed,
    rotorPhase: state.rotorPhase + clampedDt * (state.holding ? 38 : 24),
    tunnelTopTarget,
    tunnelGap,
    tunnelSlope,
    nextObstacleDist,
    slices,
    obstacles,
    particles,
  };

  if (checkCopterCollision(nextState)) {
    const burst: CopterParticle[] = Array.from({ length: 12 }, (_, i) => {
      const ang = (Math.PI * 2 * i) / 12;
      const spd = 45 + rand() * 85;
      return {
        x: COPTER_X,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        alpha: 0.9,
        radius: 4 + rand() * 3,
      };
    });
    return {
      ...nextState,
      status: 'crashed',
      holding: false,
      particles: [...particles, ...burst],
    };
  }

  return nextState;
}
