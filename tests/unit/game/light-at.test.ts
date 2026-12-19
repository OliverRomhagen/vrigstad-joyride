import { describe, expect, it } from 'vitest';
import { lightAt, MOON_LIGHT } from '#game/light-at';
import { LAMP_REACH_M, LampFault, newLamp, StreetLamps } from '#game/street-lamps';

/** a healthy lamp at about (x, z): moved a few cm south until its hash gives it no fault, so every lamp here lights */
function healthy(id: string, x: number, z: number) {
  for (let dz = 0; ; dz += 0.1) if (newLamp(x, z + dz).fault === LampFault.NONE) return { id, x, z: z + dz };
}
/**
 * Lamps on a street at z ≈ 0: one at x 0, which puts the grid's corner there, one at 49, just inside the first 50 m cell,
 * and one at 120, in the third. One more at (0, 55), in the second row of cells.
 */
const spots = [healthy('a', 0, 0), healthy('b', 49, 0), healthy('c', 120, 0), healthy('d', 0, 55)];
/** the lamps, lit and warm in full dark */
function litLamps() {
  const lamps = new StreetLamps(spots);
  for (let t = 0; t <= 12; t += 0.5) lamps.step(1, t);
  return lamps;
}

describe('lightAt (#1723)', () => {
  it('is full light by day, whatever the lamps', () => {
    const lamps = new StreetLamps(spots);
    lamps.step(0, 0);
    expect(lightAt(0, 0, lamps)).toBe(1);
    expect(lightAt(80, 30, lamps)).toBe(1);
  });

  it('is the moon’s light in the open at night, and near full under a lamp', () => {
    const lamps = litLamps();
    expect(lamps.lit).toBe(spots.length);
    expect(lightAt(80, 30, lamps)).toBeCloseTo(MOON_LIGHT, 6);
    const [, b] = spots;
    expect(lightAt(b.x, b.z, lamps)).toBeCloseTo(1, 6);
    expect(lightAt(b.x + 1, b.z, lamps)).toBeCloseTo(0.81, 5); // 1 m out: (1 − 1/10)²
  });

  it('lights only as far as half the pool drawn under a lamp, when its pool is given', () => {
    const short = { ...healthy('short', 0, 0), poolAcrossM: 14 }, // a short residential lamp's pool: 7 m out
      lamps = new StreetLamps([short]);
    for (let t = 0; t <= 12; t += 0.5) lamps.step(1, t);
    expect(lamps.lampLightAt(short.x + 3.5, short.z)).toBeCloseTo(0.25, 5); // halfway out: (1 − 3.5/7)²
    expect(lamps.lampLightAt(short.x + 7, short.z)).toBe(0); // where the drawn pool ends, so does the light
  });

  it('falls to nothing at a lamp’s reach', () => {
    const lamps = litLamps(),
      c = spots[2];
    expect(lamps.lampLightAt(c.x + LAMP_REACH_M - 1, c.z)).toBeCloseTo(0.01, 5);
    expect(lamps.lampLightAt(c.x + LAMP_REACH_M, c.z)).toBe(0);
    expect(lightAt(c.x + LAMP_REACH_M, c.z, lamps)).toBeCloseTo(MOON_LIGHT, 6);
  });

  it('is dark beside a broken lamp', () => {
    const lamps = litLamps(),
      c = spots[2];
    lamps.breakLamp(2);
    lamps.step(1, 13);
    expect(lightAt(c.x + 1, c.z, lamps)).toBeCloseTo(MOON_LIGHT, 6);
    expect(lightAt(spots[1].x, spots[1].z, lamps)).toBeCloseTo(1, 6); // the others still burn
  });

  it('finds a lamp in the next cell, across a cell’s edge or outside the grid', () => {
    const lamps = litLamps(),
      [a, b, , d] = spots;
    // 52 m is in the second cell; the lamp at 49 is in the first, 3 m away
    expect(lamps.lampLightAt(52, b.z)).toBeCloseTo((1 - (52 - b.x) / LAMP_REACH_M) ** 2, 5);
    // 48 m south of the street is still in the first row of cells; the lamp at 55 m is in the second
    expect(lamps.lampLightAt(d.x, 48)).toBeCloseTo((1 - (d.z - 48) / LAMP_REACH_M) ** 2, 5);
    // west of the grid's corner, north of it
    expect(lamps.lampLightAt(a.x - 4, a.z - 3)).toBeCloseTo((1 - 5 / LAMP_REACH_M) ** 2, 5);
  });

  it('reads the dark the lamps were stepped or landed at', () => {
    const lamps = new StreetLamps([]);
    lamps.step(0.5, 0);
    expect(lightAt(0, 0, lamps)).toBeCloseTo(0.5, 6);
    lamps.land(0, 1); // a jump into the day
    expect(lightAt(0, 0, lamps)).toBe(1);
  });

  it('is dark everywhere at night with no lamps at all', () => {
    const lamps = new StreetLamps([]);
    lamps.step(1, 0);
    expect(lightAt(0, 0, lamps)).toBeCloseTo(MOON_LIGHT, 6);
  });
});
