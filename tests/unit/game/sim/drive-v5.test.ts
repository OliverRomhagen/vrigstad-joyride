// The V5 driving model's physics lab (#spec "Körfysik V5"): each test is one of the lab's scenarios, on one car with the
// same parameters every run, and checks the behaviour the spec asks for rather than exact numbers, so tuning stays free.
import { describe, expect, it } from 'vitest';
import { DRIVE_V5, Drivetrain, tireCurve } from '../../../../src/game/sim/drive-v5';
import { specFor } from '../../../../src/game/sim/vehicle-spec';
import { Surface } from '../../../../src/world/data';
import { KMH, type Rig, rig, run, surface } from './drive-v5-rig';

const DRIVES = [Drivetrain.FWD, Drivetrain.RWD, Drivetrain.AWD] as const;
const clampUnit = (v: number, lo = -1) => Math.max(lo, Math.min(1, v));
const DEG = Math.PI / 180;

/** Steady on a circle at 15 m/s, then full throttle for 1.5 s: the turn's radius before and after, and the most body slip. */
function skidpad(drive: Drivetrain) {
  const r = rig('volvo', drive, 15);
  run(r, 4, (_t, q) => ({ steer: 0.35, thr: q.c.v < 15 ? 0.6 : 0.15 }));
  const before = r.c.v / r.c.yr;
  let maxBeta = 0;
  run(
    r,
    1.5,
    () => ({ steer: 0.35, thr: 1 }),
    q => {
      maxBeta = Math.max(maxBeta, Math.abs(q.s.beta));
    },
  );
  return { before, after: r.c.v / r.c.yr, maxBeta };
}

/** A handbrake turn in from `kmh`, then the driver holds a drift `targetRad` deep with counter-steer and throttle. */
function heldDrift(drive: Drivetrain, targetRad = 0.5, seconds = 8) {
  const r = rig('volvo', drive, 20);
  let held = 0;
  run(
    r,
    seconds,
    (t, q) =>
      t < 0.3
        ? { steer: -0.6 }
        : t < 0.8
          ? { steer: -0.6, handbrake: true }
          : {
              steer: clampUnit(q.s.beta * 1.2 + 1.5 * (q.s.beta - targetRad)),
              thr: clampUnit(0.5 + 2 * (targetRad - q.s.beta), 0),
            },
    q => {
      if (q.t > 2 && Math.abs(q.s.beta) > 0.25 && Math.abs(q.s.beta) < 0.9) held += 1 / 60;
    },
  );
  return held;
}

describe('the tyre', () => {
  it('peaks at its peak slip and keeps a sliding grip far past it, never nothing', () => {
    expect(tireCurve(0)).toBe(0);
    expect(tireCurve(0.5)).toBeLessThan(tireCurve(1));
    expect(tireCurve(1)).toBeCloseTo(1);
    expect(tireCurve(2)).toBeLessThan(1);
    expect(tireCurve(50)).toBeCloseTo(DRIVE_V5.SLIDE_GRIP, 2);
  });
});

