// All canvas drawing: starfield, entities, HUD, and the title / pause /
// game-over screens. Takes a world state and a canvas context; owns no state.
import { FIELD, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function glow(ctx, color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function drawStarfield(ctx, stars, time) {
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, PALETTE.bgDeep);
  g.addColorStop(0.6, PALETTE.bg);
  g.addColorStop(1, '#0a1030');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  for (const st of stars) {
    const y = (st.y + time * st.speed) % FIELD.height;
    const a = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.5 + st.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(st.x, y, st.size, st.size);
  }
  ctx.globalAlpha = 1;
  // Distant nebula blobs, drawn once per frame from fixed spots.
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = PALETTE.magenta;
  ctx.beginPath(); ctx.arc(220, 180, 130, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = PALETTE.cyan;
  ctx.beginPath(); ctx.arc(1080, 520, 150, 0, Math.PI * 2); ctx.fill();
  ctx.globalAlpha = 1;
}

function drawShipIcon(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -14); ctx.lineTo(10, 10); ctx.lineTo(0, 5); ctx.lineTo(-10, 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, -4, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, p, time) {
  if (p.invuln > 0 && Math.floor(time * 12) % 2 === 0) return; // blink while invulnerable
  const flick = 6 + Math.sin(time * 30) * 3;
  ctx.save();
  ctx.translate(p.x, p.y);
  glow(ctx, PALETTE.cyan, 18);
  // Engine flame.
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.moveTo(-6, 12); ctx.lineTo(0, 12 + flick + 8); ctx.lineTo(6, 12);
  ctx.closePath(); ctx.fill();
  // Hull.
  const grad = ctx.createLinearGradient(0, -18, 0, 14);
  grad.addColorStop(0, '#bdf6ff');
  grad.addColorStop(0.5, PALETTE.cyan);
  grad.addColorStop(1, '#0a7fa8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -20); ctx.lineTo(14, 12); ctx.lineTo(6, 8); ctx.lineTo(-6, 8); ctx.lineTo(-14, 12);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(0, -6, 4, 0, Math.PI * 2); ctx.fill();
  // Shield ring.
  if (p.shield) {
    ctx.strokeStyle = PALETTE.cyan;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(time * 5);
    ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

function drawEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);
  glow(ctx, e.color, e.flash > 0 ? 26 : 14);
  ctx.fillStyle = e.flash > 0 ? '#ffffff' : e.color;
  ctx.strokeStyle = e.color;
  ctx.lineWidth = 2;
  if (e.kind === 'mine') {
    // Spiked drift-mine.
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? e.radius + 7 : e.radius - 4;
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1a0512';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.42, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'darter') {
    ctx.beginPath();
    ctx.moveTo(0, e.radius); ctx.lineTo(e.radius * 0.8, -e.radius * 0.6);
    ctx.lineTo(0, -e.radius * 0.3); ctx.lineTo(-e.radius * 0.8, -e.radius * 0.6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 2, 3, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'splitter' || e.kind === 'mini') {
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2 + (e.kind === 'splitter' ? 0.3 : 0);
      ctx[i === 0 ? 'moveTo' : 'lineTo'](Math.cos(a) * e.radius, Math.sin(a) * e.radius);
    }
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5b00';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 0.45, 0, Math.PI * 2); ctx.stroke();
  } else { // elite
    ctx.beginPath();
    ctx.moveTo(0, -e.radius); ctx.lineTo(e.radius, 0); ctx.lineTo(0, e.radius); ctx.lineTo(-e.radius, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
    // HP pips.
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < e.hp; i += 1) ctx.fillRect(-12 + i * 9, -e.radius - 12, 6, 4);
  }
  ctx.restore();
}

function drawShard(ctx, sh) {
  ctx.save();
  ctx.translate(sh.x, sh.y);
  ctx.rotate(sh.spin);
  glow(ctx, PALETTE.gold, 12);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(6, 0); ctx.lineTo(0, 9); ctx.lineTo(-6, 0);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff7cc';
  ctx.beginPath(); ctx.moveTo(0, -4); ctx.lineTo(3, 0); ctx.lineTo(0, 4); ctx.lineTo(-3, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawPowerup(ctx, pu, time) {
  const colors = { shield: '#22e6ff', magnet: '#ff2ea6', rapid: '#3dff8e' };
  const letters = { shield: 'S', magnet: 'M', rapid: 'R' };
  const color = colors[pu.kind] || '#ffffff';
  ctx.save();
  ctx.translate(pu.x, pu.y + Math.sin(time * 4 + pu.t * 3) * 3);
  glow(ctx, color, 16);
  ctx.fillStyle = 'rgba(6,12,40,0.9)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, pu.radius, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = 'bold 17px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letters[pu.kind] || '?', 0, 1);
  ctx.restore();
}

function drawHud(ctx, s, muted) {
  // Score, big, top-centre.
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  glow(ctx, PALETTE.gold, 10);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 40px sans-serif';
  ctx.fillText(String(s.score).padStart(6, '0'), FIELD.width / 2, 48);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText('S C O R E', FIELD.width / 2, 68);
  // Combo meter under the score.
  if (s.comboMult > 1) {
    ctx.fillStyle = PALETTE.magenta;
    ctx.font = 'bold 22px sans-serif';
    glow(ctx, PALETTE.magenta, 10);
    ctx.fillText(`COMBO x${s.comboMult}`, FIELD.width / 2, 98);
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,46,166,0.35)';
    ctx.fillRect(FIELD.width / 2 - 60, 106, 120, 6);
    ctx.fillStyle = PALETTE.magenta;
    ctx.fillRect(FIELD.width / 2 - 60, 106, 120 * (s.comboStreak % 3) / 3 + 8, 6);
  }
  // Lives as ship icons, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.white;
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText('LIVES', 24, 30);
  for (let i = 0; i < s.lives; i += 1) drawShipIcon(ctx, 44 + i * 34, 52, 1.0, PALETTE.cyan);
  if (s.lives === 0) { ctx.fillStyle = PALETTE.red; ctx.fillText('—', 44, 58); }
  // Wave, top-right.
  ctx.textAlign = 'right';
  ctx.fillStyle = PALETTE.white;
  ctx.font = 'bold 26px sans-serif';
  glow(ctx, PALETTE.cyan, 8);
  ctx.fillText(`WAVE ${s.wave}`, FIELD.width - 24, 44);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.dim;
  ctx.font = 'bold 13px sans-serif';
  ctx.fillText(`SHARDS ${s.shardsCollected}`, FIELD.width - 24, 66);
  // Active power-ups with timers, under the wave.
  let py = 92;
  const p = s.player;
  ctx.font = 'bold 15px sans-serif';
  if (p.shield) { ctx.fillStyle = PALETTE.cyan; ctx.fillText('🛡 SHIELD', FIELD.width - 24, py); py += 22; }
  if (p.magnetTimer > 0) { ctx.fillStyle = PALETTE.magenta; ctx.fillText(`MAGNET ${p.magnetTimer.toFixed(0)}s`, FIELD.width - 24, py); py += 22; }
  if (p.rapidTimer > 0) { ctx.fillStyle = PALETTE.green; ctx.fillText(`RAPID ${p.rapidTimer.toFixed(0)}s`, FIELD.width - 24, py); py += 22; }
  if (muted) { ctx.fillStyle = PALETTE.dim; ctx.fillText('MUTED (M)', FIELD.width - 24, py); }
  // Hit reason banner, brief and centred.
  if (s.flash > 0 && s.hitReason) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, s.flash * 3);
    ctx.fillStyle = PALETTE.red;
    ctx.font = 'bold 30px sans-serif';
    glow(ctx, PALETTE.red, 14);
    ctx.fillText(s.hitReason, FIELD.width / 2, 150);
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawFloaters(ctx, s) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 17px sans-serif';
  for (const f of s.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.save();
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = PALETTE.cyan;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill(); ctx.stroke();
  ctx.restore();
}

function drawTitle(ctx, time, best) {
  ctx.save();
  ctx.textAlign = 'center';
  glow(ctx, PALETTE.cyan, 24);
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 72px sans-serif';
  ctx.fillText('VOIDHARVEST', FIELD.width / 2, 190);
  ctx.shadowBlur = 0;
  glow(ctx, PALETTE.magenta, 18);
  ctx.fillStyle = PALETTE.magenta;
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText('— NEON SALVAGE RUN —', FIELD.width / 2, 236);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.white;
  ctx.font = '20px sans-serif';
  ctx.fillText('Pilot your salvage skiff. Blast the mines, grab the star-shards,', FIELD.width / 2, 300);
  ctx.fillText('chain kills for combo — and do not get rammed.', FIELD.width / 2, 328);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 19px sans-serif';
  ctx.fillText('WASD / ARROWS or MOUSE to fly  •  SPACE or CLICK to shoot', FIELD.width / 2, 380);
  ctx.fillText('P pause  •  M mute  •  SHIELD / MAGNET / RAPID power-ups drop from wrecks', FIELD.width / 2, 408);
  if (best > 0) {
    ctx.fillStyle = PALETTE.dim;
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(`BEST SCORE  ${best}`, FIELD.width / 2, 448);
  }
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.white;
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', FIELD.width / 2, 510);
  ctx.restore();
}

function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,4,15,0.6)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 440, 250, 400, 190);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.white;
  ctx.font = 'bold 44px sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 320);
  ctx.fillStyle = PALETTE.dim;
  ctx.font = '20px sans-serif';
  ctx.fillText('Press P to resume', FIELD.width / 2, 368);
  ctx.fillText('Press R to restart', FIELD.width / 2, 398);
  ctx.restore();
}

