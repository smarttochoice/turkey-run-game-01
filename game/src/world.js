// The farmyard: one fixed arena, its solid obstacles, its hazards and the
// escape gate. The barn and the hay bales block movement; the oven is open
// floor that burns (a hazard, not a wall); the gate is the way out.
import { clamp, range } from './random.js';

export const ARENA = { w: 1280, h: 720 };

export const BARN = { x: 40, y: 56, w: 210, h: 130 };
export const OVEN = { x: 56, y: 520, w: 150, h: 140 };
export const GATE = { x: 1130, y: 44, w: 120, h: 96 };
export const HAY = [
  { x: 560, y: 120, r: 42 },
  { x: 300, y: 470, r: 46 },
  { x: 880, y: 520, r: 40 },
];

function circleHitsRect(cx, cy, r, rect) {
  const nx = clamp(cx, rect.x, rect.x + rect.w);
  const ny = clamp(cy, rect.y, rect.y + rect.h);
  const dx = cx - nx;
  const dy = cy - ny;
  return dx * dx + dy * dy < r * r;
}

export function pointInRect(x, y, rect, pad = 0) {
  return (
    x >= rect.x - pad &&
    x <= rect.x + rect.w + pad &&
    y >= rect.y - pad &&
    y <= rect.y + rect.h + pad
  );
}

// True when a circle at (x, y) with radius r overlaps a solid obstacle.
export function circleHitsSolid(x, y, r) {
  if (circleHitsRect(x, y, r, BARN)) return true;
  for (const bale of HAY) {
    const dx = x - bale.x;
    const dy = y - bale.y;
    if (dx * dx + dy * dy < (r + bale.r) * (r + bale.r)) return true;
  }
  return false;
}

// Move an entity by (dx, dy) with axis-separated sliding along solids.
export function moveWithCollision(entity, dx, dy, r) {
  const nx = clamp(entity.x + dx, r, ARENA.w - r);
  if (!circleHitsSolid(nx, entity.y, r)) entity.x = nx;
  const ny = clamp(entity.y + dy, r, ARENA.h - r);
  if (!circleHitsSolid(entity.x, ny, r)) entity.y = ny;
}

// Find an open spot for a pickup: not inside a solid, not in the oven or the
// gate, and clear of every keep-out point ({x, y, d}).
export function randomOpenSpot(rng, r, keepOut) {
  for (let i = 0; i < 60; i++) {
    const x = range(rng, 70, ARENA.w - 70);
    const y = range(rng, 90, ARENA.h - 70);
    if (circleHitsSolid(x, y, r + 6)) continue;
    if (pointInRect(x, y, OVEN, 20) || pointInRect(x, y, GATE, 20)) continue;
    let clear = true;
    for (const k of keepOut) {
      if (Math.hypot(x - k.x, y - k.y) < k.d) {
        clear = false;
        break;
      }
    }
    if (clear) return { x, y };
  }
  return { x: ARENA.w / 2, y: ARENA.h / 2 };
}
