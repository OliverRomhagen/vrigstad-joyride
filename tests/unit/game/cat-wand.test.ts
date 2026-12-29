import { describe, expect, it } from 'vitest';
import {
  chaseM,
  chaseMs,
  chaseTo,
  crouchAt,
  type FindWay,
  landed,
  leapTop,
  moveToy,
  recordTrail,
  startWand,
  steerWand,
  WAND_STEER_M_PER_PX,
  WAND_STRING_M,
  WAND_TILT_RAD_PER_PX,
  WandMove,
  type WandPlay,
  wandInReach,
  wandMove,
} from '#game/cat-wand';
import { type ClearStep, gridPath } from '#game/sim/grid-path';
import { colony } from './cat-colony';

const at = { x: 0, z: 0, h: 0 };
// steps the wand for `s` seconds, your look moving `dx` and `dy` pixels a step (60 a second); returns its highest
const play = (w: WandPlay, s: number, dx = 0, dy = 0) => {
  let top = 0;
  for (let t = 0; t < s - 1e-9; t += 1 / 60) {
    steerWand(w, at, dx, dy, 0);
    moveToy(w, at, 1 / 60);
    top = Math.max(top, w.toyY);
  }
  return top;
};
const settled = () => {
  const w = startWand(colony().cat, at, 0);
  play(w, 2);
  return w;
};
// the look moving this many metres a second, in pixels a step: across, and tilting the wand up or down at its tip
const px = (ms: number) => ms / 60 / WAND_STEER_M_PER_PX;
const tilt = (ms: number) => ms / 60 / WAND_TILT_RAD_PER_PX / 1.41;

describe('steerWand', () => {
  it('moves your aim across the way the camera looks, and you turn after the tip', () => {
    const w = settled(), // the camera looks north
      x = w.aim.x,
      h = w.heading;
    steerWand(w, at, 10, 0, 0);
    expect(w.aim.x).toBeGreaterThan(x); // right: east
    expect(w.heading).toBe(h); // the tip, and you, follow as a hand moves
    steerWand(w, at, -40, 0, 0);
    expect(w.aim.x).toBeLessThan(x);
    play(w, 0.5);
    expect(w.heading).toBeLessThan(h); // turned left after it
    // the camera looking about south: as far round to the right as you turn, past where the angle wraps
    const e = startWand(colony().cat, at, 3);
    steerWand(e, at, 2000, 0, 3);
    expect(e.aimHeading).toBeCloseTo(3 + 1.2);
  });

  it('raises your arm and the wand up the screen, as high as they go, and lowers them to the ground down it', () => {
    const w = settled(),
      low = w.tip.y;
    play(w, 1, 0, -200);
    play(w, 3); // the feather swings, and comes to hang under the tip
    expect(w.armRad).toBeLessThan(0); // above level
    expect(w.tip.y).toBeGreaterThan(2);
    expect(w.tip.y).toBeLessThan(2.3);
    expect(w.toyY).toBeGreaterThan(1); // dangled high
    expect(w.toyY).toBeCloseTo(w.tip.y - WAND_STRING_M, 1);
    play(w, 1, 0, 200);
    play(w, 3);
    expect(w.tip.y).toBeLessThan(low);
    expect(w.tip.y).toBeGreaterThan(0.2);
    expect(w.toyY).toBeCloseTo(0, 3); // on the ground
    // the tip nearer you the lower you point it: one line from the shoulder
    expect(Math.hypot(w.tip.x, w.tip.z)).toBeLessThan(1);
  });

  it('turns you no further round than beside the camera, and back again as readily', () => {
    const w = settled(),
      bearing = () => Math.atan2(w.aim.x, -w.aim.z);
    play(w, 2, 30); // far round to the right
    const right = bearing();
    expect(right).toBeLessThan(1.8); // not behind you, between the camera and the feather
    play(w, 0.5, -30);
    expect(bearing()).toBeLessThan(right - 0.5); // back the way it came
    play(w, 4, -30); // and as far to the left
    expect(bearing()).toBeGreaterThan(-1.5);
  });
});