function drawGameOver(ctx, s, time) {
  ctx.save();
  ctx.fillStyle = 'rgba(2,4,15,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  panel(ctx, 390, 130, 500, 430);
  ctx.textAlign = 'center';
  glow(ctx, PALETTE.red, 18);
  ctx.fillStyle = PALETTE.red;
  ctx.font = 'bold 54px sans-serif';
  ctx.fillText('GAME OVER', FIELD.width / 2, 205);
  ctx.shadowBlur = 0;
  ctx.fillStyle = PALETTE.gold;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 258);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 52px sans-serif';
  ctx.fillText(String(s.score), FIELD.width / 2, 318);
  ctx.fillStyle = PALETTE.white;
  ctx.font = '21px sans-serif';
  ctx.fillText(`Wave reached:  ${s.wave}`, FIELD.width / 2, 368);
  ctx.fillText(`Star-shards collected:  ${s.shardsCollected}`, FIELD.width / 2, 400);
  ctx.fillText(`Best combo:  x${Math.max(1, s.bestCombo)}`, FIELD.width / 2, 432);
  ctx.fillText(`Enemies destroyed:  ${s.kills}`, FIELD.width / 2, 464);
  const pulse = 0.65 + 0.35 * Math.sin(time * 4);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = PALETTE.cyan;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS R OR CLICK TO RESTART', FIELD.width / 2, 522);
  ctx.restore();
}

