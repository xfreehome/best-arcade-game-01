// WebAudio synth SFX + a quiet bass pulse loop. No audio files, no network.
// Everything is guarded: with no AudioContext (headless screenshots) every call is a no-op.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch { return null; }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* audio is decoration; never break the game */ }
  }

  function noise(dur, vol, delay = 0) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + delay;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = buf;
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(gain).connect(ac.destination);
      src.start(t0);
    } catch { /* ignore */ }
  }

  const sfx = {
    unlock() { ensure(); if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {}); },
    shoot() { tone(880, 0.09, 'square', 0.05, 320); },
    explosion() { noise(0.35, 0.22); tone(160, 0.3, 'sawtooth', 0.12, 40); },
    pickup() { tone(1320, 0.08, 'sine', 0.09, 1980); },
    powerup() { tone(523, 0.1, 'triangle', 0.12); tone(784, 0.12, 'triangle', 0.12, null, 0.09); tone(1046, 0.16, 'triangle', 0.12, null, 0.18); },
    hit() { noise(0.4, 0.28); tone(220, 0.4, 'sawtooth', 0.16, 55); },
    waveStart() { tone(392, 0.12, 'triangle', 0.1); tone(523, 0.12, 'triangle', 0.1, null, 0.11); tone(659, 0.2, 'triangle', 0.1, null, 0.22); },
    gameOver() { tone(392, 0.25, 'sawtooth', 0.12, 370); tone(311, 0.25, 'sawtooth', 0.12, 294, 0.24); tone(233, 0.6, 'sawtooth', 0.12, 110, 0.48); },
    nearMiss() { tone(1560, 0.06, 'sine', 0.06, 2100); },
  };

  function startMusic() {
    if (musicTimer || muted) return;
    const bass = [55, 55, 65.41, 49];
    musicTimer = setInterval(() => {
      if (muted) return;
      const f = bass[musicStep % bass.length];
      tone(f, 0.5, 'sine', 0.05);
      tone(f * 2, 0.18, 'triangle', 0.02, null, 0.25);
      musicStep += 1;
    }, 500);
  }
  function stopMusic() { if (musicTimer) { clearInterval(musicTimer); musicTimer = null; } }
  function toggleMute() {
    muted = !muted;
    if (muted) stopMusic();
    return muted;
  }
  function isMuted() { return muted; }
  return { ...sfx, startMusic, stopMusic, toggleMute, isMuted };
}
