import { describe, expect, it } from 'vitest';
import { makeRope, type Rope, stepRope } from '#game/sim/rope';

const point = (r: Rope, i: number) => ({ x: r.at[i * 3], y: r.at[i * 3 + 1], z: r.at[i * 3 + 2] });
const run = (r: Rope, s: number, held: (t: number) => { x: number; y: number; z: number }, drag = 0.02) => {
  for (let t = 0; t < s - 1e-9; t += 1 / 60) stepRope(r, 1 / 60, held(t), drag);
};

describe('stepRope', () => {
  it('hangs straight down from where it is held, no longer than it is', () => {
    const top = { x: 0, y: 2, z: 0 },
      r = makeRope(8, 1, top, { x: 1, y: 2, z: 0 }); // laid out level
    run(r, 4, () => top);
    expect(point(r, 0)).toEqual(top);
    const end = point(r, 7);
    expect(end.x).toBeCloseTo(0, 1);
    expect(end.y).toBeCloseTo(1, 1);
    for (let i = 0; i < 7; i++) {
      const a = point(r, i),
        b = point(r, i + 1);
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeLessThan(r.segM * 1.02);
    }
  });

  it('lies on the ground rather than through it', () => {
    const top = { x: 0, y: 0.4, z: 0 },
      r = makeRope(8, 1, top, { x: 0.8, y: 0.4, z: 0 });
    run(r, 3, () => top);
    for (let i = 1; i < 8; i++) expect(point(r, i).y).toBeGreaterThanOrEqual(0);
    expect(point(r, 7).y).toBe(0);
  });

  it('follows where it is held, swings past when that stops, and comes to rest', () => {
    const r = makeRope(8, 1, { x: 0, y: 2, z: 0 }, { x: 0, y: 1, z: 0 });
    run(r, 0.5, t => ({ x: t * 2, y: 2, z: 0 })); // carried 1 m east in half a second
    let swing = 0;
    run(r, 1, () => {
      swing = Math.max(swing, point(r, 7).x - 1);
      return { x: 1, y: 2, z: 0 };
    });
    expect(swing).toBeGreaterThan(0.05); // swung on past
    run(r, 8, () => ({ x: 1, y: 2, z: 0 }));
    expect(point(r, 7).x).toBeCloseTo(1, 2); // and hangs below again
  });

  it('settles sooner the more drag it has', () => {
    const swingAfter = (drag: number) => {
      const r = makeRope(8, 1, { x: 0, y: 2, z: 0 }, { x: 1, y: 2, z: 0 }); // dropped from level
      run(r, 1.5, () => ({ x: 0, y: 2, z: 0 }), drag);
      return Math.abs(point(r, 7).x);
    };
    expect(swingAfter(0.08)).toBeLessThan(swingAfter(0.005));
  });
});
