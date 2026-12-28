export const EGG_WIDTH = 360;
export const EGG_HEIGHT = 480;
export const BASKET_WIDTH = 74;
export const BASKET_HEIGHT = 20;
export const BASKET_Y = EGG_HEIGHT - 38;
export const GROUND_Y = EGG_HEIGHT - 16;
export const EGGS_PER_LEVEL = 8;

export type EggKind = 'sage' | 'slate' | 'amber' | 'teal' | 'gold';

export interface FallingEgg {
  id: number;
  x: number;
  y: number;
  vy: number;
  radiusX: number;
  radiusY: number;
  kind: EggKind;
  wobblePhase: number;
}

export interface EggParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  alpha: number;
  color: string;
  radius: number;
}

export interface EggCatchState {
  status: 'ready' | 'playing' | 'gameover';
  basketX: number;
  targetBasketX: number;
  eggs: FallingEgg[];
  particles: EggParticle[];
  score: number;
  level: number;
  caughtCount: number;
  lives: number;
  spawnTimer: number;
  nextEggId: number;
  levelBannerTimer: number;
}

export function getEggSpeedForLevel(level: number): number {
  // Base speed 135 px/s at Level 1, increasing +26 px/s per level
  return Math.min(420, 135 + (level - 1) * 26);
}

export function getSpawnIntervalForLevel(level: number): number {
  return Math.max(0.42, 1.25 - (level - 1) * 0.085);
}

export function createInitialEggCatchState(): EggCatchState {
  return {
    status: 'ready',
    basketX: EGG_WIDTH / 2,
    targetBasketX: EGG_WIDTH / 2,
    eggs: [],
    particles: [],
    score: 0,
    level: 1,
    caughtCount: 0,
    lives: 3,
    spawnTimer: 0.25,
    nextEggId: 1,
    levelBannerTimer: 0,
  };
}

export function clampBasketX(x: number): number {
  const half = BASKET_WIDTH / 2 + 6;
  return Math.max(half, Math.min(EGG_WIDTH - half, x));
}

function pickEggKind(rand: () => number, level: number): EggKind {
  const goldChance = Math.min(0.18, 0.08 + (level - 1) * 0.012);
  if (rand() < goldChance) return 'gold';
  const palette: EggKind[] = ['sage', 'slate', 'amber', 'teal'];
  return palette[Math.floor(rand() * palette.length)];
}

const KIND_COLOR: Record<EggKind, string> = {
  sage: '#2A6B58',
  slate: '#315F83',
  amber: '#C27835',
  teal: '#3A7578',
  gold: '#D9A441',
};

export interface EggStepEvents {
  caught: number;
  missed: number;
  leveledUp: boolean;
  gameOverNow: boolean;
}

export function stepEggCatch(
  state: EggCatchState,
  dt: number,
  rand: () => number = Math.random
): { next: EggCatchState; events: EggStepEvents } {
  const clampedDt = Math.min(0.05, Math.max(0.001, dt));
  const events: EggStepEvents = {
    caught: 0,
    missed: 0,
    leveledUp: false,
    gameOverNow: false,
  };

  // Smooth basket follow
  const basketX = clampBasketX(
    state.basketX + (state.targetBasketX - state.basketX) * Math.min(1, clampedDt * 18)
  );

  const particles = state.particles
    .map((p) => ({
      ...p,
      x: p.x + p.vx * clampedDt,
      y: p.y + p.vy * clampedDt,
      vy: p.vy + 180 * clampedDt,
      alpha: Math.max(0, p.alpha - clampedDt * 1.8),
    }))
    .filter((p) => p.alpha > 0.02);

  if (state.status !== 'playing') {
    return {
      next: { ...state, basketX, particles },
      events,
    };
  }

  let { score, level, caughtCount, lives, spawnTimer, nextEggId, levelBannerTimer } = state;
  levelBannerTimer = Math.max(0, levelBannerTimer - clampedDt);

  const remainingEggs: FallingEgg[] = [];
  const nextParticles = [...particles];

  for (const egg of state.eggs) {
    const ny = egg.y + egg.vy * clampedDt;
    const wobblePhase = egg.wobblePhase + clampedDt * 4;

    // Check basket catch
    const basketLeft = basketX - BASKET_WIDTH / 2 - 4;
    const basketRight = basketX + BASKET_WIDTH / 2 + 4;
    const eggBottom = ny + egg.radiusY;

    if (
      eggBottom >= BASKET_Y - 4 &&
      ny - egg.radiusY <= BASKET_Y + BASKET_HEIGHT &&
      egg.x >= basketLeft &&
      egg.x <= basketRight
    ) {
      events.caught += 1;
      caughtCount += 1;
      score += egg.kind === 'gold' ? 30 : 10;

      const newLevel = Math.floor(caughtCount / EGGS_PER_LEVEL) + 1;
      if (newLevel > level) {
        level = newLevel;
        events.leveledUp = true;
        levelBannerTimer = 1.4;
      }

      const col = KIND_COLOR[egg.kind];
      for (let i = 0; i < 8; i++) {
        const ang = -Math.PI * rand();
        const spd = 45 + rand() * 85;
        nextParticles.push({
          x: egg.x,
          y: BASKET_Y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 30,
          alpha: 0.9,
          color: col,
          radius: egg.kind === 'gold' ? 4 : 3,
        });
      }
      continue;
    }

    // Check ground miss
    if (eggBottom >= GROUND_Y) {
      events.missed += 1;
      lives = Math.max(0, lives - 1);
      for (let i = 0; i < 7; i++) {
        const ang = -Math.PI * rand();
        const spd = 35 + rand() * 65;
        nextParticles.push({
          x: egg.x,
          y: GROUND_Y - 2,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          alpha: 0.85,
          color: '#B54542',
          radius: 3.2,
        });
      }
      continue;
    }

    remainingEggs.push({ ...egg, y: ny, wobblePhase });
  }

  let status: EggCatchState['status'] = state.status;
  if (lives <= 0) {
    status = 'gameover';
    events.gameOverNow = true;
  } else {
    spawnTimer -= clampedDt;
    if (spawnTimer <= 0) {
      const kind = pickEggKind(rand, level);
      const baseSpeed = getEggSpeedForLevel(level);
      const vy = baseSpeed * (kind === 'gold' ? 1.16 : 0.94 + rand() * 0.14);
      const x = 28 + rand() * (EGG_WIDTH - 56);
      remainingEggs.push({
        id: nextEggId++,
        x,
        y: -18,
        vy,
        radiusX: 12,
        radiusY: 16,
        kind,
        wobblePhase: rand() * Math.PI * 2,
      });
      spawnTimer = getSpawnIntervalForLevel(level) * (0.85 + rand() * 0.3);
    }
  }

  return {
    next: {
      ...state,
      status,
      basketX,
      eggs: remainingEggs,
      particles: nextParticles,
      score,
      level,
      caughtCount,
      lives,
      spawnTimer,
      nextEggId,
      levelBannerTimer,
    },
    events,
  };
}
