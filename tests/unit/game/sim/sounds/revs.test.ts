import { afterEach, describe, expect, it } from 'vitest';
import { GAME_INPUT } from '#game/sim/sounds/kinds';
import {
  BOOST_KICK,
  BOOST_PHASE,
  BOOST_REVS,
  BURNOUT_REVS,
  boostKick,
  boostShares,
  CHARGE_REVS_LIFT,
  CRUISE_LOAD,
  chargeShares,
  type Driving,
  engineShares,
  followBurnout,
  followLoad,
  type LoadInput,
  newBurnoutRevs,
  newEngineLoad,
  newEngineShares,
  newGearbox,
  newStartShares,
  registerEngineTunables,
  START,
  startShares,
} from '#game/sim/sounds/revs';
import { TURBO_SPARK } from '#game/sim/sounds/tyres';
import { Tunables } from '#game/sim/tunables';

// a car with a top speed of 30 m/s, so each of its three gears spans 10 m/s
const at = (speedMs: number, more: Partial<Driving> = {}): Driving => ({
  speedMs,
  topMs: 30,
  throttle: 0,
  damageShare: 0,
  ...more,
});

describe('engineShares', () => {
  it('idles at a standstill, and the throttle alone revs it a little before the car has moved', () => {
    const box = newGearbox();
    expect(engineShares(box, at(0), newEngineShares())).toEqual({
      revs: 0,
      throttle: 0,
      overrun: 1,
      boost: 0,
      kick: 0,
      speed: 0,
      damage: 0,
      starter: 0,
    });
    const blip = engineShares(box, at(0, { throttle: 1 }), newEngineShares());
    expect(blip[GAME_INPUT.REVS]).toBeCloseTo(0.25);
    expect(blip[GAME_INPUT.THROTTLE]).toBe(1);
  });

  it('climbs with speed inside a gear and drops at each change up', () => {
    const box = newGearbox();
    const revs = (speedMs: number) => engineShares(box, at(speedMs), newEngineShares())[GAME_INPUT.REVS];
    expect(revs(5)).toBeCloseTo(0.5);
    expect(revs(9.9)).toBeCloseTo(0.99);
    expect(revs(10)).toBeCloseTo(0.45); // second gear: the drop that is heard as the change
    expect(box.gear).toBe(1);
    expect(revs(15)).toBeCloseTo(0.725);
    expect(revs(20)).toBeCloseTo(0.45); // third
    expect(revs(25)).toBeCloseTo(0.625); // top gear climbs more slowly, to a cruise
    expect(revs(30)).toBeCloseTo(0.8); // flat out in top gear: a cruise, not the limiter
    expect(revs(40)).toBeCloseTo(0.8); // a mini-turbo takes the car past its top speed: the revs stay there
    expect(box.gear).toBe(2);
  });

  it('changes down a little under where it changed up, so a car held at that speed doesn’t hunt', () => {
    const box = newGearbox();
    const gear = (speedMs: number) => {
      engineShares(box, at(speedMs), newEngineShares());
      return box.gear;
    };
    expect(gear(10.2)).toBe(1);
    expect(gear(9.8)).toBe(1); // still second, its revs at the bottom
    expect(engineShares(box, at(9.8), newEngineShares())[GAME_INPUT.REVS]).toBeCloseTo(0.45);
    expect(gear(8.4)).toBe(0); // 1.5 m/s under: first again
    expect(gear(25)).toBe(2); // two changes in one frame, as after a `go` in the console
    expect(gear(0)).toBe(0);
  });

  it('reads reverse as it reads forwards, and gives the speed and the damage as shares', () => {
    const shares = engineShares(newGearbox(), at(-6, { throttle: -0.5, damageShare: 0.4 }), newEngineShares());
    expect(shares).toEqual({
      revs: expect.closeTo(0.6, 6),
      throttle: 0.5,
      overrun: 0.5,
      boost: 0,
      kick: 0,
      speed: expect.closeTo(0.2, 6),
      damage: 0.4,
      starter: 0,
    });
  });

  it('writes into the object it is given, and survives a car with no top speed', () => {
    const out = newEngineShares();
    expect(engineShares(newGearbox(), at(5, { topMs: 0, damageShare: 3 }), out)).toBe(out);
    expect(out).toEqual({ revs: 0, throttle: 0, overrun: 1, boost: 0, kick: 0, speed: 0, damage: 1, starter: 0 });
  });
});