describe('moveToy', () => {
  it('hangs the feather on its string from the tip, at rest on the ground beyond it', () => {
    const w = settled(),
      tip = w.tip;
    expect(w.toyY).toBeCloseTo(0, 3);
    expect(tip.y).toBeGreaterThan(0);
    expect(tip.y).toBeLessThan(WAND_STRING_M); // the string reaches the ground
    expect(Math.hypot(w.toy.x - tip.x, w.toy.z - tip.z, tip.y)).toBeLessThanOrEqual(WAND_STRING_M * 1.02);
    expect(w.stillS).toBeGreaterThan(1);
  });

  it('drags the feather along the ground after the tip when you sweep slowly, behind it', () => {
    const w = settled(),
      top = play(w, 1, px(0.6));
    expect(top).toBeLessThan(0.01); // never left the ground
    expect(w.stillS).toBe(0); // moving: the cat sees it
    expect(Math.atan2(w.toy.x, -w.toy.z)).toBeLessThan(Math.atan2(w.tip.x, -w.tip.z)); // trailing behind
  });

  it('moves the tip no faster than a hand can, however fast you move your look', () => {
    const w = settled(),
      x = w.tip.x,
      z = w.tip.z;
    play(w, 1 / 60, -300); // a jerk of the mouse
    const moved = Math.hypot(w.tip.x - x, w.tip.z - z);
    expect(moved).toBeLessThanOrEqual(5 / 60 + 1e-6);
    expect(moved).toBeGreaterThan(4 / 60); // as fast as it goes
  });

  it('flicks the feather up off the ground on a quick lift, higher the harder, and lets it fall back', () => {
    const small = settled(),
      big = settled();
    // up the screen as fast as `ms` (m/s at the tip), and back down
    const flick = (w: WandPlay, s: number, ms: number) =>
      Math.max(play(w, s, 0, -tilt(ms)), play(w, s, 0, tilt(ms)), play(w, 2));
    const hop = flick(small, 0.1, 4),
      throwUp = flick(big, 0.15, 5);
    expect(hop).toBeGreaterThan(0.05);
    expect(throwUp).toBeGreaterThan(hop);
    expect(throwUp).toBeLessThan(1.5); // not over your head
    expect(big.toyY).toBeCloseTo(0, 3); // down again
  });

  it("twitches a flicked feather, and cuts the cat's rest after a pounce short", () => {
    const w = settled();
    w.restS = 1.5;
    play(w, 0.15, 0, -tilt(4));
    play(w, 0.15);
    expect(w.twitchS).toBeGreaterThan(0);
    expect(w.restS).toBeLessThanOrEqual(0.3);
    play(w, 3);
    expect(w.twitchS).toBeLessThanOrEqual(0);
  });

  it('cuts the rest short for a feather flicked as the cat lands, while it still twitches from the last flick', () => {
    const w = settled();
    play(w, 0.15, 0, -tilt(4));
    expect(w.twitchS).toBeGreaterThan(0);
    w.restS = 1.5; // the pounce has just landed
    play(w, 1 / 60, 0, -tilt(4));
    expect(w.restS).toBeLessThanOrEqual(0.3);
  });
});

describe('leaping at a dangled feather', () => {
  it('leaps up at a feather dangled close over it, not one out of reach above, and snatches it if it stays', () => {
    const { cat } = colony(),
      w = startWand(cat, { x: 0, z: 0 }, 0);
    Object.assign(cat, { x: w.toy.x + 0.3, z: w.toy.z });
    w.hasSteered = true;
    w.stillS = 0;
    w.toyY = 0.5;
    expect(wandMove(w)).toBe(WandMove.LEAP);
    w.toyY = 1.2;
    expect(wandMove(w)).toBe(WandMove.WATCH); // too high: it waits
    w.toyY = 0.5;
    Object.assign(cat, { x: w.toy.x + 2, z: w.toy.z });
    expect(wandMove(w)).toBe(WandMove.STALK); // in under it first
    Object.assign(cat, { x: w.toy.x + 0.3, z: w.toy.z });
    const up = crouchAt(w, true, 0);
    expect(up).toBeGreaterThan(0.1);
    expect(up).toBeLessThan(0.5); // its paws reach the rest
    leapTop(w);
    expect(landed(w)).toBe(true);
    expect(w.catches).toBe(1);
    w.restS = 0;
    crouchAt(w, true, 0);
    w.toyY = 1; // lifted away as it leapt
    leapTop(w);
    expect(landed(w)).toBe(false);
  });
});

