// Turkey Run re-author verification: boots the game in headless Chromium,
// plays it for real (move, corn, farmer chase, knife, oven, locked gate,
// escape, caught, pause), checks zero page errors and zero network requests,
// stages the four screenshots, and runs the entry program into out/.
// Usage: node tools/verify.mjs [shots|playtest|all]  (run from the entry root)
import { spawn, execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { promisify } from 'node:util';

const require = createRequire('/home/hatch/workspace/makefun/shot-tools/package.json');
const { chromium } = require('playwright');
const execFileAsync = promisify(execFile);

const ENTRY = '/home/hatch/workspace/makefun/turkey-run-game-01-entry';
const PORT = 8912;
const BASE = `http://127.0.0.1:${PORT}`;
const mode = process.argv[2] ?? 'all';

const results = [];
function check(name, pass, evidence) {
  results.push({ name, pass, evidence });
  console.log(`${pass ? 'PASS' : 'FAIL'}  ${name}: ${evidence}`);
}

const server = spawn('node', ['serve.ts', '--port', String(PORT)], { cwd: ENTRY, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 1200));

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
const outsideRequests = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});
page.on('request', (req) => {
  if (!req.url().startsWith(BASE)) outsideRequests.push(req.url());
});

const ev = (fn, ...args) => page.evaluate(fn, ...args);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function boot() {
  await page.goto(`${BASE}/index.html?seed=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__game && window.__shotReady === true, null, { timeout: 15000 });
}

try {
  // ---- boot + title ------------------------------------------------------
  await boot();
  const bootState = await ev(() => ({
    screen: window.__game.screen,
    lives: window.__game.state.lives,
    corns: window.__game.state.corns.length,
    best: window.__game.state.best,
  }));
  check('boot-title', bootState.screen === 'title' && bootState.lives === 3 && bootState.corns === 6,
    `screen=${bootState.screen} lives=${bootState.lives} corns=${bootState.corns}`);

  if (mode === 'all' || mode === 'playtest') {
    // ---- start + move ----------------------------------------------------
    await page.keyboard.press('Enter');
    await sleep(400);
    const before = await ev(() => ({ x: window.__game.state.turkey.x, screen: window.__game.screen }));
    await page.keyboard.down('KeyD');
    await sleep(700);
    await page.keyboard.up('KeyD');
    const after = await ev(() => ({ x: window.__game.state.turkey.x }));
    check('move', before.screen === 'play' && after.x - before.x > 80,
      `moved ${Math.round(after.x - before.x)}px east in 0.7s`);

    // ---- corn pickup ------------------------------------------------------
    const corn = await ev(() => {
      const s = window.__game.state;
      let best = null;
      let bd = Infinity;
      for (const c of s.corns) {
        const d = Math.hypot(c.x - s.turkey.x, c.y - s.turkey.y);
        if (d < bd) { bd = d; best = c; }
      }
      return { x: best.x, y: best.y };
    });
    await ev((pt) => window.__game.debug.teleport(pt.x, pt.y), corn);
    await sleep(400);
    const got = await ev(() => ({ cornGot: window.__game.state.cornGot, score: window.__game.state.score }));
    check('corn', got.cornGot >= 1 && got.score >= 10, `cornGot=${got.cornGot} score=${got.score}`);

    // ---- farmer chase: distance must shrink while the turkey stands still --
    const d0 = await ev(() => {
      const s = window.__game.state;
      return Math.hypot(s.farmer.x - s.turkey.x, s.farmer.y - s.turkey.y);
    });
    await sleep(1000);
    const d1 = await ev(() => {
      const s = window.__game.state;
      return Math.hypot(s.farmer.x - s.turkey.x, s.farmer.y - s.turkey.y);
    });
    check('farmer-chase', d1 < d0 - 50, `farmer distance ${Math.round(d0)} -> ${Math.round(d1)} in 1s`);

    // ---- knife: spawns, arms, then flies ----------------------------------
    const k0 = await ev(() => {
      window.__game.debug.spawnKnife();
      const k = window.__game.state.knives[window.__game.state.knives.length - 1];
      return { x: k.x, y: k.y, arm: k.arm };
    });
    await sleep(700);
    const k1 = await ev(() => {
      const k = window.__game.state.knives[window.__game.state.knives.length - 1];
      return k ? { x: k.x, y: k.y, moved: Math.hypot(k.x - 0, k.y - 0) } : null;
    });
    check('knife-flies', k0.arm > 0 && k1 !== null && Math.hypot(k1.x - k0.x, k1.y - k0.y) > 30,
      `spawned armed (${k0.arm.toFixed(2)}s), flew ${k1 ? Math.round(Math.hypot(k1.x - k0.x, k1.y - k0.y)) : 0}px`);

    // ---- oven: stepping in costs a life ------------------------------------
    await ev(() => {
      window.__game.debug.setLives(3);
      window.__game.state.turkey.invuln = 0;
      window.__game.debug.teleport(131, 590);
    });
    await sleep(400);
    const oven = await ev(() => ({ lives: window.__game.state.lives }));
    check('oven-burns', oven.lives === 2, `lives 3 -> ${oven.lives} after stepping into the oven`);
    await ev(() => window.__game.debug.setLives(3));

    // ---- gate locked: touching it with <5 corn must NOT end the run -------
    await ev(() => {
      window.__game.state.turkey.invuln = 0;
      window.__game.debug.teleport(1190, 92);
    });
    await sleep(400);
    const locked = await ev(() => ({ screen: window.__game.screen, cornGot: window.__game.state.cornGot }));
    check('gate-locked', locked.screen === 'play', `screen=${locked.screen} with cornGot=${locked.cornGot}`);

    // ---- escape -------------------------------------------------------------
    await ev(() => window.__game.debug.forceEscaped());
    await sleep(400);
    const esc = await ev(() => ({
      screen: window.__game.screen,
      kind: window.__game.state.overKind,
      score: window.__game.state.score,
    }));
    check('escaped', esc.screen === 'over' && esc.kind === 'escaped' && esc.score >= 200,
      `screen=${esc.screen} kind=${esc.kind} score=${esc.score}`);

    // ---- caught ---------------------------------------------------------------
    await boot();
    await page.keyboard.press('Enter');
    await sleep(400);
    await ev(() => window.__game.debug.forceCaught());
    await sleep(400);
    const caught = await ev(() => ({ screen: window.__game.screen, kind: window.__game.state.overKind }));
    check('caught', caught.screen === 'over' && caught.kind === 'caught',
      `screen=${caught.screen} kind=${caught.kind}`);

    // ---- pause ------------------------------------------------------------------
    await boot();
    await page.keyboard.press('Enter');
    await sleep(400);
    await page.keyboard.press('KeyP');
    await sleep(200);
    const paused = await ev(() => window.__game.screen);
    await page.keyboard.press('KeyP');
    await sleep(200);
    const resumed = await ev(() => window.__game.screen);
    check('pause', paused === 'paused' && resumed === 'play', `P -> ${paused}, P -> ${resumed}`);

    // ---- restart from the over screen --------------------------------------------
    await ev(() => window.__game.debug.forceCaught());
    await sleep(300);
    await page.keyboard.press('KeyR');
    await sleep(300);
    const restarted = await ev(() => ({ screen: window.__game.screen, lives: window.__game.state.lives }));
    check('restart', restarted.screen === 'play' && restarted.lives === 3,
      `R -> screen=${restarted.screen} lives=${restarted.lives}`);
  }

  // ---- screenshots ---------------------------------------------------------
  if (mode === 'all' || mode === 'shots') {
    const shots = JSON.parse(readFileSync(join(ENTRY, 'shots.json'), 'utf8'));
    mkdirSync(join(ENTRY, 'screenshots'), { recursive: true });
    for (const shot of shots) {
      await page.goto(`${BASE}/index.html${shot.query}`, { waitUntil: 'load' });
      await page.waitForFunction(() => window.__shotReady === true, null, { timeout: 30000 });
      await sleep(200);
      const path = join(ENTRY, 'screenshots', shot.name);
      await page.screenshot({ path, type: 'jpeg', quality: 85 });
      const bytes = statSync(path).size;
      check(`shot-${shot.name}`, bytes <= 262144 && bytes > 10000, `${bytes} bytes (${(bytes / 1024).toFixed(1)} KiB)`);
    }
  }

  // ---- entry program: main.ts into out/ -------------------------------------
  if (mode === 'all') {
    const outDir = join(ENTRY, 'out');
    await execFileAsync('node', ['main.ts'], {
      cwd: ENTRY,
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: outDir },
    });
    const dossierPath = join(outDir, 'dossier.json');
    const dossierBytes = existsSync(dossierPath) ? statSync(dossierPath).size : -1;
    const outGame = existsSync(join(outDir, 'game', 'index.html'));
    const outShots = existsSync(join(outDir, 'screenshots')) ? readdirSync(join(outDir, 'screenshots')).length : -1;
    check('main-ts-dossier', dossierBytes > 0 && dossierBytes <= 1572864,
      `dossier.json ${dossierBytes} bytes (cap 1.5 MiB)`);
    check('main-ts-output', outGame && outShots === 4,
      `out/game/index.html=${outGame}, out/screenshots=${outShots} files`);
  }

  check('zero-page-errors', errors.length === 0,
    errors.length ? errors.slice(0, 5).join(' | ') : 'no pageerror/console errors across all pages');
  check('zero-network-requests', outsideRequests.length === 0,
    outsideRequests.length ? outsideRequests.slice(0, 5).join(' | ') : 'every request stayed on localhost');
} catch (e) {
  console.log('HARNESS ERROR:', e.message);
  results.push({ name: 'harness', pass: false, evidence: e.message });
} finally {
  await browser.close();
  server.kill();
}

const fails = results.filter((r) => !r.pass).length;
console.log(fails === 0 ? `VERIFY: ${results.length}/${results.length} PASS` : `VERIFY: ${results.length - fails}/${results.length} PASS, ${fails} FAIL`);
process.exit(fails === 0 ? 0 : 1);
