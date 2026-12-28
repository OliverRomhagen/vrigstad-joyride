import { beforeAll, describe, expect, it, vi } from 'vitest';

// gun-preview.ts builds with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D context draws
// nothing, as gun-models.test.ts does
let fitDistance: typeof import('#game/render/gun-preview').fitDistance;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ fitDistance } = await import('#game/render/gun-preview'));
});

describe('fitDistance', () => {
  it('fits a sphere to the height of a wide box', () => {
    // 60° up and down: the sphere's edge is 30° off the view's middle, so 1 m away / sin 30° = 2 m
    expect(fitDistance(1, 60, 2)).toBeCloseTo(2);
  });

  it('fits a sphere to the width of a narrow box', () => {
    // half as wide as tall: tan of half the width's angle is tan 30° / 2
    const halfH = Math.atan(Math.tan(Math.PI / 6) / 2);
    expect(fitDistance(1, 60, 0.5)).toBeCloseTo(1 / Math.sin(halfH));
    expect(fitDistance(1, 60, 0.5)).toBeGreaterThan(fitDistance(1, 60, 1));
  });

  it('stands back in step with the size', () => {
    expect(fitDistance(0.6, 30, 1.5)).toBeCloseTo(3 * fitDistance(0.2, 30, 1.5));
  });
});