describe('landed', () => {
  it('catches the feather on the ground where the cat lands, and misses one flicked up out of reach', () => {
    const w = settled();
    w.landing = { ...w.toy };
    expect(landed(w)).toBe(true);
    expect(w.catches).toBe(1);
    w.landing = { ...w.toy };
    w.toyY = 0.25;
    expect(landed(w)).toBe(false);
    expect(w.catches).toBe(1);
  });
});

describe('wandInReach', () => {
  it('keeps the crouched cat on a feather in pouncing reach, on the side it crouched toward', () => {
    const { cat } = colony(),
      w = startWand(cat, { x: 0, z: 0 }, 0);
    const at = (d: number, rad: number) => {
      // the cat crouched facing north at the feather; now it is `d` away, `rad` round from there
      w.crouchRad = 0;
      Object.assign(cat, { x: w.toy.x - Math.sin(rad) * d, z: w.toy.z + Math.cos(rad) * d });
      return wandInReach(w);
    };
    expect(at(1, 0)).toBe(true);
    expect(at(1, 0.5)).toBe(true); // moved a little to the side
    expect(at(1, 1.5)).toBe(false); // swung round it
    expect(at(2, 0)).toBe(false); // pulled out of reach
    expect(at(0.2, 0)).toBe(false); // dropped at its feet: it jumps where it aimed
  });
});

describe('wandMove', () => {
  it('pounces at a feather that just moved within reach, creeps after one further off, and only watches one held still', () => {
    const { cat } = colony(),
      w = startWand(cat, { x: 0, z: 0 }, 0);
    w.hasSteered = true; // you have moved the wand
    const at = (d: number, stillS: number) => {
      Object.assign(cat, { x: w.toy.x + d, z: w.toy.z });
      w.stillS = stillS;
      return wandMove(w);
    };
    expect(at(1, 0.2)).toBe(WandMove.POUNCE);
    expect(at(1, 1.5)).toBe(WandMove.WATCH); // held still: nothing to jump at
    expect(at(0.3, 0.2)).toBe(WandMove.WATCH); // right by it
    expect(at(3, 0.2)).toBe(WandMove.STALK);
    expect(at(5, 0.2)).toBe(WandMove.WATCH); // too far to bother
    w.twitchS = 0.5;
    expect(at(5, 0.2)).toBe(WandMove.STALK); // unless it twitches
    w.twitchS = 0;
    w.restS = 1;
    expect(at(1, 0.2)).toBe(WandMove.WATCH); // resting after a pounce
  });

  it('waits for the first flick of a new game', () => {
    const { cat } = colony(),
      at = { x: 0, z: 0 },
      w = startWand(cat, at, 0);
    const near = () => Object.assign(cat, { x: w.toy.x + 1, z: w.toy.z }); // within reach of the feather
    near();
    expect(wandMove(w)).toBe(WandMove.WATCH);
    play(w, 0.5); // the string settles, but you haven't moved the wand
    near();
    expect(wandMove(w)).toBe(WandMove.WATCH);
    play(w, 0.3, px(1)); // the first move
    near();
    expect(wandMove(w)).toBe(WandMove.POUNCE);
  });
});

