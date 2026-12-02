// Deterministic staged screenshot scenes behind ?shot=<scene>&seed=1.
// Each scene plays the REAL rules forward from a fresh world with a seeded
// autopilot (dodge, chase shards, keep firing), then stages the exact HUD
// numbers the scene is meant to show — same seed, same frame, every time.
import { FIELD, STEP } from './config.js';
import { makeEnemy, makeParticle, makePowerup, makeShard } from './entities.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { EVENT_OVER } from './world.js';

function autopilotInput(state) {
  const p = state.player;
  // Dodge the nearest threatening enemy, else chase the lowest shard, else centre.
  let threat = null;
  for (const e of state.enemies) {
    if (e.y < p.y && e.y > p.y - 260 && Math.abs(e.x - p.x) < 90 && (!threat || e.y > threat.y)) threat = e;
  }
  let tx = FIELD.width / 2;
  if (threat) tx = threat.x < p.x ? p.x + 140 : p.x - 140;
  else {
    let shard = null;
    for (const sh of state.shards) if (!shard || sh.y > shard.y) shard = sh;
    if (shard) tx = shard.x;
  }
  return {
    moveX: tx > p.x + 10 ? 1 : tx < p.x - 10 ? -1 : 0,
    moveY: 0, fire: true,
    pointerX: p.x, pointerY: p.y, pointerActive: false,
  };
}

function playForward(world, seconds) {
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.step(STEP, autopilotInput(world.state)) & EVENT_OVER) break;
  }
}

// Staged enemies stay clear of the HUD: below the score/combo band (y >= 170)
// and left of the WAVE readout (x <= 1010).
function seedEnemies(world, kinds) {
  kinds.forEach((kind, i) => {
    const e = makeEnemy(kind, 150 + i * 110 + world.rng.range(-25, 25), 170 + (i % 3) * 95, 1.2, world.rng);
    world.state.enemies.push(e);
  });
}

export function stageShot(name, world) {
  world.reset();
  if (name === 'title') {
    for (let i = 0; i < 5 / STEP; i += 1) world.step(STEP, { moveX: 0, moveY: 0, fire: false, pointerX: 640, pointerY: 600, pointerActive: false });
    return { screen: SCREEN_TITLE, best: 5230 };
  }
  if (name === 'frenzy') {
    playForward(world, 26);
    // Clear any autopilot enemy that drifted into the HUD band (top 140px).
    world.state.enemies = world.state.enemies.filter((e) => e.y >= 140);
    // Stage the WAVE 5 frenzy frame: shield on, big combo, dense field.
    const s = world.state;
    s.wave = 5;
    s.score = 4800;
    s.shardsCollected = 38;
    s.comboStreak = 15;
    s.comboMult = 6;
    s.bestCombo = 6;
    s.player.shield = true;
    s.player.rapidTimer = 5;
    s.player.magnetTimer = 3;
    seedEnemies(world, ['mine', 'darter', 'splitter', 'elite', 'mine', 'darter', 'elite', 'splitter']);
    for (let i = 0; i < 5; i += 1) s.shards.push(makeShard(300 + i * 140, 380 + (i % 2) * 60, world.rng));
    s.powerups.push(makePowerup(900, 300, 'magnet'));
    s.particles.push(...makeParticle(640, 260, '#ff2ea6', 22, world.rng));
    s.particles.push(...makeParticle(420, 200, '#22e6ff', 18, world.rng));
    return { screen: SCREEN_PLAY, best: s.score };
  }
  if (name === 'gameover') {
    playForward(world, 30);
    // Stage the GAME OVER panel with fixed final numbers.
    const s = world.state;
    s.score = 5230;
    s.wave = 6;
    s.shardsCollected = 47;
    s.bestCombo = 7;
    s.kills = 58;
    s.lives = 0;
    s.gameOver = true;
    s.hitReason = 'HIT BY MINE';
    return { screen: SCREEN_OVER, best: s.score };
  }
  // Default: cover — mid-play, WAVE 3, score ~1,250, combo x4, ship firing.
  playForward(world, 14);
  const s = world.state;
  s.wave = 3;
  s.score = 1250;
  s.shardsCollected = 12;
  s.comboStreak = 9;
  s.comboMult = 4;
  s.bestCombo = 4;
  s.lives = 3;
  seedEnemies(world, ['mine', 'darter', 'mine', 'splitter', 'darter']);
  for (let i = 0; i < 4; i += 1) s.shards.push(makeShard(360 + i * 150, 420 + (i % 2) * 50, world.rng));
  s.particles.push(...makeParticle(700, 240, '#ff2ea6', 14, world.rng));
  return { screen: SCREEN_PLAY, best: s.score };
}