describe('startShares', () => {
  const CRANK_S = 0.8;
  const startAt = (s: number) => {
    const out = startShares(s, CRANK_S, newStartShares());
    return out && { ...out };
  };

  it('turns the engine over below idle, unevenly and with nothing burning, gathering speed', () => {
    expect(startAt(0)).toEqual({ revs: START.CRANK_FROM, throttle: 0, roughness: START.CRANK_ROUGHNESS });
    expect(startAt(START.GATHERED_S)?.revs).toBeCloseTo(START.CRANK_GATHERED, 6);
    for (const s of [0.1, 0.4, 0.79]) {
      expect(startAt(s)?.revs).toBeLessThan(0);
      expect(startAt(s)?.throttle).toBe(0);
    }
  });

  it('catches: flares above idle with a blip of throttle, dips just under idle, then idles and gives way', () => {
    const top = startAt(CRANK_S + START.FLARE_S);
    expect(top?.revs).toBeCloseTo(START.FLARE, 6);
    expect(top?.roughness).toBeCloseTo(0, 6); // clean by the flare's top
    expect(startAt(CRANK_S + START.BLIP_TOP_S)?.throttle).toBeCloseTo(START.BLIP, 6);
    expect(startAt(CRANK_S + START.BLIP_DONE_S)?.throttle).toBeCloseTo(0, 6);
    expect(startAt(CRANK_S + START.STUMBLE_S)?.revs).toBeCloseTo(START.STUMBLE, 6);
    expect(startAt(CRANK_S + START.IDLE_S)).toBeNull();
  });
});

describe('followBurnout', () => {
  it('climbs to the spin’s revs at its own pace, and falls back faster once the wheels grip', () => {
    const state = newBurnoutRevs();
    expect(followBurnout(state, 1, 0.1)).toBeCloseTo(BURNOUT_REVS.RISE_PER_S * 0.1);
    for (let i = 0; i < 20; i++) followBurnout(state, 1, 0.1);
    expect(state.revs).toBeCloseTo(BURNOUT_REVS.FLOOR + BURNOUT_REVS.SPAN);
    expect(followBurnout(state, 0, 0.1)).toBeCloseTo(BURNOUT_REVS.FLOOR + BURNOUT_REVS.SPAN - 0.25);
    for (let i = 0; i < 10; i++) followBurnout(state, 0, 0.1);
    expect(state.revs).toBe(0);
  });
});

describe('boostKick', () => {
  it('hits at full the moment the boost fires and dies away fast, the blue’s shorter and softer', () => {
    expect(boostKick(TURBO_SPARK.ORANGE, 0)).toBe(1);
    expect(boostKick(TURBO_SPARK.ORANGE, BOOST_KICK.ORANGE_S / 2)).toBeCloseTo(0.5); // a straight fall, which the engine's glide rounds off
    expect(boostKick(TURBO_SPARK.ORANGE, BOOST_KICK.ORANGE_S)).toBe(0);
    expect(boostKick(TURBO_SPARK.BLUE, 0)).toBe(BOOST_KICK.BLUE_SHARE);
    expect(boostKick(TURBO_SPARK.BLUE, BOOST_KICK.BLUE_S)).toBe(0);
  });

  it('is silent before a boost has fired', () => {
    expect(boostKick(TURBO_SPARK.ORANGE, Number.POSITIVE_INFINITY)).toBe(0);
    expect(boostKick(TURBO_SPARK.ORANGE, -0.1)).toBe(0);
  });
});

describe('boostShares', () => {
  const driving = () => {
    const out = newEngineShares();
    out[GAME_INPUT.REVS] = 0.5;
    out[GAME_INPUT.THROTTLE] = 0.4;
    return out;
  };

  it('lifts the revs and opens the throttle while a boost runs, the orange spark’s more', () => {
    const orange = boostShares(TURBO_SPARK.ORANGE, BOOST_PHASE.FIRING, driving());
    const blue = boostShares(TURBO_SPARK.BLUE, BOOST_PHASE.FIRING, driving());
    expect(orange[GAME_INPUT.REVS]).toBeCloseTo(0.5 + BOOST_REVS.LIFT);
    expect(blue[GAME_INPUT.REVS]).toBeCloseTo(0.5 + BOOST_REVS.LIFT * BOOST_REVS.BLUE_SHARE);
    expect(orange[GAME_INPUT.THROTTLE]).toBe(BOOST_REVS.ORANGE_THROTTLE);
    expect(orange[GAME_INPUT.BOOST]).toBe(1); // the engine opens up, the blue's less
    expect(blue[GAME_INPUT.BOOST]).toBe(BOOST_REVS.BLUE_SHARE);
    expect(blue[GAME_INPUT.THROTTLE]).toBe(BOOST_REVS.BLUE_THROTTLE);
  });

  it('shuts the throttle with the revs still up as it crackles, and leaves the engine alone otherwise', () => {
    const crackle = boostShares(TURBO_SPARK.ORANGE, BOOST_PHASE.CRACKLING, driving());
    expect(crackle[GAME_INPUT.THROTTLE]).toBe(0);
    expect(crackle[GAME_INPUT.BOOST]).toBe(0);
    expect(crackle[GAME_INPUT.REVS]).toBeGreaterThan(0.5);
    expect(boostShares(TURBO_SPARK.ORANGE, BOOST_PHASE.NONE, driving())).toEqual(driving());
  });
});

