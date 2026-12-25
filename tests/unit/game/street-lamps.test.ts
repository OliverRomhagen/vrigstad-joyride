import { describe, expect, it } from 'vitest';
import {
  LAMP_WARMUP_S,
  type Lamp,
  LampFault,
  type LampLight,
  landLamp,
  newLamp,
  StreetLamps,
  stepLamp,
} from '#game/street-lamps';

const light = (): LampLight => ({ on: 0, warm: 0 });
/** a lamp of the given fault, found by walking along a street */
function lampWith(fault: LampFault): Lamp {
  for (let i = 0; ; i++) {
    const l = newLamp(i * 1.7, 30);
    if (l.fault === fault) return l;
  }
}
/** steps a lamp through `seconds` at `dark` in 0.1 s frames from `t0`; returns the last light */
function run(l: Lamp, dark: number, t0: number, seconds: number, each?: (t: number, o: LampLight) => void) {
  const o = light();
  for (let t = t0; t <= t0 + seconds + 1e-9; t += 0.1) {
    stepLamp(l, dark, t, o);
    each?.(t, o);
  }
  return o;
}

describe('street lamps (#144 §9.3)', () => {
  it('stay off by day and come on in the dark, within the stagger', () => {
    const l = lampWith(LampFault.NONE);
    expect(run(l, 0, 0, 20).on).toBe(0);
    let firstOn = Number.NaN;
    run(l, 1, 20, 4, (t, o) => {
      if (o.on > 0 && Number.isNaN(firstOn)) firstOn = t;
    });
    expect(firstOn - 20).toBeGreaterThanOrEqual(0);
    expect(firstOn - 20).toBeLessThanOrEqual(3.1);
  });

  it('warm up from dim red to full orange, steadily', () => {
    const l = lampWith(LampFault.NONE);
    let last = light();
    run(l, 1, 0, 3 + LAMP_WARMUP_S + 1, (_t, o) => {
      expect(o.warm).toBeGreaterThanOrEqual(last.warm);
      expect(o.on).toBeGreaterThanOrEqual(last.on);
      if (o.on > 0 && last.on === 0) expect(o.on).toBeLessThan(0.2); // struck: dim
      last = { ...o };
    });
    expect(last).toEqual({ on: 1, warm: 1 });
  });

  it('hold through a small dip in the dark, go out at once below it, and warm up again from red', () => {
    const l = lampWith(LampFault.NONE);
    run(l, 1, 0, 15);
    const threshold = 0.15 + 0.1 * (l.key / 4294967296);
    expect(run(l, threshold - 0.02, 15, 1).on).toBe(1); // inside the hysteresis
    expect(run(l, 0, 16, 0).on).toBe(0); // dark at once
    const back = run(l, 1, 17, 3.2);
    expect(back.warm).toBeLessThan(0.5);
  });

  it('give the same pinned dead and cycling counts for a fixed sample, and the same fault for the same place', () => {
    let dead = 0,
      cycling = 0;
    for (let i = 0; i < 10000; i++) {
      const f = newLamp((i % 100) * 13.1 - 650, Math.floor(i / 100) * 9.7 - 480).fault;
      if (f === LampFault.DEAD) dead++;
      if (f === LampFault.CYCLING) cycling++;
    }
    // The hash is fixed, so these 10 000 places always give the same counts, pinned here so a change to the
    // hash or the shares shows. The shares ask for about 50 and 70; this sample happens to give 38 and 76.
    expect(dead).toBe(38);
    expect(cycling).toBe(76);
    expect(newLamp(12.34, -5.67)).toEqual(newLamp(12.34, -5.67));
  });

  it('never light a dead lamp', () => {
    expect(run(lampWith(LampFault.DEAD), 1, 0, 60).on).toBe(0);
  });

  it('cycle a dying lamp: burn 20–40 s, dark 8–15 s, then back up from red', () => {
    const l = lampWith(LampFault.CYCLING);
    const spans: [boolean, number][] = []; // [lit, seconds] per stretch
    let litNow = false,
      since = 0;
    run(l, 1, 0, 300, (t, o) => {
      if (o.on > 0 !== litNow) {
        spans.push([litNow, t - since]);
        litNow = o.on > 0;
        since = t;
      }
    });
    const burns = spans.slice(1).filter(([lit]) => lit),
      rests = spans.slice(1).filter(([lit]) => !lit);
    expect(burns.length).toBeGreaterThan(3);
    for (const [, s] of burns) expect(s).toBeGreaterThanOrEqual(19.9);
    for (const [, s] of burns) expect(s).toBeLessThanOrEqual(40.1);
    for (const [, s] of rests) expect(s).toBeGreaterThanOrEqual(7.9);
    for (const [, s] of rests) expect(s).toBeLessThanOrEqual(15.1);
  });

  it('land in the right place after a long step', () => {
    const a = lampWith(LampFault.CYCLING),
      b = { ...a };
    const stepped = run(a, 1, 0, 200);
    const o = light();
    stepLamp(b, 1, 0, o);
    stepLamp(b, 1, 200, o);
    expect(o.on > 0).toBe(stepped.on > 0);
  });

  it('land lit and warm at once after a jump into the dark, and dark after a jump into the day', () => {
    const l = lampWith(LampFault.NONE),
      o = light();
    landLamp(l, 1, 50);
    expect(stepLamp(l, 1, 50, o)).toEqual({ on: 1, warm: 1 });
    landLamp(l, 0, 50);
    expect(stepLamp(l, 0, 50, o).on).toBe(0);
  });

  it('leave a cycling lamp where its cycle is, after its first burn', () => {
    const a = lampWith(LampFault.CYCLING);
    run(a, 1, 0, 200);
    const b = { ...a };
    landLamp(b, 1, 200);
    expect(b).toEqual(a);
  });
});

