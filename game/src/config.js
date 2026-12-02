// VOIDHARVEST: Neon Salvage Run — all tuning numbers, palette and constants.
// One place to tune the whole game; nothing here touches the DOM or audio.
export const FIELD = { width: 1280, height: 720 };
export const STEP = 1 / 60;

export const PALETTE = {
  bg: '#05081f',
  bgDeep: '#02040f',
  cyan: '#22e6ff',
  magenta: '#ff2ea6',
  gold: '#ffd23e',
  green: '#3dff8e',
  red: '#ff3b4e',
  white: '#eaf6ff',
  dim: '#7d8fc9',
  panel: 'rgba(6, 12, 40, 0.82)',
};

export const PLAYER = {
  x: 640,
  y: 600,
  radius: 18,
  speed: 460,
  accel: 2600,
  fireCooldown: 0.22,
  rapidCooldown: 0.09,
  invulnTime: 2.0,
  lives: 3,
};

export const BULLET = { speed: 780, radius: 5, damage: 1 };

export const SHARD = { value: 25, fallSpeed: 110, radius: 9, magnetRadius: 320, magnetSpeed: 520 };

export const COMBO = { maxMult: 8, streakPerMult: 3, nearMissBonus: 25, nearMissMinGap: 26, nearMissMaxGap: 96 };

export const POWERUP = {
  dropChance: 0.09,
  magnetSeconds: 6,
  rapidSeconds: 8,
  fallSpeed: 90,
  radius: 16,
};

export const ENEMY = {
  mine: { hp: 1, score: 100, radius: 20, speed: 95, color: PALETTE.magenta },
  darter: { hp: 1, score: 150, radius: 16, speed: 170, color: PALETTE.cyan },
  splitter: { hp: 2, score: 200, radius: 24, speed: 80, color: PALETTE.gold },
  mini: { hp: 1, score: 50, radius: 11, speed: 210, color: PALETTE.gold },
  elite: { hp: 3, score: 300, radius: 22, speed: 230, color: PALETTE.red },
};

// Wave schedule: which enemy types a wave may spawn, how many, and how fast.
export const WAVE_TABLE = [
  { wave: 1, count: 8, interval: 1.15, speedMult: 1.0, types: ['mine'] },
  { wave: 2, count: 12, interval: 1.0, speedMult: 1.1, types: ['mine', 'darter'] },
  { wave: 3, count: 16, interval: 0.9, speedMult: 1.2, types: ['mine', 'darter', 'splitter'] },
  { wave: 4, count: 20, interval: 0.8, speedMult: 1.3, types: ['mine', 'darter', 'splitter'] },
  { wave: 5, count: 24, interval: 0.7, speedMult: 1.45, types: ['mine', 'darter', 'splitter', 'elite'] },
  { wave: 6, count: 28, interval: 0.62, speedMult: 1.6, types: ['mine', 'darter', 'splitter', 'elite'] },
];

export function waveSpec(wave) {
  if (wave <= WAVE_TABLE.length) return WAVE_TABLE[wave - 1];
  const last = WAVE_TABLE[WAVE_TABLE.length - 1];
  return {
    wave,
    count: last.count + (wave - WAVE_TABLE.length) * 4,
    interval: Math.max(0.42, last.interval - (wave - WAVE_TABLE.length) * 0.04),
    speedMult: last.speedMult + (wave - WAVE_TABLE.length) * 0.12,
    types: last.types,
  };
}
