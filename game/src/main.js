// Turkey Run — The Great Escape: the game loop, the rules of a run, and the
// state machine (title -> play -> paused -> over). A run: steer the turkey,
// collect 5 corn to unlock the forest gate, dodge the farmer, the hot oven
// and the flying carving knives, then reach the gate to escape.
import { createInput } from './input.js';
import { mulberry32, range, clamp } from './random.js';
import { sfx, setMuted, isMuted } from './audio.js';
import { ARENA, GATE, OVEN, pointInRect, randomOpenSpot } from './world.js';
import {
  makeTurkey,
  makeFarmer,
  updateTurkey,
  updateFarmer,
  spawnKnife,
  updateKnives,
  circlesTouch,
} from './entities.js';
import { drawGame } from './render.js';
import { stagedState } from './shots.js';

const BEST_KEY = 'turkey-run-best-v1';
const CORN_ON_FIELD = 6;
const CORN_TO_UNLOCK = 5;

function loadBest() {
  try {
    return Number(window.localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // A browser that blocks storage still plays fine without a best score.
  }
}

function newRun(seed) {
  const rng = mulberry32(seed);
  const turkey = makeTurkey(640, 620);
  const farmer = makeFarmer(640, 120);
  const corns = [];
  const keepOut = [
    { x: turkey.x, y: turkey.y, d: 120 },
    { x: farmer.x, y: farmer.y, d: 120 },
  ];
  for (let i = 0; i < CORN_ON_FIELD; i++) {
    const spot = randomOpenSpot(rng, 12, [
      ...keepOut,
      ...corns.map((c) => ({ x: c.x, y: c.y, d: 50 })),
    ]);
    corns.push({ x: spot.x, y: spot.y, r: 12, bob: range(rng, 0, Math.PI * 2) });
  }
  return {
    screen: 'title',
    overKind: null,
    time: 0,
    score: 0,
    distanceM: 0,
    level: 1,
    lives: 3,
    cornGot: 0,
    cornNeeded: CORN_TO_UNLOCK,
    turkey,
    farmer,
    knives: [],
    corns,
    knifeTimer: 2.0,
    shake: 0,
    toast: null,
    toastT: 0,
    frozen: false,
    best: loadBest(),
    rng,
  };
}

function recordBest(state) {
  if (state.score > state.best) {
    state.best = state.score;
    saveBest(state.best);
  }
}

// A hit costs one life, knocks the turkey away from the danger and grants a
// short invulnerability so one mistake is never two.
function takeHit(state, fromX, fromY) {
  const t = state.turkey;
  state.lives -= 1;
  state.shake = 0.35;
  sfx.hit();
  const dx = t.x - fromX;
  const dy = t.y - fromY;
  const d = Math.hypot(dx, dy) || 1;
  t.x = clamp(t.x + (dx / d) * 90, t.r, ARENA.w - t.r);
  t.y = clamp(t.y + (dy / d) * 90, t.r, ARENA.h - t.r);
  t.invuln = 1.5;
  if (state.lives <= 0) {
    state.overKind = 'caught';
    state.screen = 'over';
    sfx.caught();
    recordBest(state);
  }
}

function update(state, input, dt) {
  state.time += dt;
  if (state.shake > 0) state.shake -= dt;
  if (state.toastT > 0) state.toastT -= dt;
  const t = state.turkey;
  const px = t.x;
  const py = t.y;
  updateTurkey(t, input, dt);
  state.distanceM += Math.hypot(t.x - px, t.y - py) / 50;
  const level = 1 + Math.floor(state.distanceM / 100);
  if (level !== state.level) {
    state.level = level;
    state.toast = `LEVEL ${level} — the farmer gets faster!`;
    state.toastT = 2;
    sfx.level();
  }
  updateFarmer(state.farmer, t, dt, state.level);
  state.knifeTimer -= dt;
  if (state.knifeTimer <= 0) {
    state.knives.push(spawnKnife(state.rng, t.x, t.y));
    state.knifeTimer = Math.max(1.1, 2.2 - state.level * 0.25);
  }
  updateKnives(state.knives, dt);
  // Corn: collect it, grow the score, and plant a fresh cob elsewhere.
  for (let i = state.corns.length - 1; i >= 0; i--) {
    const c = state.corns[i];
    if (Math.hypot(t.x - c.x, t.y - c.y) < t.r + c.r) {
      state.corns.splice(i, 1);
      state.cornGot += 1;
      sfx.pickup();
      const spot = randomOpenSpot(state.rng, 12, [
        { x: t.x, y: t.y, d: 100 },
        { x: state.farmer.x, y: state.farmer.y, d: 100 },
        ...state.corns.map((o) => ({ x: o.x, y: o.y, d: 50 })),
      ]);
      state.corns.push({ x: spot.x, y: spot.y, r: 12, bob: 0 });
      if (state.cornGot === state.cornNeeded) {
        state.toast = 'GATE OPEN — run for the forest!';
        state.toastT = 2.5;
        sfx.gate();
      }
    }
  }
  state.score = state.cornGot * 10 + Math.floor(state.distanceM);
  // Hits: the farmer, a flying knife, or the hot oven — each costs a life.
  if (t.invuln <= 0) {
    if (circlesTouch(t, state.farmer, 4)) {
      takeHit(state, state.farmer.x, state.farmer.y);
      return;
    }
    for (const k of state.knives) {
      if (k.arm <= 0 && circlesTouch(t, k, 2)) {
        takeHit(state, k.x, k.y);
        return;
      }
    }
    if (pointInRect(t.x, t.y, OVEN, -6)) {
      takeHit(state, OVEN.x + OVEN.w / 2, OVEN.y + OVEN.h / 2);
      return;
    }
  }
  // The way out: reach the open gate and the run is an escape.
  if (state.cornGot >= state.cornNeeded && pointInRect(t.x, t.y, GATE, -8)) {
    state.score += 200;
    state.overKind = 'escaped';
    state.screen = 'over';
    sfx.escaped();
    recordBest(state);
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = Number(params.get('seed') ?? 1) || 1;
  const shot = params.get('shot');
  const input = createInput();
  let state = newRun(seed);
  if (shot) {
    // A screenshot run: stage an exact frozen moment instead of playing.
    const staged = stagedState(shot, seed);
    if (staged) {
      Object.assign(state, staged);
      state.rng = mulberry32(seed);
    }
  }
  const status = document.getElementById('status');
  const announce = (msg) => {
    if (status) status.textContent = msg;
  };
  const startRun = () => {
    const keepBest = state.best;
    state = newRun(seed);
    state.best = keepBest;
    state.screen = 'play';
    announce('Run started. Collect 5 corn, then reach the forest gate.');
    sfx.click();
  };
  window.__game = {
    get screen() {
      return state.screen;
    },
    get state() {
      return state;
    },
    debug: {
      start: startRun,
      teleport(x, y) {
        state.turkey.x = x;
        state.turkey.y = y;
      },
      setLives(n) {
        state.lives = n;
      },
      forceCaught() {
        state.lives = 1;
        takeHit(state, state.farmer.x, state.farmer.y);
      },
      forceEscaped() {
        state.cornGot = state.cornNeeded;
        state.turkey.x = GATE.x + GATE.w / 2;
        state.turkey.y = GATE.y + GATE.h / 2;
      },
      spawnKnife() {
        state.knives.push(spawnKnife(state.rng, state.turkey.x, state.turkey.y));
      },
    },
  };
  let last = performance.now();
  let shotReady = false;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.pressed.has('Enter') && (state.screen === 'title' || state.screen === 'over')) {
      startRun();
    }
    if (input.pressed.has('KeyR') && (state.screen === 'over' || state.screen === 'play')) {
      startRun();
    }
    if (input.pressed.has('KeyP') && state.screen === 'play') state.screen = 'paused';
    else if (input.pressed.has('KeyP') && state.screen === 'paused') state.screen = 'play';
    if (input.pressed.has('KeyM')) setMuted(!isMuted());
    if (state.screen === 'play' && !state.frozen) update(state, input, dt);
    // A frozen (screenshot) frame always renders at the same time, so the
    // oven glow and the corn bob are identical on every run. The frozen time
    // is 0.4s because the blinking prompts (sin(4t)) are at full brightness
    // there instead of at the dim phase they hit at t = 1.0.
    drawGame(ctx, state, state.frozen ? 0.4 : now / 1000);
    input.endFrame();
    if (!shotReady) {
      shotReady = true;
      window.__shotReady = true;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

boot();