/** the first two healthy lamps along a street from x = 0, tried every 1.7 m (a faulty spot is skipped), so a few metres apart */
function twoLamps() {
  const spots = [];
  for (let x = 0; spots.length < 2; x += 1.7)
    if (newLamp(x, 30).fault === LampFault.NONE) spots.push({ id: `lamp-${spots.length}`, x, z: 30 });
  return new StreetLamps(spots);
}
/** steps the lamps through `seconds` at `dark` in 0.5 s frames from `t0` */
function steps(lamps: StreetLamps, dark: number, t0: number, seconds: number) {
  for (let t = t0; t <= t0 + seconds + 1e-9; t += 0.5) lamps.step(dark, t);
}

describe('StreetLamps (#1723)', () => {
  it('puts a broken lamp out for the rest of the night, and mends it by the next dusk', () => {
    const lamps = twoLamps();
    steps(lamps, 1, 0, 12);
    expect(Array.from(lamps.onByLamp)).toEqual([1, 1]);
    lamps.breakLamp(0);
    lamps.breakLamp(7); // no such lamp: nothing happens
    steps(lamps, 1, 12.5, 100);
    expect(Array.from(lamps.onByLamp)).toEqual([0, 1]);
    expect(lamps.lit).toBe(1);
    expect(lamps.warmCount).toBe(1); // broken while warm, it is no longer one of the lit
    steps(lamps, 0, 113, 1); // morning
    steps(lamps, 1, 200, 12); // and the next night
    expect(Array.from(lamps.onByLamp)).toEqual([1, 1]);
  });

  it('keeps a lamp broken by day out through the coming night', () => {
    const lamps = twoLamps();
    lamps.step(0, 0);
    lamps.breakLamp(1);
    steps(lamps, 0, 0.5, 5);
    steps(lamps, 1, 10, 12);
    expect(Array.from(lamps.onByLamp)).toEqual([1, 0]);
  });

  it('counts as warm only the lamps at full orange: landed in the dark, not just struck', () => {
    const struck = twoLamps();
    steps(struck, 1, 0, 4); // the dark comes: both have struck (LAMP_STAGGER_S) and are still warming up from red
    expect(struck.lit).toBe(2);
    expect(struck.warmCount).toBe(0);
    expect(struck.warmingSteps).toBeGreaterThan(0);
    const landed = twoLamps();
    landed.land(1, 0); // a visit that starts in the dark
    landed.step(1, 0);
    expect(landed.lit).toBe(2);
    expect(landed.warmCount).toBe(2);
    expect(landed.warmingSteps).toBe(0);
  });

  it('mends a broken lamp on a jump into the day', () => {
    const lamps = twoLamps();
    lamps.land(1, 0);
    lamps.breakLamp(0);
    lamps.step(1, 0);
    expect(lamps.onByLamp[0]).toBe(0);
    lamps.land(0, 10);
    lamps.land(1, 20);
    lamps.step(1, 20);
    expect(lamps.onByLamp[0]).toBe(1);
  });

  it("finds the lamp nearest a spot within reach, across the grid's cells, and none out of reach", () => {
    const lamps = new StreetLamps([
      { id: 'a', x: 0, z: 0 },
      { id: 'b', x: 49.5, z: 0 },
      { id: 'c', x: 51, z: 0 },
      { id: 'd', x: 200, z: 120 },
    ]);
    expect(lamps.lampNear(1, 1, 2)).toBe(0);
    expect(lamps.lampNear(50.4, 0, 2)).toBe(2); // c is 0.6 m off, b 0.9 m, in the cell before
    expect(lamps.lampNear(49.9, 0, 2)).toBe(1);
    expect(lamps.lampNear(199, 121.5, 2)).toBe(3);
    expect(lamps.lampNear(25, 0, 2)).toBe(-1);
    expect(new StreetLamps([]).lampNear(0, 0, 2)).toBe(-1);
  });
});