describe('straight line', () => {
  it('pulls like a heavy car, reaches its top speed and stays on it, and runs straight', () => {
    const r = rig('volvo');
    let to100 = -1;
    run(
      r,
      45,
      () => ({ thr: 1 }),
      q => {
        if (to100 < 0 && q.c.v * KMH >= 100) to100 = q.t;
      },
    );
    expect(to100).toBeGreaterThan(8);
    expect(to100).toBeLessThan(15);
    expect(r.c.v).toBeGreaterThan(specFor('volvo').max * 0.95);
    expect(r.c.v).toBeLessThan(specFor('volvo').max * 1.02);
    expect(Math.abs(r.c.x)).toBeLessThan(0.5);
  });

  it('spins the driven wheels of a RWD car off the line, and an AWD car hardly', () => {
    const maxSlip = (drive: Drivetrain) => {
      const r = rig('volvo', drive),
        most = [0, 0, 0, 0];
      run(
        r,
        2,
        () => ({ thr: 1 }),
        q => {
          for (let i = 0; i < 4; i++) most[i] = Math.max(most[i], q.s.slipRatio[i]);
        },
      );
      return most;
    };
    const rwd = maxSlip(Drivetrain.RWD),
      awd = maxSlip(Drivetrain.AWD);
    expect(rwd[2]).toBeGreaterThan(DRIVE_V5.PEAK_SLIP_RATIO * 2);
    expect(rwd[0]).toBeLessThan(0.02); // the front only rolls
    expect(Math.max(...awd)).toBeLessThan(rwd[2] / 3);
  });

  it('slows on the engine with the throttle shut, and much harder on the brake', () => {
    const r = rig('volvo', undefined, 25);
    run(r, 2);
    const coast = (25 - r.c.v) / 2;
    expect(coast).toBeGreaterThan(0.3);
    expect(coast).toBeLessThan(2.5);
    const v = r.c.v;
    run(r, 1, () => ({ thr: -1 }));
    expect(v - r.c.v).toBeGreaterThan(7);
    expect(Math.abs(r.c.x)).toBeLessThan(0.5);
  });

  it('backs up when you hold the brake standing still, no faster than the reverse gear goes', () => {
    const r = run(rig('volvo'), 8, () => ({ thr: -1 }));
    expect(r.c.v).toBeLessThan(-5);
    expect(r.c.v).toBeGreaterThan(-7.5);
    expect(r.c.z).toBeGreaterThan(5); // nose north, so backing goes south
  });
});

describe('skidpad: throttle in a steady turn', () => {
  const pad = Object.fromEntries(DRIVES.map(d => [d, skidpad(d)]));
  it('pushes a FWD car wide', () => {
    expect(pad.fwd.after).toBeGreaterThan(pad.fwd.before * 1.2);
    expect(pad.fwd.maxBeta).toBeLessThan(5 * DEG);
  });
  it('swings a RWD car into oversteer', () => {
    expect(pad.rwd.after).toBeLessThan(pad.rwd.before);
    expect(pad.rwd.maxBeta).toBeGreaterThan(15 * DEG);
  });
  it('keeps an AWD car stable, and running wide less than a FWD one', () => {
    expect(pad.awd.maxBeta).toBeLessThan(5 * DEG);
    expect(pad.awd.after / pad.awd.before).toBeLessThan(pad.fwd.after / pad.fwd.before);
  });
});

describe('drifting', () => {
  it.each(DRIVES)(
    'a handbrake at 80 km/h turns a %s car in, and counter-steer catches it without a snap back',
    drive => {
      const r = rig('volvo', drive, 80 / KMH);
      let most = 0,
        wrongWay = 0,
        settledAt = -1;
      run(
        r,
        6,
        (t, q) =>
          t < 0.3
            ? { steer: -0.6 }
            : t < 0.9
              ? { steer: -0.6, handbrake: true }
              : { steer: clampUnit(q.s.beta * 2.5), thr: 0.3 },
        q => {
          most = Math.max(most, q.s.beta);
          wrongWay = Math.min(wrongWay, q.s.beta);
          if (settledAt < 0 && q.t > 1 && Math.abs(q.s.beta) < 5 * DEG) settledAt = q.t;
        },
      );
      expect(most).toBeGreaterThan(25 * DEG);
      expect(most).toBeLessThan(80 * DEG); // turned in, not spun
      expect(wrongWay).toBeGreaterThan(-10 * DEG);
      expect(settledAt).toBeGreaterThan(0);
      expect(settledAt).toBeLessThan(4);
    },
  );

  it('lets a RWD car hold a drift on the throttle, an AWD car a calmer one, and a FWD car none', () => {
    expect(heldDrift(Drivetrain.RWD)).toBeGreaterThan(4);
    expect(heldDrift(Drivetrain.AWD)).toBeGreaterThan(3);
    expect(heldDrift(Drivetrain.FWD)).toBeLessThan(1);
  });

  it('gives a RWD drift more angle for more throttle', () => {
    const meanBeta = (thr: number) => {
      const r = rig('volvo', Drivetrain.RWD, 20);
      let sum = 0,
        n = 0;
      run(
        r,
        5,
        t => (t < 0.3 ? { steer: -0.6 } : t < 0.8 ? { steer: -0.6, handbrake: true } : { steer: 0.15, thr }),
        q => {
          if (q.t > 2) {
            sum += q.s.beta;
            n++;
          }
        },
      );
      return sum / n;
    };
    expect(meanBeta(1)).toBeGreaterThan(meanBeta(0.3) + 5 * DEG);
  });
});

