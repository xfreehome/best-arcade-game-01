# VOIDHARVEST — Neon Salvage Run

[![make.fun](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/xfreehome/best-arcade-game-01/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/xfreehome/best-arcade-game-01/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original neon space arcade game for the make.fun competition **"Make the best arcade game"**. Pilot a salvage skiff through escalating waves of drift-mines, darters, splitters and elites. Blast wrecks, catch the star-shards that fall from them, chain kills into a combo up to x8, and grab SHIELD / MAGNET / RAPID power-ups — all while a near-miss pays you for flying dangerously close. Three lives, instant restart, and a clear reason shown for every death.

## How to play

- **Move:** WASD / arrow keys, or move the mouse (the ship eases toward the pointer)
- **Shoot:** Space, or hold the mouse button
- **Pause:** P — **Mute:** M — **Restart after game over:** R or click
- **Score:** kills (100–300 by enemy type, × combo) + star-shards (+25 each) + near-miss bonus (+25 when a mine slips past within a hair's breadth) + wave-clear bonus
- **Combo:** grows with consecutive kills and pickups, resets when you take a hit. Max x8.
- **Power-ups** drop from wrecks: SHIELD (absorbs one hit), MAGNET (pulls shards for 6s), RAPID (fast fire for 8s)

## Run it

```sh
node serve.ts        # play at http://localhost:8080
node test/test.mjs   # 11 headless logic tests
MAKEFUN_OUTPUT_DIR=out node main.ts   # build the submission bundle
```

No libraries, no images, no network, no build step — plain canvas + WebAudio synth, all drawn and sounded in code. Seeded RNG (mulberry32) makes every run with the same seed play identically.

## File map

| File | Job |
|---|---|
| `game/index.html` | Canvas page, loads `src/main.js` as a module |
| `game/src/config.js` | All tuning numbers, palette, wave table |
| `game/src/random.js` | Seeded mulberry32 RNG |
| `game/src/input.js` | Keyboard + pointer, one-shot action flags |
| `game/src/audio.js` | WebAudio synth SFX + bass pulse loop |
| `game/src/entities.js` | Player, enemies, bullets, shards, power-ups, particles |
| `game/src/waves.js` | Wave spawning + escalation schedule |
| `game/src/world.js` | Game state: score/combo/lives/wave, update, collisions |
| `game/src/render.js` | All canvas drawing incl. HUD + title/pause/game-over |
| `game/src/shots.js` | Deterministic staged screenshot scenes |
| `game/src/main.js` | Boot, fixed-step loop, screen state machine |
| `main.ts` | Hand-in program: copies `game/` + `screenshots/`, writes `dossier.json` |
| `serve.ts` | Tiny static dev server on port 8080 |
| `shots.json` | The 4 screenshot scenes |
| `test/test.mjs` | Headless node logic tests (no DOM) |
| `vendor/makefun-game.ts` | Kit library, copied byte-for-byte |

## License

MIT — see `LICENSE`.
