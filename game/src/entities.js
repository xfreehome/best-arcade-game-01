// Entity factories: plain data objects for the player, enemies, bullets,
// star-shards, power-ups and particles. No logic here — world.js moves them.
import { ENEMY, FIELD, PLAYER, POWERUP } from './config.js';

export const KIND_MINE = 'mine';
export const KIND_DARTER = 'darter';
export const KIND_SPLITTER = 'splitter';
export const KIND_MINI = 'mini';
export const KIND_ELITE = 'elite';

export function makePlayer() {
  return {
    x: PLAYER.x, y: PLAYER.y, vx: 0, vy: 0, radius: PLAYER.radius,
    fireCooldown: 0, invuln: 0, shield: false, magnetTimer: 0, rapidTimer: 0,
  };
}

export function makeEnemy(kind, x, y, speedMult, rng) {
  const spec = ENEMY[kind];
  return {
    kind, x, y, vx: 0, vy: spec.speed * speedMult, radius: spec.radius,
    hp: spec.hp, maxHp: spec.hp, score: spec.score, color: spec.color,
    phase: rng ? rng.range(0, Math.PI * 2) : 0,
    sway: kind === KIND_DARTER ? 140 : 0,
    baseX: x, t: 0, nearMissDone: false, flash: 0,
  };
}

export function makeBullet(x, y) {
  return { x, y, vx: 0, vy: -780, radius: 5, active: true };
}

export function makeShard(x, y, rng) {
  return {
    x, y, vx: rng ? rng.range(-40, 40) : 0, vy: 110, radius: 9,
    value: 25, spin: rng ? rng.range(0, Math.PI * 2) : 0, active: true,
  };
}

export function makePowerup(x, y, kind) {
  return { x, y, kind, vy: POWERUP.fallSpeed, radius: POWERUP.radius, active: true, t: 0 };
}

export function makeParticle(x, y, color, count, rng) {
  const out = [];
  for (let i = 0; i < count; i += 1) {
    const a = rng ? rng.range(0, Math.PI * 2) : 0;
    const sp = rng ? rng.range(60, 320) : 150;
    out.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: rng ? rng.range(0.3, 0.8) : 0.5, maxLife: 0.8, color, size: rng ? rng.range(2, 5) : 3 });
  }
  return out;
}

export function makeFloater(x, y, text, color) {
  return { x, y, text, color, life: 1.0 };
}

export function makeStarfield(seed) {
  // Deterministic stars: same seed, same sky. Rendered by render.js.
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({ x: next() * FIELD.width, y: next() * FIELD.height, size: 0.6 + next() * 1.8, speed: 12 + next() * 42, twinkle: next() * Math.PI * 2 });
  }
  return stars;
}
