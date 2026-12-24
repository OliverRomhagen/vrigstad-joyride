import { describe, expect, it } from 'vitest';
import {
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

const at = { x: 0, z: 0 };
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
