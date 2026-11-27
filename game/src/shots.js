// Staged states for the screenshots: exact, frozen moments of the game, so
// a screenshot run is the same picture every time. ?shot=start shows the
// title, ?shot=play a run in full swing, ?shot=chase a near-miss by the oven,
// ?shot=end the escape. The corn layout comes from the same seeded RNG the
// live game uses.
import { mulberry32, range } from './random.js';
import { GATE } from './world.js';

function cornField(rng, spots) {
  return spots.map(([x, y]) => ({ x, y, r: 12, bob: range(rng, 0, Math.PI * 2) }));
}

export function stagedState(kind, seed) {
  const rng = mulberry32(seed);
  if (kind === 'start') {
    return {
      screen: 'title',
      overKind: null,
      time: 0,
      score: 0,
      distanceM: 0,
      level: 1,
      lives: 3,
      cornGot: 0,
      cornNeeded: 5,
      turkey: { x: 640, y: 470, r: 16, speed: 280, facing: 1, moving: false, walkPhase: 0, invuln: 0 },
      farmer: { x: 180, y: 600, r: 18, baseSpeed: 150, facing: 1, chargeT: 0, chargeCd: 0 },
      knives: [],
      corns: cornField(rng, [[420, 300], [700, 200], [980, 420], [520, 580], [840, 640], [1120, 300]]),
      knifeTimer: 2,
      shake: 0,
      toast: null,
      toastT: 0,
      frozen: true,
      best: 562,
    };
  }
  if (kind === 'play') {
    return {
      screen: 'play',
      overKind: null,
      time: 41,
      score: 107,
      distanceM: 87,
      level: 2,
      lives: 3,
      cornGot: 2,
      cornNeeded: 5,
      turkey: { x: 420, y: 380, r: 16, speed: 280, facing: 1, moving: true, walkPhase: 2.4, invuln: 0 },
      farmer: { x: 700, y: 300, r: 18, baseSpeed: 150, facing: -1, chargeT: 0.4, chargeCd: 0 },
      knives: [
        { x: 560, y: 120, vx: -260, vy: 330, r: 10, arm: 0, life: 4, angle: 2.23 },
        { x: 240, y: 640, vx: 300, vy: -290, r: 10, arm: 0, life: 4, angle: -0.77 },
        { x: 1180, y: 220, vx: -420, vy: 60, r: 10, arm: 0, life: 4, angle: 3.0 },
      ],
      corns: cornField(rng, [[500, 300], [760, 430], [980, 250], [340, 600], [900, 600]]),
      knifeTimer: 1.2,
      shake: 0,
      toast: null,
      toastT: 0,
      frozen: true,
      best: 562,
    };
  }
  if (kind === 'chase') {
    return {
      screen: 'play',
      overKind: null,
      time: 96,
      score: 233,
      distanceM: 193,
      level: 3,
      lives: 2,
      cornGot: 4,
      cornNeeded: 5,
      turkey: { x: 300, y: 560, r: 16, speed: 280, facing: 1, moving: true, walkPhase: 4.1, invuln: 0 },
      farmer: { x: 372, y: 512, r: 18, baseSpeed: 150, facing: -1, chargeT: 0.6, chargeCd: 0 },
      knives: [
        { x: 480, y: 420, vx: -200, vy: 370, r: 10, arm: 0, life: 4, angle: 2.07 },
        { x: 620, y: 660, vx: -180, vy: -380, r: 10, arm: 0, life: 4, angle: -2.01 },
      ],
      corns: cornField(rng, [[700, 300], [1040, 200], [560, 180]]),
      knifeTimer: 0.7,
      shake: 0,
      toast: null,
      toastT: 0,
      frozen: true,
      best: 480,
    };
  }
  if (kind === 'end') {
    return {
      screen: 'over',
      overKind: 'escaped',
      time: 148,
      score: 562,
      distanceM: 312,
      level: 4,
      lives: 2,
      cornGot: 5,
      cornNeeded: 5,
      turkey: { x: GATE.x + GATE.w / 2, y: GATE.y + GATE.h / 2, r: 16, speed: 280, facing: 1, moving: false, walkPhase: 0, invuln: 0 },
      farmer: { x: 520, y: 420, r: 18, baseSpeed: 150, facing: 1, chargeT: 0, chargeCd: 0 },
      knives: [],
      corns: [],
      knifeTimer: 2,
      shake: 0,
      toast: null,
      toastT: 0,
      frozen: true,
      best: 562,
    };
  }
  return null;
}
