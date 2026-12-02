// VOIDHARVEST boot + fixed-step loop + screen state machine.
import { FIELD, STEP } from './config.js';
import { createAudio } from './audio.js';
import { makeStarfield } from './entities.js';
import { consumeFlags, createInput, readInput } from './input.js';
import { SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, drawGame } from './render.js';
import { stageShot } from './shots.js';
import { EVENT_HIT, EVENT_KILL, EVENT_OVER, EVENT_PICKUP, EVENT_POWERUP, EVENT_SHOOT, EVENT_WAVE, GameWorld } from './world.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 1) || 1;
const shotName = params.get('shot');
const world = new GameWorld(seed);
const stars = makeStarfield(seed);
const audio = createAudio();
const input = createInput();

let screen = SCREEN_TITLE;
let best = 0;
let time = 0;
let accumulator = 0;
let last = performance.now();

canvas.addEventListener('pointermove', (e) => input.onPointerMove(e, canvas));
canvas.addEventListener('pointerdown', (e) => { input.onPointerDown(e, canvas); audio.unlock(); onTap(); });
canvas.addEventListener('pointerup', () => input.onPointerUp());
window.addEventListener('keydown', (e) => { input.onKeyDown(e); audio.unlock(); });
window.addEventListener('keyup', (e) => input.onKeyUp(e));

function onTap() {
  if (screen === SCREEN_TITLE) startGame();
  else if (screen === SCREEN_OVER) restart();
}

function startGame() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.startMusic();
}

function restart() {
  world.reset();
  screen = SCREEN_PLAY;
  audio.startMusic();
}

function handleEvents(events) {
  if (events & EVENT_SHOOT) audio.shoot();
  if (events & EVENT_KILL) audio.explosion();
  if (events & EVENT_PICKUP) audio.pickup();
  if (events & EVENT_POWERUP) audio.powerup();
  if (events & EVENT_HIT) audio.hit();
  if (events & EVENT_WAVE) audio.waveStart();
  if (events & EVENT_OVER) { audio.gameOver(); audio.stopMusic(); best = Math.max(best, world.state.score); }
}

function frame(now) {
  const flags = consumeFlags(input);
  if (flags.mute) { const m = audio.toggleMute(); if (!m) audio.startMusic(); }
  if (screen === SCREEN_TITLE && (flags.enter || flags.restart)) startGame();
  else if (screen === SCREEN_OVER && (flags.enter || flags.restart)) restart();
  else if (screen === SCREEN_PLAY && flags.pause) screen = SCREEN_PAUSED;
  else if (screen === SCREEN_PAUSED && (flags.pause || flags.enter)) screen = SCREEN_PLAY;
  else if (screen === SCREEN_PAUSED && flags.restart) restart();

  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (screen === SCREEN_PLAY) {
    accumulator += dt;
    while (accumulator >= STEP) {
      const events = world.step(STEP, readInput(input));
      handleEvents(events);
      if (world.state.gameOver) { screen = SCREEN_OVER; break; }
      accumulator -= STEP;
    }
  }
  time += dt;
  drawGame(ctx, world, screen, stars, time, best, audio.isMuted());
  requestAnimationFrame(frame);
}

if (shotName) {
  // Screenshot mode: stage the scene once and draw that exact frame.
  const staged = stageShot(shotName, world);
  screen = staged.screen;
  best = staged.best;
  time = 12.5;
  drawGame(ctx, world, screen, stars, time, best, false);
  // Keep redrawing the same staged frame so virtual-time screenshots match.
  requestAnimationFrame(function still() {
    drawGame(ctx, world, screen, stars, time, best, false);
    requestAnimationFrame(still);
  });
} else {
  requestAnimationFrame(frame);
}
