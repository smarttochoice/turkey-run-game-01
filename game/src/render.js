// Every pixel of the game: the farmyard, the turkey, the farmer, the hazards
// and the screens. Nothing here loads from the network — only canvas shapes.
import { ARENA, BARN, GATE, HAY, OVEN } from './world.js';

const FONT = 'system-ui, sans-serif';

function text(ctx, str, x, y, size, color, align = 'center', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawHeart(ctx, x, y, s, filled) {
  ctx.save();
  ctx.fillStyle = filled ? '#e63946' : 'rgba(255,255,255,0.3)';
  ctx.beginPath();
  ctx.arc(x - s * 0.32, y - s * 0.12, s * 0.34, 0, Math.PI * 2);
  ctx.arc(x + s * 0.32, y - s * 0.12, s * 0.34, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - s * 0.64, y - s * 0.02);
  ctx.lineTo(x + s * 0.64, y - s * 0.02);
  ctx.lineTo(x, y + s * 0.72);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTurkeyShape(ctx, x, y, scale, facing, walkPhase, moving, time, invuln) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing * scale, scale);
  if (invuln > 0) {
    ctx.globalAlpha = Math.floor(time * 10) % 2 === 0 ? 0.35 : 0.9;
  }
  const swing = moving ? Math.sin(walkPhase) * 4 : 0;
  // Legs.
  ctx.strokeStyle = '#e67e22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-4, 10);
  ctx.lineTo(-4 + swing, 17);
  ctx.moveTo(4, 10);
  ctx.lineTo(4 - swing, 17);
  ctx.stroke();
  // Tail feathers fanning behind.
  ctx.fillStyle = '#a06a35';
  for (const a of [-0.55, 0, 0.55]) {
    ctx.save();
    ctx.translate(-13, -4);
    ctx.rotate(Math.PI + a);
    ctx.beginPath();
    ctx.ellipse(9, 0, 10, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#7a4a22';
  ctx.save();
  ctx.translate(-13, -4);
  ctx.rotate(Math.PI);
  ctx.beginPath();
  ctx.ellipse(9, 0, 10, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Body and wing.
  ctx.fillStyle = '#8d5a2b';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6e4423';
  ctx.beginPath();
  ctx.ellipse(-2, 1, 9, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  // Head, beak, wattle, eye.
  ctx.fillStyle = '#d94f3d';
  ctx.beginPath();
  ctx.arc(12, -13, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f39c12';
  ctx.beginPath();
  ctx.moveTo(18, -15);
  ctx.lineTo(26, -12);
  ctx.lineTo(18, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b03a2e';
  ctx.beginPath();
  ctx.ellipse(16, -7, 3, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(14, -15, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFarmerShape(ctx, x, y, facing, charging, time) {
  ctx.save();
  ctx.translate(x, y);
  const swing = Math.sin(time * 9) * 3;
  // Legs.
  ctx.strokeStyle = '#2e4057';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-5, 8);
  ctx.lineTo(-5 + swing, 18);
  ctx.moveTo(5, 8);
  ctx.lineTo(5 - swing, 18);
  ctx.stroke();
  // Overalls over a red shirt.
  ctx.fillStyle = '#c0392b';
  roundRect(ctx, -13, -8, 26, 18, 6);
  ctx.fill();
  ctx.fillStyle = '#2e5fa3';
  ctx.fillRect(-11, 0, 22, 10);
  ctx.fillRect(-11, -8, 5, 12);
  ctx.fillRect(6, -8, 5, 12);
  // Arms reaching toward the turkey.
  ctx.strokeStyle = '#c0392b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(facing * 10, -4);
  ctx.lineTo(facing * 20, 2);
  ctx.stroke();
  // Head and straw hat.
  ctx.fillStyle = '#f1c27d';
  ctx.beginPath();
  ctx.arc(0, -16, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath();
  ctx.ellipse(0, -21, 14, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -22, 7, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(facing * 3, -17, 1.6, 0, Math.PI * 2);
  ctx.fill();
  if (charging) {
    text(ctx, '!', 0, -40, 26, '#ffd23f');
    ctx.strokeStyle = 'rgba(255,210,63,0.7)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-facing * (24 + i * 8), -8 + i * 6);
      ctx.lineTo(-facing * (32 + i * 8), -8 + i * 6);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCorn(ctx, x, y, bob) {
  const by = y + Math.sin(bob) * 2;
  ctx.fillStyle = '#4e9b47';
  ctx.beginPath();
  ctx.moveTo(x - 8, by + 8);
  ctx.lineTo(x, by - 2);
  ctx.lineTo(x + 8, by + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.ellipse(x, by - 2, 7, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8b400';
  for (const [dx, dy] of [[-3, -8], [3, -8], [0, -4], [-3, 0], [3, 0], [0, 4]]) {
    ctx.beginPath();
    ctx.arc(x + dx, by + dy, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKnife(ctx, k, time) {
  ctx.save();
  ctx.translate(k.x, k.y);
  if (k.arm > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 18);
    ctx.globalAlpha = 0.4 + 0.5 * pulse;
    ctx.strokeStyle = '#ff3b30';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 18 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.9;
  }
  ctx.rotate(k.angle);
  ctx.fillStyle = '#d7dde3';
  ctx.beginPath();
  ctx.moveTo(0, -4);
  ctx.lineTo(24, 0);
  ctx.lineTo(0, 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  roundRect(ctx, -10, -4.5, 11, 9, 3);
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, time) {
  ctx.fillStyle = '#79c14f';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  ctx.fillStyle = '#74bd46';
  for (let x = 0; x < ARENA.w; x += 160) {
    ctx.fillRect(x, 0, 80, ARENA.h);
  }
  ctx.fillStyle = 'rgba(185,138,90,0.5)';
  for (const [x, y, rx, ry] of [[320, 300, 90, 40], [980, 180, 110, 45], [700, 620, 100, 38], [180, 380, 70, 30]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fence around the yard, with a gap where the forest gate stands.
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(0, 0, GATE.x - 10, 10);
  ctx.fillRect(GATE.x + GATE.w + 10, 0, ARENA.w - GATE.x - GATE.w - 10, 10);
  ctx.fillRect(0, ARENA.h - 10, ARENA.w, 10);
  ctx.fillRect(0, 0, 10, ARENA.h);
  ctx.fillRect(ARENA.w - 10, 0, 10, ARENA.h);
  ctx.fillStyle = '#6e4423';
  for (let x = 40; x < ARENA.w; x += 120) {
    ctx.fillRect(x, 0, 8, 14);
    ctx.fillRect(x, ARENA.h - 14, 8, 14);
  }
}

function drawBarn(ctx) {
  ctx.fillStyle = '#a03d2d';
  ctx.fillRect(BARN.x, BARN.y + 40, BARN.w, BARN.h - 40);
  ctx.fillStyle = '#6e2a1e';
  ctx.beginPath();
  ctx.moveTo(BARN.x - 8, BARN.y + 46);
  ctx.lineTo(BARN.x + BARN.w / 2, BARN.y);
  ctx.lineTo(BARN.x + BARN.w + 8, BARN.y + 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(BARN.x + BARN.w / 2 - 22, BARN.y + 84, 44, BARN.h - 84);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(BARN.x + BARN.w / 2 - 22, BARN.y + 84);
  ctx.lineTo(BARN.x + BARN.w / 2 + 22, BARN.y + BARN.h);
  ctx.moveTo(BARN.x + BARN.w / 2 + 22, BARN.y + 84);
  ctx.lineTo(BARN.x + BARN.w / 2 - 22, BARN.y + BARN.h);
  ctx.stroke();
  text(ctx, 'BARN', BARN.x + BARN.w / 2, BARN.y + 62, 15, '#ffd9c9');
}

function drawOven(ctx, time) {
  const glow = 0.45 + 0.3 * Math.sin(time * 3);
  ctx.fillStyle = '#9c6b4f';
  ctx.fillRect(OVEN.x, OVEN.y, OVEN.w, OVEN.h);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  ctx.lineWidth = 2;
  for (let y = OVEN.y + 24; y < OVEN.y + OVEN.h; y += 24) {
    ctx.beginPath();
    ctx.moveTo(OVEN.x, y);
    ctx.lineTo(OVEN.x + OVEN.w, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(OVEN.x + 20, OVEN.y - 26, 34, 26);
  const cx = OVEN.x + OVEN.w / 2;
  const cy = OVEN.y + OVEN.h / 2 + 8;
  ctx.fillStyle = `rgba(255,123,36,${glow})`;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(cx, cy, 30, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd23f';
  ctx.beginPath();
  ctx.arc(cx, cy + 4, 16 + 4 * Math.sin(time * 6), Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  text(ctx, 'HOT OVEN', cx, OVEN.y - 8, 13, '#fff', 'center', 'bold');
}

function drawGate(ctx, state, time) {
  const open = state.cornGot >= state.cornNeeded;
  if (open) {
    const glow = 0.3 + 0.2 * Math.sin(time * 3);
    ctx.fillStyle = `rgba(80,200,90,${glow})`;
    ctx.beginPath();
    ctx.arc(GATE.x + GATE.w / 2, GATE.y + GATE.h / 2, 70, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#2f7d32';
  ctx.fillRect(GATE.x, GATE.y, 10, GATE.h);
  ctx.fillRect(GATE.x + GATE.w - 10, GATE.y, 10, GATE.h);
  ctx.fillRect(GATE.x, GATE.y, GATE.w, 10);
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(GATE.x + 14, GATE.y + 16, GATE.w - 28, 26);
  text(ctx, 'FOREST', GATE.x + GATE.w / 2, GATE.y + 30, 14, '#fff');
  if (open) {
    text(ctx, 'OPEN — RUN!', GATE.x + GATE.w / 2, GATE.y + GATE.h + 16, 15, '#7ee081');
  } else {
    ctx.fillStyle = '#cfd6dd';
    roundRect(ctx, GATE.x + GATE.w / 2 - 11, GATE.y + 56, 22, 18, 4);
    ctx.fill();
    ctx.strokeStyle = '#cfd6dd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(GATE.x + GATE.w / 2, GATE.y + 54, 8, Math.PI, 0);
    ctx.stroke();
    text(ctx, `NEED ${state.cornNeeded - state.cornGot} CORN`, GATE.x + GATE.w / 2, GATE.y + GATE.h + 16, 14, '#ffd23f');
  }
}

function drawHUD(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(0, 0, ARENA.w, 46);
  text(ctx, `SCORE ${state.score}`, 16, 24, 19, '#fff', 'left');
  text(ctx, `DIST ${Math.floor(state.distanceM)}m`, 200, 24, 19, '#fff', 'left');
  text(ctx, `CORN ${state.cornGot}/${state.cornNeeded}`, 380, 24, 19, '#ffd23f', 'left');
  text(ctx, `LEVEL ${state.level}`, 540, 24, 19, '#7ee081', 'left');
  for (let i = 0; i < 3; i++) {
    drawHeart(ctx, ARENA.w - 30 - i * 30, 24, 11, i < state.lives);
  }
  text(ctx, 'LIVES', ARENA.w - 130, 24, 15, 'rgba(255,255,255,0.8)', 'left');
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = 'rgba(15,25,15,0.62)';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  text(ctx, 'TURKEY RUN', ARENA.w / 2, 130, 68, '#ffd23f');
  text(ctx, 'T H E   G R E A T   E S C A P E', ARENA.w / 2, 178, 24, '#fff');
  drawTurkeyShape(ctx, ARENA.w / 2, 330, 2.4, 1, 0, false, time, 0);
  text(ctx, 'WASD / Arrow keys — run', ARENA.w / 2, 470, 20, '#fff');
  text(ctx, 'Collect 5 corn to unlock the forest gate', ARENA.w / 2, 502, 20, '#fff');
  text(ctx, 'Dodge the farmer, the hot oven and the flying carving knives', ARENA.w / 2, 534, 20, '#fff');
  const blink = 0.55 + 0.45 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS ENTER TO RUN', ARENA.w / 2, 596, 26, '#7ee081');
  ctx.globalAlpha = 1;
  text(ctx, 'ENTER start   •   P pause   •   M mute', ARENA.w / 2, 640, 16, 'rgba(255,255,255,0.75)');
  if (state.best > 0) {
    text(ctx, `BEST ${state.best}`, ARENA.w / 2, 676, 16, '#ffd23f');
  }
}

function drawOver(ctx, state, time) {
  ctx.fillStyle = 'rgba(15,15,15,0.65)';
  ctx.fillRect(0, 0, ARENA.w, ARENA.h);
  if (state.overKind === 'escaped') {
    text(ctx, 'ESCAPED!', ARENA.w / 2, 210, 62, '#7ee081');
    text(ctx, 'You made it to the forest — Thanksgiving is cancelled!', ARENA.w / 2, 268, 22, '#fff');
  } else {
    text(ctx, 'CAUGHT!', ARENA.w / 2, 210, 62, '#ff6b6b');
    text(ctx, 'The farmer got you... dinner is served.', ARENA.w / 2, 268, 22, '#fff');
  }
  text(ctx, `SCORE  ${state.score}`, ARENA.w / 2, 350, 26, '#ffd23f');
  text(ctx, `DISTANCE  ${Math.floor(state.distanceM)}m    •    LEVEL  ${state.level}    •    CORN  ${state.cornGot}/${state.cornNeeded}`, ARENA.w / 2, 392, 20, '#fff');
  if (state.score >= state.best && state.score > 0) {
    text(ctx, 'NEW BEST!', ARENA.w / 2, 432, 20, '#ffd23f');
  }
  const blink = 0.55 + 0.45 * Math.sin(time * 4);
  ctx.globalAlpha = blink;
  text(ctx, 'PRESS R TO RUN AGAIN', ARENA.w / 2, 500, 26, '#7ee081');
  ctx.globalAlpha = 1;
}

export function drawGame(ctx, state, time) {
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * state.shake * 16, (Math.random() - 0.5) * state.shake * 16);
  }
  drawBackground(ctx, time);
  drawBarn(ctx);
  ctx.fillStyle = '#e8c85a';
  for (const bale of HAY) {
    ctx.beginPath();
    ctx.arc(bale.x, bale.y, bale.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#c9a227';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(bale.x, bale.y, bale.r - 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawOven(ctx, time);
  drawGate(ctx, state, time);
  for (const corn of state.corns) drawCorn(ctx, corn.x, corn.y, time * 2 + corn.bob);
  for (const knife of state.knives) drawKnife(ctx, knife, time);
  drawFarmerShape(ctx, state.farmer.x, state.farmer.y, state.farmer.facing, state.farmer.chargeT > 0, time);
  drawTurkeyShape(
    ctx,
    state.turkey.x,
    state.turkey.y,
    1,
    state.turkey.facing,
    state.turkey.walkPhase,
    state.turkey.moving,
    time,
    state.turkey.invuln,
  );
  ctx.restore();
  if (state.screen === 'play' || state.screen === 'paused') {
    drawHUD(ctx, state);
    if (state.toast && state.toastT > 0) {
      ctx.globalAlpha = Math.min(1, state.toastT);
      text(ctx, state.toast, ARENA.w / 2, 84, 24, '#ffd23f');
      ctx.globalAlpha = 1;
    }
    if (state.screen === 'paused') {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(0, 0, ARENA.w, ARENA.h);
      text(ctx, 'PAUSED', ARENA.w / 2, 340, 52, '#fff');
      text(ctx, 'Press P to resume', ARENA.w / 2, 396, 20, '#fff');
    }
  } else if (state.screen === 'title') {
    drawTitle(ctx, state, time);
  } else if (state.screen === 'over') {
    drawOver(ctx, state, time);
  }
}
