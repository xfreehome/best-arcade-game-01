// Game state: score/combo/lives/wave, update, collisions, win/lose.
// DOM-free and audio-free so node tests can drive it headlessly.
import { COMBO, FIELD, PLAYER, POWERUP, SHARD } from './config.js';
import { makeRng } from './random.js';
import {
  KIND_ELITE, KIND_MINI, KIND_SPLITTER, makeBullet, makeEnemy, makeFloater,
  makeParticle, makePlayer, makePowerup, makeShard,
} from './entities.js';
import { advanceWave, startWave, updateWaves } from './waves.js';

export const EVENT_NONE = 0;
export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_WAVE = 4;
export const EVENT_POWERUP = 8;
export const EVENT_SHOOT = 16;
export const EVENT_KILL = 32;
export const EVENT_PICKUP = 64;

export function comboMultiplier(streak) {
  return Math.min(COMBO.maxMult, 1 + Math.floor(streak / COMBO.streakPerMult));
}

export class GameWorld {
  constructor(seed = 1) {
    this.seed = seed;
    this.rng = makeRng(seed);
    this.reset();
  }

  reset() {
    this.rng = makeRng(this.seed);
    this.state = {
      score: 0, lives: PLAYER.lives, wave: 1, shardsCollected: 0,
      comboStreak: 0, comboMult: 1, bestCombo: 0, kills: 0,
      player: makePlayer(),
      enemies: [], bullets: [], shards: [], powerups: [], particles: [], floaters: [],
      spawnQueue: 0, spawnTimer: 0, spawnInterval: 1, speedMult: 1, waveTypes: ['mine'],
      waveActive: false, gameOver: false, hitReason: '', shake: 0, flash: 0,
      elapsed: 0, nearMisses: 0, shotsFired: 0,
    };
    startWave(this);
  }

  addScore(base, x, y, label) {
    const s = this.state;
    const gained = base * s.comboMult;
    s.score += gained;
    if (x !== undefined) s.floaters.push(makeFloater(x, y, `+${gained}${label ? ' ' + label : ''}`, '#ffd23e'));
    return gained;
  }

  bumpCombo() {
    const s = this.state;
    s.comboStreak += 1;
    s.comboMult = comboMultiplier(s.comboStreak);
    if (s.comboMult > s.bestCombo) s.bestCombo = s.comboMult;
  }

  killEnemy(enemy, index) {
    const s = this.state;
    s.enemies.splice(index, 1);
    s.kills += 1;
    this.bumpCombo();
    this.addScore(enemy.score, enemy.x, enemy.y);
    s.particles.push(...makeParticle(enemy.x, enemy.y, enemy.color, enemy.kind === KIND_ELITE ? 26 : 16, this.rng));
    // Splitters burst into two minis.
    if (enemy.kind === KIND_SPLITTER) {
      for (const dx of [-26, 26]) {
        const mini = makeEnemy(KIND_MINI, Math.max(30, Math.min(FIELD.width - 30, enemy.x + dx)), enemy.y, s.speedMult, this.rng);
        mini.vy = 210 * s.speedMult;
        s.enemies.push(mini);
      }
    }
    // Star-shards fall from the wreck.
    const n = enemy.kind === KIND_ELITE ? 3 : enemy.kind === KIND_SPLITTER ? 2 : 1;
    for (let i = 0; i < n; i += 1) s.shards.push(makeShard(enemy.x + this.rng.range(-14, 14), enemy.y, this.rng));
    // Occasional power-up drop.
    if (this.rng.chance(POWERUP.dropChance)) {
      const kind = this.rng.pick(['shield', 'magnet', 'rapid']);
      s.powerups.push(makePowerup(enemy.x, enemy.y, kind));
    }
    return EVENT_KILL;
  }

