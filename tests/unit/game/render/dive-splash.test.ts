// A dive's splash (#2603): more spray the worse it went in, and nothing thrown with reduced motion.
import { describe, expect, it } from 'vitest';
import { diveSplash } from '#game/render/dive-splash';
import type { PuffLook } from '#game/render/puffs';
import { DiveKind } from '#game/sim/dive';

function splash(kind: DiveKind, calm: boolean) {
  const puffs: (Omit<PuffLook, 'color'> & { r: number })[] = [];
  diveSplash({ emit: (x, _y, z, l) => void puffs.push({ ...l, r: Math.hypot(x, z) }) }, 0, 0, 0, kind, calm, () => 0.5);
  return puffs;
}

describe('diveSplash', () => {
  it('throws up more for a magplask than a clean dive, and most for a bomben', () => {
    const [clean, flat, bomb] = [DiveKind.CLEAN, DiveKind.MAGPLASK, DiveKind.BOMB].map(k => splash(k, false));
    expect(clean.length).toBeLessThan(flat.length);
    expect(flat.length).toBeLessThan(bomb.length);
    expect(Math.max(...bomb.map(p => p.rise))).toBeGreaterThan(Math.max(...clean.map(p => p.rise)));
  });

  it('starts the spray clear of the body, so the body is not drawn inside a puff', () => {
    for (const k of [DiveKind.CLEAN, DiveKind.MAGPLASK, DiveKind.BOMB])
      for (const p of splash(k, false)) expect(p.r - p.size / 2).toBeGreaterThanOrEqual(0.4);
  });

  it('with reduced motion leaves foam that fades where it lies', () => {
    for (const p of splash(DiveKind.BOMB, true)) expect([p.rise, p.vx, p.vz]).toEqual([0, 0, 0]);
  });
});
