import { describe, expect, it } from 'vitest';
import type { Car } from '#game/cars';
import { JetskiSpray, SPRAY_MIN_MS, sprayShares } from '#game/render/jetski-spray';
import { specFor } from '#game/sim/vehicle-spec';

const DT = 1 / 60;

/** A jetski heading north at `v` m/s with throttle `thr` and slide `slip`; only what the spray reads. */
const riding = (v: number, thr: number, slip = 0) => ({ T: specFor('jetski'), v, thr, slip }) as Car;

/** Runs the spray for `s` seconds with the hull moving north at its speed, and counts the puffs by height over the water. */
function spray(c: Car, s: number, shoreM = Number.POSITIVE_INFINITY) {
  const ys: number[] = [],
    sp = new JetskiSpray({
      puffs: { emit: (_x, y) => void ys.push(y) },
      surfaceAt: () => 0,
      shoreDistance: () => shoreM,
    }),
    at = { x: 0, z: 0, h: 0 };
  for (let t = 0; t < s; t += DT) {
    at.z -= c.v * DT;
    sp.update(DT, c, at);
  }
  return {
    tail: ys.filter(y => y === 0.3).length,
    side: ys.filter(y => y === 0.2).length,
    wake: ys.filter(y => y === 0.05).length,
  };
}

describe('sprayShares', () => {
  it('throws no rooster tail below planing speed or off the throttle, and its fullest past it', () => {
    expect(sprayShares(SPRAY_MIN_MS - 1, 1, 0).tail).toBe(0);
    expect(sprayShares(20, 0, 0).tail).toBe(0);
    expect(sprayShares(20, 1, 0).tail).toBe(1);
  });

  it('throws a side sheet only when the stern slides at speed', () => {
    expect(sprayShares(10, 1, 0.05).side).toBe(0);
    expect(sprayShares(3, 1, 0.4).side).toBe(0);
    expect(sprayShares(10, 1, 0.5).side).toBe(1);
  });
});

describe('JetskiSpray', () => {
  it('flat out it throws a rooster tail and leaves a wake a puff every 1.5 m', () => {
    const { tail, wake } = spray(riding(20, 1), 1);
    expect(tail).toBeGreaterThan(15);
    expect(wake).toBeGreaterThanOrEqual(12);
    expect(wake).toBeLessThanOrEqual(14);
  });

  it('drifting idle at walking pace throws nothing', () => {
    expect(spray(riding(1, 0), 2)).toEqual({ tail: 0, side: 0, wake: 0 });
  });

  it('up on the bank, flat out, it throws nothing', () => {
    expect(spray(riding(20, 1, 0.5), 1, -3)).toEqual({ tail: 0, side: 0, wake: 0 });
  });

  it('throws nothing for a car', () => {
    const ys: number[] = [],
      sp = new JetskiSpray({
        puffs: { emit: (_x, y) => void ys.push(y) },
        surfaceAt: () => 0,
        shoreDistance: () => Number.POSITIVE_INFINITY,
      });
    sp.update(1, { T: specFor('volvo'), v: 20, thr: 1, slip: 0.5 } as Car, { x: 0, z: 0, h: 0 });
    expect(ys).toEqual([]);
  });
});
