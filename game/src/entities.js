// The living things: the turkey you steer, the farmer who hunts it, and the
// carving knives flung across the yard. Pure movement and collision — the
// rules of what a hit costs live in main.js.
import { ARENA, moveWithCollision } from './world.js';
import { range } from './random.js';

export function makeTurkey(x, y) {
  return {
    x,
    y,
    r: 16,
    speed: 280,
    facing: 1,
    moving: false,
    walkPhase: 0,
    invuln: 0,
  };
}

export function makeFarmer(x, y) {
  return {
    x,
    y,
    r: 18,
    baseSpeed: 150,
    facing: -1,
    chargeT: 0,
    chargeCd: 0,
  };
}

export function updateTurkey(turkey, input, dt) {
  let ax = 0;
  let ay = 0;
  if (input.keys.has('KeyA') || input.keys.has('ArrowLeft')) ax -= 1;
  if (input.keys.has('KeyD') || input.keys.has('ArrowRight')) ax += 1;
  if (input.keys.has('KeyW') || input.keys.has('ArrowUp')) ay -= 1;
  if (input.keys.has('KeyS') || input.keys.has('ArrowDown')) ay += 1;
  turkey.moving = ax !== 0 || ay !== 0;
  if (turkey.moving) {
    const len = Math.hypot(ax, ay);
    moveWithCollision(
      turkey,
      (ax / len) * turkey.speed * dt,
      (ay / len) * turkey.speed * dt,
      turkey.r,
    );
    if (ax !== 0) turkey.facing = Math.sign(ax);
    turkey.walkPhase += dt * 12;
  }
  if (turkey.invuln > 0) turkey.invuln -= dt;
}

// The farmer walks at the turkey, and when he gets close he breaks into a
// short sprint (a charge) — then needs a breather before the next one.
export function updateFarmer(farmer, turkey, dt, level) {
  const dx = turkey.x - farmer.x;
  const dy = turkey.y - farmer.y;
  const d = Math.hypot(dx, dy) || 1;
  if (farmer.chargeCd > 0) farmer.chargeCd -= dt;
  if (farmer.chargeT > 0) {
    farmer.chargeT -= dt;
  } else if (d < 240 && farmer.chargeCd <= 0) {
    farmer.chargeT = 0.8;
    farmer.chargeCd = 2.2;
  }
  const speed = farmer.baseSpeed + level * 12 + (farmer.chargeT > 0 ? 110 : 0);
  moveWithCollision(farmer, (dx / d) * speed * dt, (dy / d) * speed * dt, farmer.r);
  if (dx !== 0) farmer.facing = Math.sign(dx);
}

// A knife is flung from one edge of the yard, aimed near the turkey. It
// flashes at the edge for a beat (its telegraph) before it flies.
export function spawnKnife(rng, targetX, targetY) {
  const edge = Math.floor(rng() * 4);
  let x;
  let y;
  if (edge === 0) {
    x = range(rng, 40, ARENA.w - 40);
    y = -20;
  } else if (edge === 1) {
    x = ARENA.w + 20;
    y = range(rng, 40, ARENA.h - 40);
  } else if (edge === 2) {
    x = range(rng, 40, ARENA.w - 40);
    y = ARENA.h + 20;
  } else {
    x = -20;
    y = range(rng, 40, ARENA.h - 40);
  }
  const aimX = targetX + range(rng, -120, 120);
  const aimY = targetY + range(rng, -120, 120);
  const dx = aimX - x;
  const dy = aimY - y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = 420;
  return {
    x,
    y,
    vx: (dx / d) * speed,
    vy: (dy / d) * speed,
    r: 10,
    arm: 0.35,
    life: 5,
    angle: Math.atan2(dy, dx),
  };
}

export function updateKnives(knives, dt) {
  for (let i = knives.length - 1; i >= 0; i--) {
    const k = knives[i];
    if (k.arm > 0) {
      k.arm -= dt;
      continue;
    }
    k.x += k.vx * dt;
    k.y += k.vy * dt;
    k.life -= dt;
    if (
      k.life <= 0 ||
      k.x < -60 ||
      k.x > ARENA.w + 60 ||
      k.y < -60 ||
      k.y > ARENA.h + 60
    ) {
      knives.splice(i, 1);
    }
  }
}

export function circlesTouch(a, b, pad = 0) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.r + b.r - pad;
  return dx * dx + dy * dy < r * r;
}
