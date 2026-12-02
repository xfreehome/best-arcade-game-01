# VOIDHARVEST — build evidence

## Tests

`node test/test.mjs` — **11 tests, all passed** (2026-12-02):

1. Wave escalation order (mines wave 1, darters 2, splitters 3, elites 5; count up, interval down, speed up)
2. Combo grows with kills/pickups then resets on hit
3. 3 hits = game over (with hit reason recorded)
4. Shield absorbs one hit: no life lost, shield gone, combo kept
5. Magnet (6s) and rapid (8s) timers count down and expire
6. Power-up drop: a drop appears within 60 kills; collecting grants it
7. Splitter splits into two minis when shot
8. Shard pickup adds score and `shardsCollected`
9. Determinism: same seed + same steps = identical state JSON
10. All 4 shot scenes reach their states (title / play / play / game-over)
11. Shot scenes carry the required HUD numbers (cover wave 3 / 1250 / x4 / 3 lives; frenzy wave 5 / 4800 / x6 / shield; game-over 5230 / wave 6 / 47 shards)

Also: `node --check` passes on every `game/src/*.js` file.

## Determinism

```sh
MAKEFUN_OUTPUT_DIR=/tmp/vh-out1 node main.ts
MAKEFUN_OUTPUT_DIR=/tmp/vh-out2 node main.ts
diff -r /tmp/vh-out1 /tmp/vh-out2   # clean — byte-identical
```

Re-run after the final `main.ts` doc edit: clean again. `dossier.json` is **776,367 bytes** (< 1.5 MiB cap).

## Network check

`grep -rInE "https?://|cdn|fonts.googleapis" game/` — no matches. The game loads nothing outside `game/`: no libraries, images, fonts, or network requests.

## Screenshots

Taken at 1280×720 PNG with the cached headless shell (`--headless --no-sandbox --disable-gpu --enable-unsafe-swiftshader --screenshot --window-size=1280,720 --virtual-time-budget=20000`, served by `node serve.ts`), each visually inspected after capture. All are < 256 KiB.

| File | Bytes | Shows |
|---|---|---|
| `screenshots/1-cover.png` | 117,277 | Cover: mid-play, WAVE 3, score 001250, 3 lives (top-left), COMBO x4, ship firing, mines + darters + splitter + shards |
| `screenshots/2-title.png` | 173,572 | Title screen: VOIDHARVEST, how to play, controls, best score, "PRESS ENTER OR CLICK TO LAUNCH" |
| `screenshots/3-frenzy.png` | 144,809 | WAVE 5 frenzy: score 004800, COMBO x6, SHIELD active + MAGNET 3s + RAPID 5s, elites, splitters, shards, particles |
| `screenshots/4-gameover.png` | 109,693 | GAME OVER panel: FINAL SCORE 5230, wave 6, 47 shards, best combo x7, 58 destroyed, restart hint |

Visual fixes applied after inspection: nebula blobs toned down (alpha 0.10 → 0.05), staged enemies kept out of the HUD band, frenzy HUD-zone enemies pruned, staged shard counts set (cover 12, frenzy 38) instead of 0.

## Vendor verification

`vendor/makefun-game.ts` sha256 `dc67187521b24025ff952f8c231485a6eb92d6d71d29edd2a08154ffb4376129` — matches the kit starter byte-for-byte. `LICENSE` (MIT) copied from the kit starter.
