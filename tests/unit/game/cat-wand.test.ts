import { describe, expect, it } from 'vitest';
import {
  chaseMs,
  crouchAt,
  landed,
  leapTop,
  moveToy,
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
