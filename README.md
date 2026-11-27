[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/smarttochoice/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/smarttochoice/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

# Turkey Run — The Great Escape

An entry for the [turkey-run-game-01 bounty on make.fun](https://make.fun/bounty/turkey-run-game-01): a complete, original turkey escape game that
plays offline in a desktop browser from its own files.

You are a turkey on the morning of Thanksgiving. The farmer is coming for
you. Grab 5 corn to unlock the forest gate, dodge the farmer, the hot oven
and the flying carving knives, then reach the gate and escape to the forest.

## How to play

- **WASD / arrow keys** — run
- **ENTER** — start · **R** — restart · **P** — pause · **M** — mute

Score comes from corn (+10 each) and distance run; every 100 m the farmer
gets faster and the knives fly more often. Three lives: a hit from the
farmer, a knife or the oven costs one. Reaching the open gate pays +200 and
ends the run an escape.

## Play it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Screenshots are staged deterministically with `?shot=start|play|chase|end`
(see `shots.json`); `node tools/verify.mjs` boots the game in headless
Chromium, plays it for real, and takes the screenshots.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to `/output` and writes `/output/dossier.json` with the
vendored make.fun library.

## Files

- `game/index.html`, `game/src/*.js` — the game (canvas, no libraries, no
  network): `main.js` (loop + rules), `entities.js` (turkey, farmer,
  knives), `world.js` (the farmyard), `render.js` (all drawing),
  `input.js` (keyboard), `audio.js` (synthesized beeps), `random.js`
  (seeded RNG), `shots.js` (staged screenshot states).
- `main.ts` — the entry program; `serve.ts` — local static server;
  `vendor/makefun-game.ts` — the kit's copy, unchanged;
  `screenshots/` — 4 real renders of the game's own code;
  `tools/verify.mjs` — boot + playtest + screenshots harness.
