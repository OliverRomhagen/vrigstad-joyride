import { describe, expect, it } from 'vitest';
import { SURFACE_MU, type TyreParams, tyreCurve, tyreForce } from '#game/sim/tyre';
import { Surface } from '#world/data';

// the car's numbers (CAR_TYRE), written out here so the tyre core is tested on its own
const P: TyreParams = { mu: 1.05, slideGrip: 0.72, slideFalloff: 1.2, peakSlipAngle: 0.15, loadExp: 0.85, assist: 0 };
const out = { along: 0, lateral: 0 };
const contact = (over: Partial<Parameters<typeof tyreForce>[0]> = {}) => ({
  load: 3000,
  n0: 3000,
  muScale: 1,
  rr: 0,
  demand: 0,
  forwardV: 10,
  lateralV: 0,
  ...over,
});

describe('the tyre curve', () => {
  it('rises to its peak at slip 1, falls past it, and keeps a sliding grip far past it, never nothing', () => {
    expect(tyreCurve(0, P)).toBe(0);
    expect(tyreCurve(0.5, P)).toBeLessThan(tyreCurve(1, P));
    expect(tyreCurve(1, P)).toBeCloseTo(1);
    expect(tyreCurve(2, P)).toBeLessThan(1);
    expect(tyreCurve(50, P)).toBeCloseTo(P.slideGrip, 2);
  });
});

describe('the friction circle', () => {
  // mu 1 at the reference load: the wheel's grip is exactly n0 newtons, so the budget is easy to check by hand
  const base = { ...P, mu: 1 };

  it('never pushes harder than the grip budget', () => {
    for (const demand of [0, 400, 2000, 5000]) {
      for (const lateralV of [0, 0.5, 3, 12]) {
        tyreForce(contact({ demand, lateralV }), base, out);
        expect(Math.hypot(out.along, out.lateral)).toBeLessThanOrEqual(3000 + 1e-9);
      }
    }
  });

  it('gives less lateral grip when the wheel is also pushed along, and less along when it slides sideways', () => {
    tyreForce(contact({ lateralV: 3 }), base, out);
    const lateralAlone = out.lateral;
    tyreForce(contact({ lateralV: 3, demand: 1200 }), base, out);
    expect(Math.abs(out.lateral)).toBeLessThan(Math.abs(lateralAlone));

    tyreForce(contact({ demand: 1200 }), base, out);
    const alongAlone = out.along;
    tyreForce(contact({ demand: 1200, lateralV: 4 }), base, out);
    expect(Math.abs(out.along)).toBeLessThan(Math.abs(alongAlone));
  });

  it('never pushes along harder than the demand asked', () => {
    tyreForce(contact({ demand: 300 }), base, out);
    expect(out.along).toBeCloseTo(300);
    tyreForce(contact({ demand: -300 }), base, out);
    expect(out.along).toBeCloseTo(-300);
    tyreForce(contact({ demand: 0 }), base, out);
    expect(out.along).toBe(0);
  });

  it('grips further along than across by alongScale, with the same sideways grip: better brakes stop, not turn', () => {
    tyreForce(contact({ demand: 1500, lateralV: 3 }), base, out);
    const circle = { ...out };
    tyreForce(contact({ demand: 2250, lateralV: 3, alongScale: 1.5 }), base, out);
    expect(out.lateral).toBeCloseTo(circle.lateral); // the same share of the ellipse asked: the same sideways grip
    expect(out.along).toBeCloseTo(1.5 * circle.along);
    tyreForce(contact({ demand: 4500, alongScale: 1.5 }), base, out);
    expect(out.along).toBeCloseTo(4500); // its peak along: 1.5 times the grip of 3000
  });

  it('opposes a sideways slide', () => {
    tyreForce(contact({ lateralV: 2 }), base, out);
    expect(out.lateral).toBeLessThan(0);
    tyreForce(contact({ lateralV: -2 }), base, out);
    expect(out.lateral).toBeGreaterThan(0);
  });
});

