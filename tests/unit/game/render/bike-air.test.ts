import { describe, expect, it } from 'vitest';
import { BIKE_GRAVITY_MS2, clearance, flyStep, HOP_MS, LAUNCH_MIN_MS, restingAir } from '#game/render/bike-air';

// a ramp climbing 1 m in every 5 up to its lip at x = 10 m, then flat
const ramp = (x: number) => (x < 10 ? Math.max(0, x) * 0.2 : 2);

// the bike's wheels, 1.48 m apart about x, over `ground`
const wheels = (ground: (x: number) => number, x: number) => ({
  frontY: ground(x + 0.74),
  rearY: ground(x - 0.74),
  wheelbaseM: 1.48,
});

// rides over `ground` along x at `speedMs` for `s` seconds at `fps`, and says how high it got off the ground and for how long
function ride(ground: (x: number) => number, speedMs: number, s: number, fps = 60, hopAt = -1) {
  const dt = 1 / fps,
    a = restingAir(ground(0));
  let x = 0,
    top = 0,
    airS = 0,
    landMs = 0;
  for (let t = 0; t < s; t += dt) {
    x += speedMs * dt;
    flyStep(a, wheels(ground, x), speedMs, dt, hopAt >= 0 && t >= hopAt && t < hopAt + dt ? HOP_MS : 0);
    top = Math.max(top, clearance(a));
    if (a.air) airS += dt;
    landMs = Math.max(landMs, a.landMs);
  }
  return { top, airS, landMs, a };
}

describe('the motocross bike in the air (#299)', () => {
  it('stays on its wheels on flat ground and up a steady slope, however fast', () => {
    expect(ride(() => 0, 25, 2).top).toBe(0);
    expect(ride(x => x * 0.2, 25, 2).top).toBe(0);
  });

  it("flies off a ramp's lip at speed, as high as its climb rate carries it, and lands again", () => {
    const speed = 15,
      climb = speed * 0.2, // 3 m/s up as it leaves the lip
      { top, airS, a } = ride(ramp, speed, 3);
    // it leaves as the front wheel passes the lip, its middle still on the ramp half a wheelbase below it, so it rises
    // that much less above the flat than the climb rate alone would carry it
    const arc = (climb * climb) / (2 * BIKE_GRAVITY_MS2);
    expect(top).toBeGreaterThan(arc - 0.74 * 0.2 - 0.03);
    expect(top).toBeLessThan(arc);
    expect(airS).toBeGreaterThan(0.3);
    expect(a.air).toBe(false);
    expect(a.y).toBe(2);
  });

  it('bumps over a curb rather than flying off it, even at speed', () => {
    const curb = (x: number) => (x < 5 ? 0 : 0.15); // a 15 cm kerb, met square on
    expect(ride(curb, 8, 2).top).toBeLessThan(0.05);
    expect(ride(curb, 20, 2).top).toBeLessThan(0.2); // at 72 km/h a kerb does throw it a little
  });

  it('rolls over the same lip below the launch speed', () => {
    expect(ride(ramp, LAUNCH_MIN_MS - 1, 4).top).toBe(0);
  });

  it('hops as high and as long at any frame rate, and lands as fast as it left', () => {
    const want = (HOP_MS * HOP_MS) / (2 * BIKE_GRAVITY_MS2);
    for (const fps of [30, 60, 144]) {
      const { top, airS, landMs } = ride(() => 0, 0, 1.5, fps, 0.1);
      expect(top).toBeCloseTo(want, 2);
      expect(airS).toBeCloseTo((2 * HOP_MS) / BIKE_GRAVITY_MS2, 1);
      expect(landMs).toBeCloseTo(HOP_MS, 0);
    }
  });

  it('falls off a drop on its arc rather than snapping down to the ground', () => {
    const cliff = (x: number) => (x < 5 ? 0 : -5);
    const a = restingAir(0);
    let x = 0;
    for (let i = 0; i < 30; i++) {
      x += 15 / 60;
      flyStep(a, wheels(cliff, x), 15, 1 / 60);
    }
    // it left as its front wheel passed the edge, at x = 5 - 0.74, and has fallen on its arc since, not the 5 m at once
    const t = (x - (5 - 0.74)) / 15;
    expect(a.air).toBe(true);
    expect(a.y).toBeCloseTo(-(BIKE_GRAVITY_MS2 * t * t) / 2, 1);
    expect(clearance(a)).toBeGreaterThan(4.5); // above the ground 5 m down
  });
});
