import { describe, expect, it } from 'vitest';
import { WitnessMode } from '#game/sim/witness-modes';
import {
  CallerSide,
  callerSide,
  placeRing,
  type RingBand,
  type RingSpot,
  ringBand,
  stillCalling,
} from '#game/witness-hud';

const spot = (): RingSpot => ({ x: 0, y: 0, pinned: false, angleDeg: 0 });
// a phone held upright, 390 × 844, whose HUD pads 16 px a side, its minimap 108 px wide: the band is x 24 … 366,
// y about 219 … 594
const edges = { padLeft: 16, padRight: 16, minimapRight: 124 };
const phone = (): RingBand => ringBand(390, 844, true, edges, { left: 0, right: 0, top: 0, bottom: 0 });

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
    expect(Math.abs(s.angleDeg)).toBeLessThanOrEqual(3); // the band's middle is a little above the view's
  });

  it('kept below the minimap and the stars for someone on screen high up', () => {
    const s = placeRing(0, 0.95, 0.5, 390, 844, phone(), spot()); // their head near the top of the view
    expect(s.pinned).toBe(true);
    expect(s.y).toBeCloseTo(844 * 0.26);
  });

  it('low on the view for someone straight behind you, clear of the E prompt and the touch controls', () => {
    const band = phone(),
      s = placeRing(0, 0, 1.2, 390, 844, band, spot());
    expect(s.pinned).toBe(true);
    expect(s.x).toBeCloseTo(195);
    expect(s.y).toBeCloseTo(band.bottom);
    expect(s.y).toBeLessThanOrEqual(844 - 250);
    expect(s.angleDeg).toBe(90);
  });

  it('low for someone close behind you when the eye is below their ring, as in first person or the cockpit', () => {
    // the eye about 1.6 m up, their ring 2.3 m: behind the camera the mirrored projection puts it below the middle
    const band = phone(),
      below = placeRing(0, -0.4, 1.2, 390, 844, band, spot()),
      above = placeRing(0, 0.4, 1.2, 390, 844, band, spot());
    expect(below.pinned).toBe(true);
    expect(below.y).toBeCloseTo(band.bottom);
    expect(below.angleDeg).toBe(90);
    expect(below).toEqual(above);
  });

  it('moves smoothly round to the bottom as someone behind you passes the middle, without a jump', () => {
    const band = phone(),
      a = placeRing(0.14, 0, 1.2, 390, 844, band, spot()),
      b = placeRing(0.16, 0, 1.2, 390, 844, band, spot());
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(10);
  });

  it('on a phone on its side, starts right of the minimap and keeps a band to pin in', () => {
    const band = ringBand(
      844,
      390,
      true,
      { padLeft: 47, padRight: 47, minimapRight: 195 },
      { left: 0, right: 0, top: 0, bottom: 0 },
    );
    expect(band.left).toBe(207);
    expect(band.right).toBe(844 - 47 - 8);
    expect(band.bottom - band.top).toBeGreaterThan(100);
  });

  it('on the left for someone behind and to your left, though the projection comes out mirrored', () => {
    const s = placeRing(0.8, 0, 1.2, 390, 844, phone(), spot()); // behind the camera, a point to the left projects right
    expect(s.pinned).toBe(true);
    expect(s.x).toBeCloseTo(24);
  });
});

describe('the calls said together', () => {
  const caller = (mode: WitnessMode) => ({ witness: { mode } }) as Parameters<typeof stillCalling>[0][number];

  it('counts only those still on the phone when it is said', () => {
    expect(stillCalling([caller(WitnessMode.CALLING), caller(WitnessMode.NONE), caller(WitnessMode.CALLING)])).toBe(2);
  });

  it('counts nobody once every call was dropped, as on a respawn', () => {
    expect(stillCalling([caller(WitnessMode.NONE), { witness: undefined }])).toBe(0);
  });
});
