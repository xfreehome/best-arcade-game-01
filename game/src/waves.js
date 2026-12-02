// Wave spawning + escalation schedule. Pure logic: given the world state and a
// seeded RNG it decides what spawns, when, and when a wave is cleared.
import { FIELD, waveSpec } from './config.js';
import { makeEnemy } from './entities.js';

export function startWave(world) {
  const spec = waveSpec(world.state.wave);
  world.state.spawnQueue = spec.count;
  world.state.spawnTimer = 0.6;
  world.state.spawnInterval = spec.interval;
  world.state.speedMult = spec.speedMult;
  world.state.waveTypes = spec.types;
  world.state.waveActive = true;
}

export function pickEnemyKind(world) {
  const types = world.state.waveTypes;
  const r = world.rng.next();
  // Mines stay common; elites stay rare even when unlocked.
  if (types.includes('elite') && r < 0.14) return 'elite';
  if (types.includes('splitter') && r < 0.34) return 'splitter';
  if (types.includes('darter') && r < 0.62) return 'darter';
  return 'mine';
}

export function spawnOneEnemy(world) {
  const kind = pickEnemyKind(world);
  const x = world.rng.range(50, FIELD.width - 50);
  const e = makeEnemy(kind, x, -30, world.state.speedMult, world.rng);
  world.state.enemies.push(e);
  return e;
}

// Advance spawning; returns true the moment the wave is fully cleared.
export function updateWaves(world, dt) {
  const s = world.state;
  if (s.gameOver) return false;
  if (s.spawnQueue > 0) {
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      spawnOneEnemy(world);
      s.spawnQueue -= 1;
      s.spawnTimer = s.spawnInterval * world.rng.range(0.75, 1.25);
    }
    return false;
  }
  if (s.enemies.length === 0 && s.waveActive) {
    s.waveActive = false;
    return true; // wave cleared
  }
  return false;
}

// Called when a wave is cleared: bonus, next wave, fresh spawn queue.
export function advanceWave(world) {
  const s = world.state;
  const bonus = 100 * s.wave;
  s.score += bonus;
  s.floaters.push({ x: FIELD.width / 2, y: 300, text: `WAVE ${s.wave} CLEAR  +${bonus}`, color: '#3dff8e', life: 1.6 });
  s.wave += 1;
  startWave(world);
}