  applyHit(enemy) {
    const s = this.state;
    const p = s.player;
    if (p.invuln > 0 || s.gameOver) return EVENT_NONE;
    const label = enemy.kind === 'mine' ? 'HIT BY MINE' : enemy.kind === 'darter' ? 'RAMMED BY DARTER' : enemy.kind === 'elite' ? 'HIT BY ELITE' : enemy.kind === 'splitter' ? 'HIT BY SPLITTER' : 'HIT BY MINI';
    if (p.shield) {
      p.shield = false;
      p.invuln = 1.2;
      s.hitReason = 'SHIELD ABSORBED THE HIT';
      s.floaters.push(makeFloater(p.x, p.y - 40, 'SHIELD DOWN!', '#22e6ff'));
      s.particles.push(...makeParticle(p.x, p.y, '#22e6ff', 20, this.rng));
      return EVENT_HIT;
    }
    s.lives -= 1;
    s.comboStreak = 0;
    s.comboMult = 1;
    p.invuln = PLAYER.invulnTime;
    s.shake = 0.45;
    s.flash = 0.35;
    s.hitReason = label;
    s.floaters.push(makeFloater(p.x, p.y - 46, label, '#ff3b4e'));
    s.particles.push(...makeParticle(p.x, p.y, '#ff3b4e', 30, this.rng));
    if (s.lives <= 0) {
      s.lives = 0;
      s.gameOver = true;
      s.particles.push(...makeParticle(p.x, p.y, '#ffd23e', 40, this.rng));
      return EVENT_HIT | EVENT_OVER;
    }
    return EVENT_HIT;
  }

  collectShard(shard, index) {
    const s = this.state;
    s.shards.splice(index, 1);
    s.shardsCollected += 1;
    this.bumpCombo();
    this.addScore(SHARD.value, shard.x, shard.y, 'SHARD');
    s.particles.push(...makeParticle(shard.x, shard.y, '#ffd23e', 6, this.rng));
    return EVENT_PICKUP;
  }

  collectPowerup(pu, index) {
    const s = this.state;
    s.powerups.splice(index, 1);
    const p = s.player;
    if (pu.kind === 'shield') p.shield = true;
    if (pu.kind === 'magnet') p.magnetTimer = POWERUP.magnetSeconds;
    if (pu.kind === 'rapid') p.rapidTimer = POWERUP.rapidSeconds;
    const label = pu.kind === 'shield' ? 'SHIELD UP' : pu.kind === 'magnet' ? 'MAGNET 6s' : 'RAPID FIRE 8s';
    s.floaters.push(makeFloater(p.x, p.y - 40, label, '#3dff8e'));
    return EVENT_POWERUP;
  }

