import { describe, expect, it } from 'vitest';
import { type LingerStay, type LingerStyle, lingerAt, planLinger } from '#game/sim/linger';
import { wrap } from '#world/math';
import { makeRnd } from '#world/random';

const AROUND = { x: 0, z: 0 },
  HOME = { x: 0.9, z: 0 }, // at the right of someone facing north
  STAY: LingerStay = { around: AROUND, home: HOME, h: 0, leaveH: 0, stayS: 600 };
const LOOKS: LingerStyle = { look: { everyS: 5, spreadS: 9, rad: 0.7 }, roam: null, turnS: 1.2 };
const ROAMS: LingerStyle = {
  look: { everyS: 6, spreadS: 8, rad: 0.7 },
  roam: {
    minM: 2,
    spreadM: 1.3,
    sideRad: Math.PI / 2,
    arcRad: 0.87,
    ms: 0.6,
    pauseS: 8,
    pauseSpreadS: 17,
    lookRad: 0.7,
    homeS: 45,
  },
  turnS: 1.2,
};
const DT = 0.1;
// each pose through the stay, a tenth of a second apart
const poses = (style: LingerStyle, stay = STAY, seed = 7) => {
  const plan = planLinger(makeRnd(seed), stay, style),
    out = [];
  for (let t = 0; t <= stay.stayS; t += DT) out.push({ t, ...lingerAt(plan, t, { x: 0, z: 0, h: 0 }) });
  return out;
};

describe('lingering through a stay', () => {
  it('looks about: another way now and then, turning smoothly, and the way they leave before they go', () => {
    const ps = poses(LOOKS, { ...STAY, leaveH: 2 }),
      ways = new Set(ps.map(p => p.h.toFixed(2)));
    expect(ways.size).toBeGreaterThan(20);
    for (const p of ps) expect([p.x, p.z]).toEqual([HOME.x, HOME.z]); // in place
    for (let i = 1; i < ps.length; i++) expect(Math.abs(wrap(ps[i].h - ps[i - 1].h))).toBeLessThan(0.25);
    expect(ps.at(-1)?.h).toBeCloseTo(2, 9);
  });

  it('roams their side of the place and back, at an amble, never through its middle', () => {
    const ps = poses(ROAMS);
    let away = 0;
    for (let i = 1; i < ps.length; i++) {
      const p = ps[i],
        r = Math.hypot(p.x - AROUND.x, p.z - AROUND.z);
      expect(Math.hypot(p.x - ps[i - 1].x, p.z - ps[i - 1].z)).toBeLessThanOrEqual(0.6 * DT + 1e-9);
      // a turn, at most half round, eased: fastest in its middle, at 1.5 times its mean rate
      expect(Math.abs(wrap(p.h - ps[i - 1].h))).toBeLessThanOrEqual(((Math.PI * 1.5) / ROAMS.turnS) * DT + 1e-9);
      expect(r).toBeLessThanOrEqual(3.3 + 1e-9);
      expect(r).toBeGreaterThan(0.6);
      expect(p.x).toBeGreaterThan(0); // their right: east, facing north
      if (Math.hypot(p.x - HOME.x, p.z - HOME.z) > 0.5) away += DT;
    }
    expect(away).toBeGreaterThan(300); // most of a ten-minute stay
    for (const p of ps)
      if (p.t < 45 || p.t > STAY.stayS - 45) {
        expect(p.x).toBeCloseTo(HOME.x, 9);
        expect(p.z).toBeCloseTo(HOME.z, 9);
      }
  });

  it('never jumps or turns in a blink, nor leaves their side, whatever the stream and the stay', () => {
    // the worst of each stay, asserted once: an expect per pose, 240 000 of them, took about 2 s alone and timed out
    // under a loaded full run
    for (let seed = 1; seed <= 50; seed++) {
      const ps = poses(ROAMS, { ...STAY, stayS: 300 + seed * 7, leaveH: seed }, seed);
      let step = 0,
        turn = 0,
        nearest = Infinity,
        west = Infinity;
      for (let i = 1; i < ps.length; i++) {
        const p = ps[i];
        step = Math.max(step, Math.hypot(p.x - ps[i - 1].x, p.z - ps[i - 1].z));
        turn = Math.max(turn, Math.abs(wrap(p.h - ps[i - 1].h)));
        nearest = Math.min(nearest, Math.hypot(p.x, p.z));
        west = Math.min(west, p.x);
      }
      expect(step).toBeLessThanOrEqual(0.6 * DT + 1e-9);
      // a turn to where they look while the way they look itself turns: at most two eased turns' rates at once
      expect(turn).toBeLessThanOrEqual(((2 * Math.PI * 1.5) / ROAMS.turnS) * DT + 1e-9);
      expect(nearest).toBeGreaterThan(0.6);
      expect(west).toBeGreaterThan(0);
    }
  });

  it('roams only where they can stand, by ways they can stand on', () => {
    // a road along x = 2.2 that their side runs into
    const canStand = (x: number) => x < 2.2,
      ps = poses(ROAMS, { ...STAY, canStand });
    for (const p of ps) expect(p.x).toBeLessThan(2.2);
    expect(ps.some(p => Math.hypot(p.x - HOME.x, p.z - HOME.z) > 0.5)).toBe(true); // and still roam
  });

  it('stays home on a stay too short to roam, looking about', () => {
    const ps = poses(ROAMS, { ...STAY, stayS: 95 });
    for (const p of ps) expect([p.x, p.z]).toEqual([HOME.x, HOME.z]);
    expect(new Set(ps.map(p => p.h.toFixed(2))).size).toBeGreaterThan(5);
  });

  it('is the same from the same stream, and another from another', () => {
    expect(poses(ROAMS)).toEqual(poses(ROAMS));
    expect(poses(ROAMS, STAY, 8)).not.toEqual(poses(ROAMS));
  });
});
