import { describe, expect, it } from 'vitest';
import { LakeWaves, WAVE_FADE_M } from '#world/lake-waves';

/** The highest and lowest the surface reaches at a spot over a minute. */
function range(waves: LakeWaves, x: number, z: number, shoreM?: number) {
  let hi = -1,
    lo = 1;
  for (let t = 0; t < 60; t += 0.05) {
    const h = waves.heightAt(x, z, t, shoreM);
    hi = Math.max(hi, h);
    lo = Math.min(lo, h);
  }
  return { hi, lo };
}

describe('LakeWaves', () => {
  it("is a lake's chop: a few centimetres in a light breeze, about 15 in a strong one, and never more", () => {
    const light = new LakeWaves({ windFromDeg: 250, windSpeedMps: 3 }),
      strong = new LakeWaves({ windFromDeg: 250, windSpeedMps: 20 });
    expect(light.crestM).toBeCloseTo(0.053, 3);
    expect(strong.crestM).toBeCloseTo(0.159, 3);
    const { hi, lo } = range(strong, 3, 7);
    expect(hi).toBeLessThanOrEqual(strong.crestM);
    expect(lo).toBeGreaterThanOrEqual(-strong.crestM);
    expect(hi).toBeGreaterThan(0.05);
  });

  it('lies flat without wind', () => {
    const calm = new LakeWaves({ windFromDeg: 250, windSpeedMps: 0 });
    expect(range(calm, 3, 7)).toEqual({ hi: 0, lo: 0 });
  });

  it('dies down towards the shore, and is flat at the waterline', () => {
    const waves = new LakeWaves({ windFromDeg: 250, windSpeedMps: 7 });
    const out = range(waves, 3, 7),
      near = range(waves, 3, 7, WAVE_FADE_M / 4);
    expect(near.hi).toBeCloseTo(out.hi / 4, 6);
    expect(range(waves, 3, 7, 0)).toEqual({ hi: 0, lo: 0 });
  });

  it('travels downwind: from the west, a crest moves east', () => {
    const waves = new LakeWaves({ windFromDeg: 270, windSpeedMps: 7 });
    // the longest train dominates: find a crest near x = 0 at t = 0, then where it is a moment later
    const crestNear = (t: number) => {
      let best = 0,
        at = 0;
      for (let x = -2; x <= 4; x += 0.01) {
        const h = waves.heightAt(x, 0, t);
        if (h > best) {
          best = h;
          at = x;
        }
      }
      return at;
    };
    expect(crestNear(0.2)).toBeGreaterThan(crestNear(0));
  });
});