export function drawGame(ctx, world, screen, stars, time, best, muted) {
  const s = world.state;
  ctx.save();
  if (s.shake > 0) {
    const m = s.shake * 14;
    ctx.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
  }
  drawStarfield(ctx, stars, time);
  for (const sh of s.shards) drawShard(ctx, sh);
  for (const pu of s.powerups) drawPowerup(ctx, pu, time);
  for (const b of s.bullets) {
    ctx.save();
    glow(ctx, PALETTE.gold, 10);
    ctx.fillStyle = '#ffe98a';
    ctx.fillRect(b.x - 2.5, b.y - 10, 5, 20);
    ctx.restore();
  }
  for (const e of s.enemies) drawEnemy(ctx, e);
  for (const pt of s.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
  }
  ctx.globalAlpha = 1;
  if (!s.gameOver) drawPlayer(ctx, s.player, time);
  drawFloaters(ctx, s);
  ctx.restore();
  if (s.flash > 0) {
    ctx.fillStyle = `rgba(255, 30, 60, ${s.flash * 0.55})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(ctx, s, muted);
  if (screen === SCREEN_TITLE) drawTitle(ctx, time, best);
  if (screen === SCREEN_PAUSED) drawPaused(ctx);
  if (screen === SCREEN_OVER) drawGameOver(ctx, s, time);
}

export { drawShipIcon };