describe('walking with the wand (#1906)', () => {
  // you walk north at a walk for `s` seconds, from where `p` is, the wand stepped as you go
  const walkNorth = (w: WandPlay, p: { x: number; z: number; h: number }, s: number) => {
    p.h = 0;
    for (let t = 0; t < s - 1e-9; t += 1 / 60) {
      p.z -= 4.6 / 60;
      moveToy(w, p, 1 / 60, true);
    }
  };

  it('swings the wand back as you walk, the feather dragged on the ground behind you', () => {
    const p = { x: 0, z: 0, h: 0 },
      w = startWand(colony().cat, p, 0);
    walkNorth(w, p, 3);
    expect(w.hasSteered).toBe(true); // walking off moves it
    expect(w.heading).toBe(0); // you face the way you walk
    expect(w.tip.z).toBeGreaterThan(p.z); // the tip behind you, low
    expect(w.tip.y).toBeLessThan(0.5);
    expect(w.toy.z).toBeGreaterThan(p.z + 1); // and the feather further back, on the ground
    expect(w.toyY).toBeLessThan(0.05);
    expect(w.toyMs).toBeCloseTo(4.6, 1);
  });

  it('leaves the feather lying behind you when you stop, until your look swings the wand round in front', () => {
    const p = { x: 0, z: 0, h: 0 },
      w = startWand(colony().cat, p, 0);
    walkNorth(w, p, 3);
    for (let t = 0; t < 1; t += 1 / 60) moveToy(w, p, 1 / 60);
    const lay = { ...w.toy };
    for (let t = 0; t < 1; t += 1 / 60) moveToy(w, p, 1 / 60);
    expect(Math.hypot(w.toy.x - lay.x, w.toy.z - lay.z)).toBeLessThan(0.01); // it lies there
    expect(w.toy.z).toBeGreaterThan(p.z);
    steerWand(w, p, 1, 0, 0); // a nudge of your look
    for (let t = 0; t < 2; t += 1 / 60) moveToy(w, p, 1 / 60);
    expect(w.tip.z).toBeLessThan(p.z); // round in front of you, about the shoulder
    expect(w.heading).toBeGreaterThan(0); // a little to the right of where the camera looks, as at the start
    expect(w.heading).toBeLessThan(1.2);
  });

  it('gives the chase up as lost only with your cat still far from the feather after you stop (#2397)', () => {
    const chased = (back: number) => {
      const w = settled();
      w.dragged = true; // you walked, and stopped
      w.cat.x = w.toy.x;
      w.cat.z = w.toy.z + back;
      play(w, 4);
      return w;
    };
    const near = chased(2.5); // a couple of metres off, in plain view: the feather out of its reach
    expect(near.lost).toBe(false);
    expect(near.dragged).toBe(false);
    const far = chased(6); // held up well back, by a wall or the water
    expect(far.lost).toBe(true);
    expect(far.dragged).toBe(false);
  });

  it("doesn't count your cat lost when you hold the feather up, out of its chase, with it far back (#2397)", () => {
    const w = settled();
    steerWand(w, at, 0, (0.05 - w.aimArmRad) / WAND_TILT_RAD_PER_PX, 0); // the wand raised to about level
    play(w, 1);
    expect(w.toyY).toBeGreaterThan(0.3); // dangled
    w.dragged = true; // you walked, and stopped, your cat 6 m back
    w.cat.x = w.toy.x;
    w.cat.z = w.toy.z + 6;
    play(w, 4);
    expect(w.lost).toBe(false);
    expect(w.dragged).toBe(true); // held up, its give-up doesn't count down: it plays on
  });

  it('gives your cat its whole time to come up when you lower the feather late, before it counts as lost (#2397)', () => {
    const w = settled(),
      low = w.aimArmRad;
    steerWand(w, at, 0, (0.05 - w.aimArmRad) / WAND_TILT_RAD_PER_PX, 0); // the wand raised to about level
    play(w, 1);
    w.dragged = true; // you walked, and stopped, your cat 6 m back
    w.cat.x = w.toy.x;
    w.cat.z = w.toy.z + 6;
    play(w, 2.5); // held up a while
    steerWand(w, at, 0, (low - w.aimArmRad) / WAND_TILT_RAD_PER_PX, 0); // and lowered
    play(w, 1);
    expect(w.toyY).toBeLessThanOrEqual(0.15); // low enough to chase again
    expect(w.lost).toBe(false); // over 3 s since you stopped, but not 3 s it could chase
    play(w, 2.5); // it still doesn't come: held up after all
    expect(w.lost).toBe(true);
  });

  it('runs the cat after a feather dragged along the ground, even resting, and as fast as it goes', () => {
    const { cat } = colony(),
      w = startWand(cat, { x: 0, z: 0 }, 0);
    w.hasSteered = true;
    w.dragged = true;
    w.toyMs = 4.6;
    Object.assign(cat, { x: w.toy.x, z: w.toy.z + 0.9 }); // as far behind it as it keeps
    expect(wandMove(w)).toBe(WandMove.CHASE);
    expect(chaseMs(w)).toBeCloseTo(4.6);
    cat.z += 2;
    expect(chaseMs(w)).toBeGreaterThan(4.6); // further back, faster
    cat.z += 20;
    expect(chaseMs(w)).toBe(10); // up to its sprint, faster than you run
    cat.z -= 20;
    w.restS = 1;
    expect(wandMove(w)).toBe(WandMove.CHASE); // rested or not
    w.dragged = false; // you stopped, and it came up on the feather
    expect(wandMove(w)).toBe(WandMove.WATCH); // it rests, then pounces
    w.restS = 0;
    cat.z -= 2;
    expect(wandMove(w)).toBe(WandMove.POUNCE);
  });

  it('never runs the cat after a feather swept briskly while you stand: it creeps, rests and pounces as ever', () => {
    const { cat } = colony(),
      w = startWand(cat, at, 0);
    Object.assign(cat, { x: w.toy.x + 3, z: w.toy.z });
    let fastest = 0;
    for (let i = 0; i < 60; i++) {
      steerWand(w, at, px(3) * (i < 30 ? 1 : -1), 0, 0); // about 3 m/s at the tip, across and back
      moveToy(w, at, 1 / 60);
      fastest = Math.max(fastest, w.toyMs);
      expect(wandMove(w)).not.toBe(WandMove.CHASE);
    }
    expect(fastest).toBeGreaterThan(1.5); // faster than a dragged feather it would run after
  });
});

