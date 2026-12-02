// Keyboard + pointer input. One-shot action flags (pressed) are consumed by main.js
// each step so a single key press never fires twice.
export const KEY = {
  left: false, right: false, up: false, down: false, fire: false,
  pointerX: 640, pointerY: 600, pointerActive: false, pointerFire: false,
};

export function createInput() {
  const state = {
    keys: new Set(),
    pointerX: 640, pointerY: 600, pointerActive: false, pointerFire: false,
    pressedEnter: false, pressedRestart: false, pressedPause: false, pressedMute: false,
  };
  const codeMap = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'fire',
  };
  function onKeyDown(e) {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    state.keys.add(e.code);
    if (e.code === 'Enter') state.pressedEnter = true;
    if (e.code === 'KeyR') state.pressedRestart = true;
    if (e.code === 'KeyP') state.pressedPause = true;
    if (e.code === 'KeyM') state.pressedMute = true;
  }
  function onKeyUp(e) { state.keys.delete(e.code); }
  function onPointerMove(e, canvas) {
    const r = canvas.getBoundingClientRect();
    state.pointerX = ((e.clientX - r.left) / r.width) * 1280;
    state.pointerY = ((e.clientY - r.top) / r.height) * 720;
    state.pointerActive = true;
  }
  function onPointerDown(e, canvas) { onPointerMove(e, canvas); state.pointerFire = true; }
  function onPointerUp() { state.pointerFire = false; }
  return { state, codeMap, onKeyDown, onKeyUp, onPointerMove, onPointerDown, onPointerUp };
}

// Snapshot the live input into the plain object world.step() consumes.
export function readInput(input) {
  const k = input.state.keys;
  const has = (...codes) => codes.some((c) => k.has(c));
  return {
    moveX: (has('ArrowRight', 'KeyD') ? 1 : 0) - (has('ArrowLeft', 'KeyA') ? 1 : 0),
    moveY: (has('ArrowDown', 'KeyS') ? 1 : 0) - (has('ArrowUp', 'KeyW') ? 1 : 0),
    fire: has('Space') || input.state.pointerFire,
    pointerX: input.state.pointerX,
    pointerY: input.state.pointerY,
    pointerActive: input.state.pointerActive,
  };
}

// Consume one-shot flags after main.js has acted on them.
export function consumeFlags(input) {
  const f = {
    enter: input.state.pressedEnter, restart: input.state.pressedRestart,
    pause: input.state.pressedPause, mute: input.state.pressedMute,
  };
  input.state.pressedEnter = false;
  input.state.pressedRestart = false;
  input.state.pressedPause = false;
  input.state.pressedMute = false;
  return f;
}
