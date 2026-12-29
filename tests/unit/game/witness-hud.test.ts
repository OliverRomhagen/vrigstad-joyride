import { describe, expect, it } from 'vitest';
import { CallerSide, callerSide, placeRing, type RingBand, type RingSpot, ringBand } from '#game/witness-hud';

const spot = (): RingSpot => ({ x: 0, y: 0, pinned: false, angleDeg: 0 });
// a phone held upright, 390 × 844: the band is x 24 … 366, y about 219 … 624
const phone = (): RingBand => ringBand(390, 844, true, { left: 0, right: 0, top: 0, bottom: 0 });

describe('which way a caller is from you', () => {
  // the view faces north, −z
  it('ahead, behind, left and right as the view faces', () => {
    expect(callerSide(0, -20, 0, -1)).toBe(CallerSide.AHEAD);
    expect(callerSide(0, 20, 0, -1)).toBe(CallerSide.BEHIND);
    expect(callerSide(20, 0, 0, -1)).toBe(CallerSide.RIGHT); // east
    expect(callerSide(-20, 0, 0, -1)).toBe(CallerSide.LEFT);
  });

  it('turns with the view: facing east, north is to your left', () => {
    expect(callerSide(0, -20, 1, 0)).toBe(CallerSide.LEFT);
  });
});

describe('where a caller’s ring goes', () => {
  it('over their head while they stand inside the band', () => {
    const s = placeRing(0, 0, 0.5, 390, 844, phone(), spot());
    expect(s).toMatchObject({ x: 195, y: 422, pinned: false });
  });

  it('pinned at the band’s right edge for someone off to the right, pointing right', () => {
    const s = placeRing(3, 0, 0.5, 390, 844, phone(), spot());
    expect(s.pinned).toBe(true);
    expect(s.x).toBeCloseTo(366);
    expect(s.angleDeg).toBeCloseTo(0, -1);
  });

  it('kept below the minimap and the stars for someone on screen high up', () => {
    const s = placeRing(0, 0.95, 0.5, 390, 844, phone(), spot()); // their head near the top of the view
    expect(s.pinned).toBe(true);
    expect(s.y).toBeCloseTo(844 * 0.26);
  });

  it('low on the view for someone straight behind you, over the touch controls', () => {
    const band = phone(),
      s = placeRing(0.05, -0.02, 1.2, 390, 844, band, spot());
    expect(s.pinned).toBe(true);
    expect(s.x).toBeCloseTo(195);
    expect(s.y).toBeCloseTo(band.bottom);
    expect(s.y).toBeLessThanOrEqual(844 - 220);
    expect(s.angleDeg).toBe(90);
  });

  it('on the left for someone behind and to your left, though the projection comes out mirrored', () => {
    const s = placeRing(0.8, 0, 1.2, 390, 844, phone(), spot()); // behind the camera, a point to the left projects right
    expect(s.pinned).toBe(true);
    expect(s.x).toBeCloseTo(24);
  });
});