describe('running round a wall after the feather (#2393)', () => {
  type P = { x: number; z: number };
  // whether a–b crosses the wall from c to d (both strictly)
  const crosses = (a: P, b: P, c: P, d: P) => {
    const side = (p: P, q: P, r: P) => Math.sign((q.x - p.x) * (r.z - p.z) - (q.z - p.z) * (r.x - p.x));
    return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
  };
  const wallOf =
    (c: P, d: P): ClearStep =>
    (a, b) =>
      !crosses(a, b, c, d);
  // you walk from `p` through `to` in turn at a walk, then stand `standS`; your cat runs as the game has it, stopped by
  // what `clear` says is in its way
  const walk = (
    w: WandPlay,
    p: P & { h: number },
    to: P[],
    standS: number,
    clear: ClearStep,
    route: FindWay = () => null,
  ) => {
    const cat = w.cat,
      step = (walking: boolean) => {
        moveToy(w, p, 1 / 60, walking);
        recordTrail(w, p, clear, () => true);
        if (wandMove(w) !== WandMove.CHASE) return;
        const t = chaseTo(w, clear, route, 1 / 60),
          d = Math.hypot(t.x - cat.x, t.z - cat.z),
          s = Math.min(d, chaseMs(w) / 60),
          next = { x: cat.x + ((t.x - cat.x) / (d || 1)) * s, z: cat.z + ((t.z - cat.z) / (d || 1)) * s };
        if (clear(cat, next)) Object.assign(cat, next);
      };
    for (const q of to)
      for (;;) {
        const dx = q.x - p.x,
          dz = q.z - p.z,
          d = Math.hypot(dx, dz);
        if (d < 1e-6) break;
        const s = Math.min(d, 4.6 / 60);
        p.h = Math.atan2(dx, -dz);
        p.x += (dx / d) * s;
        p.z += (dz / d) * s;
        step(true);
      }
    for (let t = 0; t < standS; t += 1 / 60) step(false);
  };
  const begin = (p: P, catAt: P) => {
    const { cat } = colony();
    Object.assign(cat, catAt);
    return startWand(cat, p, 0);
  };

  it('runs round the corner of a wall you walked round, and reaches the feather', () => {
    const clear = wallOf({ x: 0, z: -30 }, { x: 0, z: 0 }), // a wall running north from (0, 0)
      p = { x: -2, z: 2, h: 0 },
      w = begin(p, { x: -2, z: 3 });
    walk(
      w,
      p,
      [
        { x: 2, z: 2 },
        { x: 2, z: -10 },
      ],
      4,
      clear,
    ); // east past its end, then north up its far side
    expect(clear(w.cat, w.toy)).toBe(true); // round on your side
    expect(w.lost).toBe(false);
    expect(w.dragged).toBe(false); // it came up on the feather
    expect(Math.hypot(w.toy.x - w.cat.x, w.toy.z - w.cat.z)).toBeLessThan(2);
  });

  it('runs straight at the feather when nothing is in the way, past the corners you turned', () => {
    const clear: ClearStep = () => true,
      p = { x: 0, z: 0, h: 0 },
      w = begin(p, { x: 0, z: 1 });
    walk(
      w,
      p,
      [
        { x: 6, z: 0 },
        { x: 6, z: -6 },
      ],
      0,
      clear,
    );
    chaseTo(w, clear, () => null, 1);
    expect(w.trailAt).toBe(w.trail.length);
    expect(chaseM(w)).toBeCloseTo(Math.hypot(w.toy.x - w.cat.x, w.toy.z - w.cat.z));
  });

  it("doesn't run past the feather to a corner you turned since it last looked, and runs to it once it can't see the feather", () => {
    const clear: ClearStep = () => true,
      p = { x: 0, z: 0, h: 0 },
      w = begin(p, { x: 0, z: 1 });
    walk(w, p, [{ x: 0, z: -2 }], 0, clear); // under way, its eyes on the feather
    let corners = 0,
      first = -1; // the first corner added since its last look
    for (let i = 0; i < 600; i++) {
      // north on open ground at a run: a corner every 4 m, each where you stood a step ago, ahead of the feather
      p.z -= 4.6 / 60;
      moveToy(w, p, 1 / 60, true);
      const n = w.trail.length;
      recordTrail(w, p, clear, () => true);
      if (w.trail.length === n) continue;
      corners++;
      if (first < 0) first = w.trailAt;
      const to = chaseTo(w, clear, () => null, 0), // no new look
        straight = Math.hypot(w.toy.x - w.cat.x, w.toy.z - w.cat.z);
      expect(to).toEqual(w.toy);
      expect(chaseM(w)).toBeCloseTo(straight); // nor counts a detour through it, which would speed it up
    }
    expect(corners).toBeGreaterThan(5);
    const hidden: ClearStep = a => a !== w.cat, // something now hides the feather, and every corner, from it
      to = chaseTo(w, hidden, () => null, 1); // and it looks
    expect(w.seesToy).toBe(false);
    expect(to).toBe(w.trail[first]); // the first corner you turned since it last saw the feather
  });

  it("is held up where you went a way it can't, through the water, and loses you", () => {
    const clear = wallOf({ x: -30, z: 0 }, { x: 30, z: 0 }), // the shore, all along z = 0
      p = { x: 0, z: 3, h: 0 },
      w = begin(p, { x: 0, z: 4 });
    walk(w, p, [{ x: 0, z: -6 }], 0, clear);
    expect(w.trail.every(c => c.z < 0)).toBe(true); // it started again across the water
    walk(w, p, [], 4, clear);
    expect(w.cat.z).toBeGreaterThan(0); // still on its side
    expect(w.lost).toBe(true);
  });

  it('finds its own way over a bridge where you waded through the water, and reaches the feather', () => {
    const clear = wallOf({ x: -30, z: 0 }, { x: 30, z: 0 }), // the water, all along z = 0 up to the bridge at x = 40
      bridge: FindWay = () => [
        { x: 40, z: 2 },
        { x: 40, z: -2 },
      ],
      p = { x: 0, z: 3, h: 0 },
      w = begin(p, { x: 0, z: 4 });
    walk(w, p, [{ x: 0, z: -6 }], 12, clear, bridge);
    expect(w.cat.z).toBeLessThan(0); // over on your side
    expect(w.lost).toBe(false);
    expect(Math.hypot(w.toy.x - w.cat.x, w.toy.z - w.cat.z)).toBeLessThan(2);
  });

  // a stream 3 m wide, from z = −3 to 0, but for a footbridge from x = 8 to 10; you wade through it from (0, 3) by way
  // of `to`, and stand `standS`, with your cat on the bank behind you, which doesn't wade. Gives the times it looked
  // for its own way (s), and the cat's z each step
  const stream = (to: P[], standS: number) => {
    const wet = (q: P) => q.z > -3 && q.z < 0 && (q.x < 8 || q.x > 10),
      // as cats.ts's clearWay, which looks only between the ends
      clear: ClearStep = (a, b) => {
        const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.2);
        for (let i = 1; i < n; i++)
          if (wet({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n })) return false;
        return true;
      },
      dry = (q: P) => !wet(q),
      looks: number[] = [],
      catZ: number[] = [],
      p = { x: 0, z: 3, h: 0 },
      w = begin(p, { x: 0, z: 4 });
    let s = 0;
    const findWay: FindWay = (a, b) => {
      looks.push(s);
      return gridPath(a, b, clear);
    };
    const step = (walking: boolean) => {
      s += 1 / 60;
      moveToy(w, p, 1 / 60, walking);
      recordTrail(w, p, clear, dry);
      catZ.push(w.cat.z);
      if (wandMove(w) !== WandMove.CHASE) return;
      const t = chaseTo(w, clear, findWay, 1 / 60),
        cat = w.cat,
        d = Math.hypot(t.x - cat.x, t.z - cat.z),
        m = Math.min(d, chaseMs(w) / 60),
        next = { x: cat.x + ((t.x - cat.x) / (d || 1)) * m, z: cat.z + ((t.z - cat.z) / (d || 1)) * m };
      if (dry(next) && clear(cat, next)) Object.assign(cat, next);
    };
    for (const q of to)
      for (;;) {
        const dx = q.x - p.x,
          dz = q.z - p.z,
          d = Math.hypot(dx, dz);
        if (d < 1e-6) break;
        const m = Math.min(d, 1.5 / 60); // a slow wade, and a walk on as slow
        p.x += (dx / d) * m;
        p.z += (dz / d) * m;
        step(true);
      }
    for (let t = 0; t < standS * 60; t++) step(false);
    return { w, looks, catZ };
  };

  it('finds its own way over a footbridge as you wade across the stream step by step, looking at most once a second', () => {
    const { w, looks } = stream([{ x: 0, z: -6 }], 12);
    expect(w.cat.z).toBeLessThan(-3); // over the bridge
    expect(w.lost).toBe(false);
    expect(Math.hypot(w.toy.x - w.cat.x, w.toy.z - w.cat.z)).toBeLessThan(2);
    expect(w.trail.length).toBeLessThan(4); // not a corner a step in the water
    for (let i = 1; i < looks.length; i++) expect(looks[i] - looks[i - 1]).toBeGreaterThan(0.99);
  });

  it('runs on from the end of its own way, not back to a corner of your trail from before it', () => {
    const p = { x: 0, z: 0 },
      w = begin(p, { x: 0, z: 0 }),
      corner = { x: -5, z: 0 }, // your trail's corner, which it couldn't see when it looked for its way
      toy = { x: 10, z: 0 };
    w.trail = [corner];
    w.trailAt = 0;
    w.toy = { ...toy };
    let blind = true; // at the start, it sees nothing
    const clear: ClearStep = (_a, b) => !blind && b === corner,
      way: FindWay = () => [{ x: 5, z: 5 }, { ...toy }];
    chaseTo(w, clear, way, 1);
    expect(w.wayAt).toBe(0);
    Object.assign(w.cat, toy); // at the way's end; the feather has gone on, out of sight, and the old corner is in sight
    w.wayAt = w.way.length;
    w.toy = { x: 20, z: 0 };
    blind = false;
    expect(chaseTo(w, clear, () => null, 1)).not.toBe(corner);
  });

  it('starts the trail again where you were moved to', () => {
    const p = { x: 0, z: 0 },
      w = begin(p, { x: 0, z: 1 });
    w.trail.push({ x: 1, z: 1 }, { x: 2, z: 2 });
    recordTrail(
      w,
      { x: 30, z: 0 },
      () => true,
      () => true,
    );
    expect(w.trail).toEqual([{ x: 30, z: 0 }]);
  });

  it('sprints after a feather a metre off through a wall but far round it', () => {
    const p = { x: 0, z: 0 },
      w = begin(p, { x: -0.5, z: 0 });
    w.toy = { x: 0.5, z: 0 };
    w.toyMs = 0;
    w.trail = [
      { x: -0.5, z: 4 },
      { x: 0.5, z: 4 },
    ]; // round the end of the wall between them, 4 m off
    w.trailAt = 0;
    w.seesToy = false; // it looked, and couldn't see it
    expect(chaseM(w)).toBeCloseTo(9);
    expect(chaseMs(w)).toBe(10);
  });
});