describe('load sensitivity', () => {
  it('gives less than twice the grip for twice the load', () => {
    tyreForce(contact({ load: 3000, lateralV: 3 }), P, out);
    const one = out.lateral;
    tyreForce(contact({ load: 6000, lateralV: 3 }), P, out);
    const two = out.lateral;
    expect(Math.abs(two)).toBeGreaterThan(Math.abs(one));
    expect(Math.abs(two)).toBeLessThan(2 * Math.abs(one));
    expect(two / one).toBeCloseTo(2 ** 0.85, 5);
  });
});

describe('at rest', () => {
  it('stays finite at zero speed and zero load', () => {
    tyreForce(contact({ load: 0, forwardV: 0, lateralV: 0, demand: 0 }), P, out);
    expect(Number.isFinite(out.along + out.lateral)).toBe(true);
    expect(out.along).toBe(0);
    expect(out.lateral).toBe(0);
    tyreForce(contact({ forwardV: 0, lateralV: 2, demand: 1000 }), P, out);
    expect(Number.isFinite(out.along + out.lateral)).toBe(true);
    expect(Math.abs(out.lateral)).toBeLessThanOrEqual(3000 * P.mu);
  });
});

describe('the surfaces', () => {
  it('grips less on gravel than on asphalt, and less on grass than on gravel, and rolls harder off road', () => {
    const mu = (s: Surface) => SURFACE_MU[s].mu;
    expect(mu(Surface.ASPHALT)).toBe(1);
    expect(mu(Surface.PAVING)).toBeCloseTo(0.95);
    expect(mu(Surface.CONCRETE)).toBeCloseTo(0.95);
    expect(mu(Surface.GRAVEL)).toBeGreaterThan(mu(Surface.GRASS));
    expect(mu(Surface.UNPAVED)).toBeCloseTo(mu(Surface.GRAVEL));
    expect(mu(Surface.UNKNOWN)).toBeCloseTo(mu(Surface.GRASS));
    expect(SURFACE_MU[Surface.GRASS].rr).toBeGreaterThan(SURFACE_MU[Surface.GRAVEL].rr);
    expect(SURFACE_MU[Surface.GRAVEL].rr).toBeGreaterThan(SURFACE_MU[Surface.ASPHALT].rr);
  });
});

describe('traction control and ABS (assist)', () => {
  const A: TyreParams = { ...P, mu: 1, assist: 0.95 };
  it('holds a full press at the peak, so pressing harder never gives less', () => {
    const half = tyreForce(contact({ demand: 1500 }), A, out).along,
      full = tyreForce(contact({ demand: 9000 }), A, out).along,
      brake = tyreForce(contact({ demand: -9000 }), A, out).along;
    expect(full).toBeGreaterThanOrEqual(half);
    // a slip held at 0.95 of the peak, where the curve is all but flat: nearly the whole grip
    expect(full).toBeCloseTo(3000 * tyreCurve(0.95, A), 0);
    expect(brake).toBeCloseTo(-3000 * tyreCurve(0.95, A), 0);
  });

  it('gives the drive only its least share at the sideways peak: a corner keeps most of its grip under throttle', () => {
    const side = Math.tan(P.peakSlipAngle) * 10; // the lateral speed at the peak slip, at 10 m/s
    const cornering = tyreForce(contact({ lateralV: side }), A, out).lateral,
      withThrottle = tyreForce(contact({ lateralV: side, demand: 9000 }), A, out);
    expect(withThrottle.along).toBeLessThan(0.5 * 3000); // the drive gets only the least share at the peak
    expect(Math.abs(withThrottle.lateral)).toBeGreaterThan(0.9 * Math.abs(cornering));
  });

  it('still brakes a tyre sliding sideways past its peak', () => {
    const side = 2 * Math.tan(P.peakSlipAngle) * 10; // twice the peak slip
    expect(tyreForce(contact({ lateralV: side, demand: -9000 }), A, out).along).toBeLessThan(0);
  });
});