describe('chargeShares', () => {
  it('lifts the revs a step at each spark a drift reaches, and not before the first', () => {
    const at = (spark: (typeof TURBO_SPARK)[keyof typeof TURBO_SPARK]) => {
      const out = newEngineShares();
      out[GAME_INPUT.REVS] = 0.5;
      return chargeShares(spark, out)[GAME_INPUT.REVS];
    };
    expect(at(TURBO_SPARK.NONE)).toBe(0.5);
    expect(at(TURBO_SPARK.BLUE)).toBeCloseTo(0.5 + CHARGE_REVS_LIFT / 2);
    expect(at(TURBO_SPARK.ORANGE)).toBeCloseTo(0.5 + CHARGE_REVS_LIFT);
  });
});

describe('followLoad', () => {
  const DT = 1 / 60;
  // a Volvo at 20 m/s on the flat, pedal down, at the moment the wander passes through 0
  const input = (more: Partial<LoadInput> = {}): LoadInput => ({
    throttle: 1,
    speedMs: 20,
    fullAccelMs2: 7,
    grade: 0,
    isSliding: false,
    nowS: 0,
    phaseS: 0,
    ...more,
  });
  // `s` seconds of frames, the speed climbing by `accelMs2` each second; the load at the end
  const run = (s: number, more: Partial<LoadInput> = {}, accelMs2 = 0) => {
    const state = newEngineLoad();
    let load = 0;
    for (let t = 0; t < s; t += DT) load = followLoad(state, input({ speedMs: 20 + accelMs2 * t, ...more }), DT);
    return load;
  };
  const wanderAtMost = CRUISE_LOAD.WANDER_LOAD;

  it('is full load while the car gains speed', () => {
    expect(run(3, {}, 4)).toBeCloseTo(1, 2);
  });

  it('eases to the cruise once the car holds its speed', () => {
    expect(Math.abs(run(5) - CRUISE_LOAD.CRUISE)).toBeLessThanOrEqual(wanderAtMost + 0.01);
  });

  it('works harder up a rise and less down a dip', () => {
    const up = run(5, { grade: 0.05 });
    const down = run(5, { grade: -0.05 });
    expect(up - down).toBeCloseTo(2 * 0.05 * CRUISE_LOAD.PER_GRADE, 1);
  });

  it('stays full in a drift and when it barely moves, and is nothing with the pedal up', () => {
    expect(run(5, { isSliding: true })).toBeCloseTo(1, 2);
    expect(run(5, { speedMs: 1 })).toBeCloseTo(1, 2);
    expect(run(5, { throttle: 0 })).toBe(0);
  });

  it('doesn’t swell to full load as traffic rolls to a stop with its pedal down', () => {
    const state = newEngineLoad();
    let load = 0;
    // from 6 m/s to a standstill over 3 s, slowing gently enough to keep the brake lights off
    for (let t = 0; t < 2.9; t += DT) load = followLoad(state, input({ speedMs: 6 - 2 * t }), DT);
    expect(load).toBeLessThan(CRUISE_LOAD.CRUISE + CRUISE_LOAD.WANDER_LOAD);
  });

  it('wanders a little at a cruise, and not at all while pulling', () => {
    const state = newEngineLoad();
    const loads: number[] = [];
    for (let t = 0; t < 20; t += DT) loads.push(followLoad(state, input({ nowS: t }), DT));
    const late = loads.slice(loads.length / 2);
    expect(Math.max(...late) - Math.min(...late)).toBeGreaterThan(0.03);
    expect(Math.abs(state.revsWander)).toBeLessThanOrEqual(CRUISE_LOAD.WANDER_REVS);
    const pulling = newEngineLoad();
    for (let t = 0; t < 3; t += DT) followLoad(pulling, input({ nowS: t, speedMs: 20 + 4 * t }), DT);
    expect(pulling.revsWander).toBeCloseTo(0, 3);
  });
});

describe('registerEngineTunables', () => {
  const t = new Tunables();
  registerEngineTunables(t);
  afterEach(() => t.reset());
  // ten seconds holding 20 m/s on the flat, at the moment the wander passes through 0
  const cruiseLoad = () => {
    const state = newEngineLoad();
    const holding: LoadInput = {
      throttle: 1,
      speedMs: 20,
      fullAccelMs2: 7,
      grade: 0,
      isSliding: false,
      nowS: 0,
      phaseS: 0,
    };
    let load = 0;
    for (let i = 0; i < 600; i++) load = followLoad(state, holding, 1 / 60);
    return load;
  };

  it('registers the cruise, the slope, the wander and the glides as engine.*', () => {
    expect(t.keys().filter(k => k.startsWith('engine.'))).toEqual([
      'engine.cruise',
      'engine.load-fall',
      'engine.load-rise',
      'engine.slope',
      'engine.wander-load',
      'engine.wander-revs',
    ]);
    expect(t.get('engine.cruise')).toBe(CRUISE_LOAD.CRUISE);
  });

  it('changes the load at once, and puts it back on reset', () => {
    const before = cruiseLoad();
    t.set('engine.cruise', 0.3);
    expect(cruiseLoad()).toBeCloseTo(before - 0.2, 2);
    t.reset();
    expect(cruiseLoad()).toBeCloseTo(before, 5);
  });
});
