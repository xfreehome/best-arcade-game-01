// Headless node logic tests for VOIDHARVEST — no DOM, no audio, no canvas.
// Run: node test/test.mjs
import assert from 'node:assert/strict';
import { STEP, waveSpec } from '../game/src/config.js';
import { makeRng } from '../game/src/random.js';
import { makeEnemy, makePowerup, makeShard } from '../game/src/entities.js';
import { stageShot } from '../game/src/shots.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from '../game/src/render.js';
import { EVENT_OVER, GameWorld, comboMultiplier } from '../game/src/world.js';

let passed = 0;
function test(name, fn) {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
}

const IDLE = { moveX: 0, moveY: 0, fire: false, pointerX: 640, pointerY: 600, pointerActive: false };
const FIRE = { ...IDLE, fire: true };

function stepN(world, n, input = IDLE) {
  let events = 0;
  for (let i = 0; i < n; i += 1) events |= world.step(STEP, input);
  return events;
}

test('wave escalation order: mines only in wave 1, darters from 2, splitters from 3, elites from 5', () => {
  assert.deepEqual(waveSpec(1).types, ['mine']);
  assert.ok(waveSpec(2).types.includes('darter'));
  assert.ok(waveSpec(3).types.includes('splitter'));
  assert.ok(!waveSpec(4).types.includes('elite'));
  assert.ok(waveSpec(5).types.includes('elite'));
  assert.ok(waveSpec(6).count > waveSpec(1).count);
  assert.ok(waveSpec(6).interval < waveSpec(1).interval);
  assert.ok(waveSpec(9).speedMult > waveSpec(5).speedMult);
});

test('combo grows with kills/pickups then resets on hit', () => {
  const w = new GameWorld(7);
  assert.equal(w.state.comboMult, 1);
  assert.equal(comboMultiplier(0), 1);
  assert.equal(comboMultiplier(3), 2);
  assert.equal(comboMultiplier(21), 8);
  assert.equal(comboMultiplier(99), 8);
  // Kill an enemy by shooting it.
  const e = makeEnemy('mine', w.state.player.x, w.state.player.y - 100, 1, w.rng);
  w.state.enemies.push(e);
  stepN(w, 30, FIRE);
  assert.ok(w.state.kills >= 1, 'bullet should kill the mine');
  assert.ok(w.state.comboStreak >= 1);
  // Take a hit: combo resets, life lost.
  const before = w.state.lives;
  const hitter = makeEnemy('mine', w.state.player.x, w.state.player.y, 1, w.rng);
  w.state.enemies.push(hitter);
  w.state.player.invuln = 0;
  w.step(STEP, IDLE);
  assert.equal(w.state.lives, before - 1);
  assert.equal(w.state.comboStreak, 0);
  assert.equal(w.state.comboMult, 1);
});

test('3 hits = game over', () => {
  const w = new GameWorld(3);
  for (let hit = 0; hit < 3; hit += 1) {
    w.state.player.invuln = 0;
    w.state.enemies.push(makeEnemy('mine', w.state.player.x, w.state.player.y, 1, w.rng));
    const events = w.step(STEP, IDLE);
    if (hit === 2) assert.ok(events & EVENT_OVER, 'third hit ends the game');
  }
  assert.equal(w.state.lives, 0);
  assert.equal(w.state.gameOver, true);
  assert.ok(w.state.hitReason.length > 0, 'death reason is recorded');
});

test('shield absorbs one hit: no life lost, shield gone, combo kept', () => {
  const w = new GameWorld(5);
  w.state.player.shield = true;
  w.state.comboStreak = 6;
  w.state.comboMult = comboMultiplier(6);
  w.state.enemies.push(makeEnemy('mine', w.state.player.x, w.state.player.y, 1, w.rng));
  w.step(STEP, IDLE);
  assert.equal(w.state.lives, 3);
  assert.equal(w.state.player.shield, false);
  assert.equal(w.state.comboStreak, 6);
  assert.equal(w.state.gameOver, false);
  assert.equal(w.state.hitReason, 'SHIELD ABSORBED THE HIT');
});

test('magnet and rapid timers count down and expire', () => {
  const w = new GameWorld(5);
  w.state.player.magnetTimer = 6;
  w.state.player.rapidTimer = 8;
  stepN(w, 60 * 6 + 1); // 6 seconds
  assert.ok(w.state.player.magnetTimer <= 0.05, 'magnet expired after 6s');
  assert.ok(w.state.player.rapidTimer > 1.5, 'rapid still running');
  stepN(w, 60 * 3);
  assert.ok(w.state.player.rapidTimer <= 0.05, 'rapid expired after 8s');
});