describe('surfaces', () => {
  it('lets a car coast on grass without an invisible brake: it slows a little more than on asphalt, not to a crawl', () => {
    const coast = (sf: Surface) => {
      const r = rig('volvo', undefined, 25);
      r.ground = surface(sf);
      return (25 - run(r, 2).c.v) / 2;
    };
    expect(coast(Surface.GRASS) - coast(Surface.ASPHALT)).toBeLessThan(0.8);
  });

  it('keeps a car straight and its speed with two wheels on the grass', () => {
    const r: Rig = rig('volvo', undefined, 25);
    const grass = surface(Surface.GRASS);
    r.ground = [grass[0], r.ground[1], grass[2], r.ground[3]]; // the left wheels
    run(r, 2, () => ({ thr: 0.3 }));
    expect(Math.abs(r.c.h)).toBeLessThan(0.1);
    expect(r.c.v).toBeGreaterThan(22);
  });

  it('grips less on gravel than on asphalt, and less on grass than on gravel', () => {
    const radius = (sf: Surface) => {
      const r = rig('volvo', Drivetrain.AWD, 12);
      r.ground = surface(sf);
      run(r, 5, (_t, q) => ({ steer: 0.6, thr: q.c.v < 12 ? 0.6 : 0.1 }));
      return r.c.v / r.c.yr;
    };
    const asphalt = radius(Surface.ASPHALT),
      gravel = radius(Surface.GRAVEL),
      grass = radius(Surface.GRASS);
    expect(gravel).toBeGreaterThan(asphalt);
    expect(grass).toBeGreaterThan(gravel);
  });
});

describe('weight transfer', () => {
  it('loads the front under braking, the rear under throttle and the outside wheels in a turn', () => {
    const r = rig('volvo', undefined, 25);
    run(r, 0.5, () => ({ thr: -1 }));
    expect(r.s.load[0] + r.s.load[1]).toBeGreaterThan((r.s.load[2] + r.s.load[3]) * 1.3);
    const a = run(rig('volvo', Drivetrain.AWD, 5), 0.5, () => ({ thr: 1 }));
    expect(a.s.load[2] + a.s.load[3]).toBeGreaterThan(a.s.load[0] + a.s.load[1]);
    const t = run(rig('volvo', undefined, 15), 2, () => ({ steer: 0.3, thr: 0.2 })); // a right turn
    expect(t.s.load[0]).toBeGreaterThan(t.s.load[1]);
    expect(t.s.load[2]).toBeGreaterThan(t.s.load[3]);
  });
});

describe('robustness', () => {
  it('stays finite standing still with full lock, at any frame rate', () => {
    for (const dt of [1 / 30, 1 / 144]) {
      const r = rig('saab');
      for (let t = 0; t < 3; t += dt) run(r, dt, () => ({ steer: 1, handbrake: t > 1 }));
      expect(Number.isFinite(r.c.x + r.c.z + r.c.h + r.c.v)).toBe(true);
      expect(Math.abs(r.c.v)).toBeLessThan(0.1);
    }
  });
});