  step(dt, input) {
    const s = this.state;
    if (s.gameOver) return EVENT_NONE;
    s.elapsed += dt;
    let events = EVENT_NONE;
    const p = s.player;

    // --- timers ---
    p.invuln = Math.max(0, p.invuln - dt);
    p.magnetTimer = Math.max(0, p.magnetTimer - dt);
    p.rapidTimer = Math.max(0, p.rapidTimer - dt);
    p.fireCooldown -= dt;
    s.shake = Math.max(0, s.shake - dt);
    s.flash = Math.max(0, s.flash - dt);

    // --- player movement: keys, or ease toward the pointer ---
    const accel = PLAYER.accel * dt;
    if (input.moveX !== 0) p.vx += input.moveX * accel;
    if (input.moveY !== 0) p.vy += input.moveY * accel;
    if (input.pointerActive && input.moveX === 0 && input.moveY === 0) {
      const dx = input.pointerX - p.x;
      const dy = input.pointerY - p.y;
      p.vx += dx * 6 * dt * 10;
      p.vy += dy * 6 * dt * 10;
    }
    p.vx *= Math.pow(0.0001, dt); // snappy damping
    p.vy *= Math.pow(0.0001, dt);
    const sp = Math.hypot(p.vx, p.vy);
    const max = PLAYER.speed;
    if (sp > max) { p.vx = (p.vx / sp) * max; p.vy = (p.vy / sp) * max; }
    p.x = Math.max(24, Math.min(FIELD.width - 24, p.x + p.vx * dt));
    p.y = Math.max(80, Math.min(FIELD.height - 24, p.y + p.vy * dt));

    // --- firing ---
    if (input.fire && p.fireCooldown <= 0) {
      s.bullets.push(makeBullet(p.x, p.y - 24));
      p.fireCooldown = p.rapidTimer > 0 ? 0.09 : PLAYER.fireCooldown;
      s.shotsFired += 1;
      events |= EVENT_SHOOT;
    }

    // --- bullets ---
    for (let i = s.bullets.length - 1; i >= 0; i -= 1) {
      const b = s.bullets[i];
      b.y += b.vy * dt;
      if (b.y < -12) s.bullets.splice(i, 1);
    }

    // --- enemies ---
    for (const e of s.enemies) {
      e.t += dt;
      e.flash = Math.max(0, (e.flash || 0) - dt);
      if (e.kind === 'darter') {
        e.x = e.baseX + Math.sin(e.t * 3.2 + e.phase) * e.sway;
        e.x = Math.max(20, Math.min(FIELD.width - 20, e.x));
      }
      e.y += e.vy * dt;
    }

    // --- bullets vs enemies ---
    for (let bi = s.bullets.length - 1; bi >= 0; bi -= 1) {
      const b = s.bullets[bi];
      let hit = false;
      for (let ei = s.enemies.length - 1; ei >= 0; ei -= 1) {
        const e = s.enemies[ei];
        const dx = b.x - e.x;
        const dy = b.y - e.y;
        if (dx * dx + dy * dy < (b.radius + e.radius) * (b.radius + e.radius)) {
          e.hp -= 1;
          e.flash = 0.08;
          hit = true;
          if (e.hp <= 0) events |= this.killEnemy(e, ei);
          break;
        }
      }
      if (hit) s.bullets.splice(bi, 1);
    }

    // --- near-miss: a mine slips past within a hair's breadth ---
    for (const e of s.enemies) {
      if (e.nearMissDone || e.y < p.y) continue;
      e.nearMissDone = true;
      const gap = Math.abs(e.x - p.x);
      if (gap > COMBO.nearMissMinGap && gap < COMBO.nearMissMaxGap && p.invuln <= 0) {
        s.nearMisses += 1;
        s.score += COMBO.nearMissBonus;
        s.floaters.push(makeFloater(p.x, p.y - 44, `NEAR MISS +${COMBO.nearMissBonus}`, '#22e6ff'));
        events |= EVENT_PICKUP;
      }
    }

    // --- enemies that reach the bottom drift off (no penalty, they missed you) ---
    for (let i = s.enemies.length - 1; i >= 0; i -= 1) {
      if (s.enemies[i].y > FIELD.height + 40) s.enemies.splice(i, 1);
    }

    // --- player vs enemies ---
    if (p.invuln <= 0) {
      for (let i = s.enemies.length - 1; i >= 0; i -= 1) {
        const e = s.enemies[i];
        const dx = e.x - p.x;
        const dy = e.y - p.y;
        if (dx * dx + dy * dy < (e.radius + p.radius - 6) * (e.radius + p.radius - 6)) {
          s.enemies.splice(i, 1);
          s.particles.push(...makeParticle(e.x, e.y, e.color, 18, this.rng));
          events |= this.applyHit(e);
          break;
        }
      }
    }

    // --- shards ---
    for (let i = s.shards.length - 1; i >= 0; i -= 1) {
      const sh = s.shards[i];
      if (p.magnetTimer > 0) {
        const dx = p.x - sh.x;
        const dy = p.y - sh.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < SHARD.magnetRadius) { sh.vx += (dx / d) * SHARD.magnetSpeed * dt * 4; sh.vy += (dy / d) * SHARD.magnetSpeed * dt * 4; }
      }
      sh.x += sh.vx * dt;
      sh.y += sh.vy * dt;
      sh.spin += dt * 4;
      if (sh.y > FIELD.height + 20) { s.shards.splice(i, 1); continue; }
      const dx = sh.x - p.x;
      const dy = sh.y - p.y;
      if (dx * dx + dy * dy < (sh.radius + p.radius) * (sh.radius + p.radius)) {
        events |= this.collectShard(sh, i);
      }
    }

    // --- power-ups ---
    for (let i = s.powerups.length - 1; i >= 0; i -= 1) {
      const pu = s.powerups[i];
      pu.t += dt;
      pu.y += pu.vy * dt;
      if (pu.y > FIELD.height + 20) { s.powerups.splice(i, 1); continue; }
      const dx = pu.x - p.x;
      const dy = pu.y - p.y;
      if (dx * dx + dy * dy < (pu.radius + p.radius) * (pu.radius + p.radius)) {
        events |= this.collectPowerup(pu, i);
      }
    }

    // --- particles & floaters ---
    for (let i = s.particles.length - 1; i >= 0; i -= 1) {
      const pt = s.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) s.particles.splice(i, 1);
    }
    for (let i = s.floaters.length - 1; i >= 0; i -= 1) {
      const f = s.floaters[i];
      f.y -= 34 * dt;
      f.life -= dt * 0.9;
      if (f.life <= 0) s.floaters.splice(i, 1);
    }

    // --- waves ---
    if (updateWaves(this, dt)) {
      advanceWave(this);
      events |= EVENT_WAVE;
    }
    return events;
  }
}