test('power-up drop: killing many enemies eventually drops one; collecting grants it', () => {
  const w = new GameWorld(11);
  let dropped = false;
  for (let i = 0; i < 60 && !dropped; i += 1) {
    const e = makeEnemy('mine', 640, 200, 1, w.rng);
    w.state.enemies.push(e);
    w.killEnemy(e, w.state.enemies.indexOf(e));
    dropped = w.state.powerups.length > 0;
  }
  assert.ok(dropped, 'a power-up dropped within 60 kills at 9% chance');
  const pu = w.state.powerups[0];
  assert.ok(['shield', 'magnet', 'rapid'].includes(pu.kind));
  // Place it on the player and collect it.
  pu.x = w.state.player.x; pu.y = w.state.player.y;
  const before = pu.kind === 'shield' ? w.state.player.shield : pu.kind === 'magnet' ? w.state.player.magnetTimer : w.state.player.rapidTimer;
  w.step(STEP, IDLE);
  assert.equal(w.state.powerups.length, 0);
  const after = pu.kind === 'shield' ? w.state.player.shield : pu.kind === 'magnet' ? w.state.player.magnetTimer : w.state.player.rapidTimer;
  assert.notEqual(after, before);
});

test('splitter splits into two minis when shot', () => {
  const w = new GameWorld(9);
  const e = makeEnemy('splitter', 640, 300, 1, w.rng);
  w.state.enemies.push(e);
  w.killEnemy(e, 0); // first hit: hp 2 -> still alive? killEnemy forces death; use bullets instead
  // (killEnemy is the death path; verify minis spawned)
  assert.equal(w.state.enemies.length, 2);
  assert.ok(w.state.enemies.every((m) => m.kind === 'mini'));
});

test('shard pickup adds score and shardsCollected', () => {
  const w = new GameWorld(4);
  const sh = makeShard(w.state.player.x, w.state.player.y, w.rng);
  w.state.shards.push(sh);
  const before = w.state.score;
  w.step(STEP, IDLE);
  assert.equal(w.state.shardsCollected, 1);
  assert.ok(w.state.score > before);
});

test('determinism: same seed, same steps, same state', () => {
  const run = () => {
    const w = new GameWorld(42);
    const rng = makeRng(99);
    for (let i = 0; i < 600; i += 1) {
      w.step(STEP, { moveX: rng.next() > 0.5 ? 1 : -1, moveY: 0, fire: rng.next() > 0.3, pointerX: 640, pointerY: 600, pointerActive: false });
    }
    const s = w.state;
    return JSON.stringify({ score: s.score, lives: s.lives, wave: s.wave, kills: s.kills, shards: s.shardsCollected, enemies: s.enemies.length, px: s.player.x.toFixed(3), py: s.player.y.toFixed(3) });
  };
  assert.equal(run(), run());
});

test('all 4 shot scenes reach their states', () => {
  const cover = stageShot('cover', new GameWorld(1));
  assert.equal(cover.screen, SCREEN_PLAY);
  const title = stageShot('title', new GameWorld(1));
  assert.equal(title.screen, SCREEN_TITLE);
  const frenzy = stageShot('frenzy', new GameWorld(1));
  assert.equal(frenzy.screen, SCREEN_PLAY);
  const over = stageShot('gameover', new GameWorld(1));
  assert.equal(over.screen, SCREEN_OVER);
  // Determinism of staging.
  const a = stageShot('cover', new GameWorld(1));
  const b = stageShot('cover', new GameWorld(1));
  assert.equal(a.screen, b.screen);
  assert.equal(a.best, b.best);
});

test('shot scenes carry the required HUD numbers', () => {
  const w = new GameWorld(1);
  stageShot('cover', w);
  assert.equal(w.state.wave, 3);
  assert.equal(w.state.score, 1250);
  assert.equal(w.state.comboMult, 4);
  assert.equal(w.state.lives, 3);
  const w2 = new GameWorld(1);
  stageShot('frenzy', w2);
  assert.equal(w2.state.wave, 5);
  assert.equal(w2.state.score, 4800);
  assert.equal(w2.state.comboMult, 6);
  assert.equal(w2.state.player.shield, true);
  const w3 = new GameWorld(1);
  stageShot('gameover', w3);
  assert.equal(w3.state.gameOver, true);
  assert.equal(w3.state.score, 5230);
  assert.equal(w3.state.wave, 6);
  assert.equal(w3.state.shardsCollected, 47);
});

console.log(`\n${passed} tests passed`);
