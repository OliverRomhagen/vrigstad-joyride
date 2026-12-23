import { describe, expect, it } from 'vitest';
import { AIRTIME, LandingKind, landingKind } from '#game/sim/airtime';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { partsFor, shelfFor } from '#game/sim/car-parts';
import { PERFORMANCE } from '#game/sim/parts/performance';
import {
  accelOf,
  brakeShare,
  dirtGripShare,
  gripShare,
  landingShare,
  noMods,
  offroadGripShare,
  topSpeedOf,
  UPGRADES,
  upgradesFor,
} from '#game/sim/upgrades';
import { type CarType, specFor, VEHICLE_SPECS } from '#game/sim/vehicle-spec';

const carOf = (type: CarType, parts = {}, engine = false) => ({
  type,
  T: specFor(type),
  mods: { ...noMods(), engine },
  limiterOff: false,
  parts,
});
const volvo = (parts = {}, engine = false) => carOf('volvo', parts, engine);

describe("Plåt-Pelle's performance parts (#462)", () => {
  it('has the issue’s options, priced under the big turbo, which is the dearest part', () => {
    const kr = (slot: string) => shelfFor(slot)!.options.map(o => [o.id, o.kr]);
    expect(kr(PART_SLOTS.TURBO)).toEqual([
      ['small', 450],
      ['big', 900],
    ]);
    expect(kr(PART_SLOTS.GEARBOX)).toEqual([['short', 350]]);
    expect(kr(PART_SLOTS.BRAKES)).toEqual([
      ['sport', 250],
      ['racing', 500],
    ]);
    expect(kr(PART_SLOTS.TYRES)).toEqual([
      ['sport', 300],
      ['studded', 400],
    ]);
  });

  it('fits turbo and gearbox on the cars and tractors, brakes on every vehicle but the police car, tyres on every car', () => {
    const slots = (t: CarType) => partsFor(t).map(s => s.slot);
    expect(slots('volvo')).toEqual(expect.arrayContaining(['turbo', 'gearbox', 'brakes', 'tyres']));
    expect(slots('traktor')).toEqual(expect.arrayContaining(['turbo', 'gearbox', 'brakes', 'tyres']));
    expect(slots('crosser')).toEqual([
      'brakes',
      'bike-suspension',
      'sprocket',
      'bike-tyres',
      'pipe',
      'neon',
      'plastics',
      'graphics',
      'number',
      'bike-rims',
    ]); // neon fits every civilian type, the bike too
    expect(slots('volvo')).not.toContain('sprocket');
    expect(slots('polis')).toEqual([]);
  });

  it('gives a turbo pull first, top speed second, and the big one costs grip', () => {
    const top = VEHICLE_SPECS.volvo.max;
    const small = volvo({ turbo: 'small' }),
      big = volvo({ turbo: 'big' });
    expect(topSpeedOf(small)).toBeCloseTo(top * PERFORMANCE.SMALL_TURBO_TOP);
    expect(accelOf(small)).toBeCloseTo(VEHICLE_SPECS.volvo.acc * PERFORMANCE.SMALL_TURBO_ACC);
    expect(topSpeedOf(big)).toBeGreaterThan(topSpeedOf(small));
    expect(accelOf(big)).toBeGreaterThan(accelOf(small));
    expect(accelOf(big) / VEHICLE_SPECS.volvo.acc).toBeGreaterThan(topSpeedOf(big) / top);
    expect(gripShare(big.mods, big.parts)).toBeLessThan(1);
    expect(gripShare(small.mods, small.parts)).toBe(1);
  });

  it('keeps even a tuned Volvo with the big turbo a few m/s over the police car, which catches it in the bends', () => {
    const police = VEHICLE_SPECS.polis.max;
    expect(topSpeedOf(volvo({ turbo: 'big' }))).toBeLessThan(police * 1.2);
    expect(topSpeedOf(volvo({ turbo: 'big' }, true))).toBeLessThan(police * 1.4);
  });

  it('trades top speed for acceleration with the short gearbox', () => {
    const c = volvo({ gearbox: 'short' });
    expect(accelOf(c)).toBeCloseTo(VEHICLE_SPECS.volvo.acc * PERFORMANCE.SHORT_GEARBOX_ACC);
    expect(topSpeedOf(c)).toBeCloseTo(VEHICLE_SPECS.volvo.max * PERFORMANCE.SHORT_GEARBOX_TOP);
  });

  it('multiplies with the engine tune', () => {
    const both = volvo({ turbo: 'big' }, true);
    expect(topSpeedOf(both)).toBeCloseTo(VEHICLE_SPECS.volvo.max * 1.15 * PERFORMANCE.BIG_TURBO_TOP);
    expect(accelOf(both)).toBeCloseTo(VEHICLE_SPECS.volvo.acc * 1.3 * PERFORMANCE.BIG_TURBO_ACC);
    const three = volvo({ turbo: 'big', gearbox: 'short' }, true);
    expect(accelOf(three)).toBeCloseTo(accelOf(both) * PERFORMANCE.SHORT_GEARBOX_ACC);
  });

  it('brakes harder on sport and racing brakes', () => {
    expect(brakeShare({})).toBe(1);
    expect(brakeShare({ brakes: 'sport' })).toBe(PERFORMANCE.SPORT_BRAKES);
    expect(brakeShare({ brakes: 'racing' })).toBe(PERFORMANCE.RACING_BRAKES);
    expect(PERFORMANCE.RACING_BRAKES).toBeGreaterThan(PERFORMANCE.SPORT_BRAKES);
  });

  it('grips more on sport tyres, and keeps more on the dirt with studs', () => {
    const grip = (parts = {}) => gripShare(noMods(), parts);
    expect(grip({ tyres: 'sport' })).toBe(PERFORMANCE.SPORT_TYRES_GRIP);
    expect(grip({ tyres: 'sport' })).toBeGreaterThan(grip({ tyres: 'studded' }));
    expect(grip({ tyres: 'studded' })).toBeGreaterThan(1);
    expect(dirtGripShare({ tyres: 'studded' })).toBe(PERFORMANCE.STUDDED_DIRT_GRIP);
    expect(dirtGripShare({ tyres: 'sport' })).toBe(1);
    expect(gripShare({ ...noMods(), springs: true }, { tyres: 'sport' })).toBeCloseTo(
      UPGRADES.SPRINGS_GRIP * PERFORMANCE.SPORT_TYRES_GRIP,
    ); // stacks with the springs
  });

  it('holds an EPA-traktor to its limiter, whatever the parts, and lets them work with the limiter off', () => {
    const epa = (parts = {}, engine = false, limiterOff = false) => ({ ...carOf('epa', parts, engine), limiterOff });
    expect(topSpeedOf(epa({ turbo: 'big' }))).toBe(topSpeedOf(epa()));
    expect(accelOf(epa({ turbo: 'big' }))).toBeGreaterThan(accelOf(epa()));
    expect(topSpeedOf(epa({ gearbox: 'short' }))).toBeLessThan(topSpeedOf(epa()));
    expect(topSpeedOf(epa({ turbo: 'big' }, true))).toBe(UPGRADES.EPA_TOP_MS);
    expect(topSpeedOf(epa({ turbo: 'big', gearbox: 'short' }))).toBeLessThanOrEqual(topSpeedOf(epa()));
    expect(topSpeedOf(epa({ gearbox: 'short' }, true))).toBeLessThan(UPGRADES.EPA_TOP_MS);
    expect(topSpeedOf(epa({ turbo: 'big' }, true, true))).toBeGreaterThan(VEHICLE_SPECS.volvo.max);
    expect(accelOf(epa({ turbo: 'big' }, true, true))).toBeGreaterThan(VEHICLE_SPECS.volvo.acc);
  });

  it('changes with the tunable, not only at load', () => {
    const before = topSpeedOf(volvo({ turbo: 'small' }));
    PERFORMANCE.SMALL_TURBO_TOP = 1.2;
    expect(topSpeedOf(volvo({ turbo: 'small' }))).toBeGreaterThan(before);
    PERFORMANCE.SMALL_TURBO_TOP = 1.04;
  });

  it('leaves the cars tyres off the motocross, which has its own, and the lift offers it none of the cars upgrades', () => {
    expect(partsFor('crosser').map(s => s.slot)).not.toContain('tyres');
    expect(upgradesFor('crosser')).toEqual([]);
    expect(upgradesFor('volvo')).toEqual(['engine', 'springs', 'body']);
  });

  it('takes the sting out of a landing with long-travel suspension, so a landing that crashed holds', () => {
    expect(landingShare({})).toBe(1);
    const share = landingShare({ 'bike-suspension': 'long-travel' });
    expect(share).toBe(PERFORMANCE.LONG_TRAVEL_LANDING);
    const crash = AIRTIME.HARD_LAND_MS + 1;
    expect(landingKind(crash)).toBe(LandingKind.CRASH);
    expect(landingKind(crash * share)).toBe(LandingKind.JOLT);
    expect(landingKind((AIRTIME.HARD_LAND_MS / share) * 1.01)).toBe(LandingKind.CRASH); // still not a free pass
  });

  it('trades top speed for pull with the big sprocket, the reverse with the small one', () => {
    const bike = (parts = {}) => carOf('crosser', parts);
    const { max, acc } = VEHICLE_SPECS.crosser;
    expect(accelOf(bike({ sprocket: 'big' }))).toBeCloseTo(acc * PERFORMANCE.BIG_SPROCKET_ACC);
    expect(topSpeedOf(bike({ sprocket: 'big' }))).toBeLessThan(max);
    expect(accelOf(bike({ sprocket: 'small' }))).toBeLessThan(acc);
    expect(topSpeedOf(bike({ sprocket: 'small' }))).toBeCloseTo(max * PERFORMANCE.SMALL_SPROCKET_TOP);
  });

  it('gives the expansion chamber a bit more power', () => {
    const c = carOf('crosser', { pipe: 'expansion' });
    expect(accelOf(c)).toBeCloseTo(VEHICLE_SPECS.crosser.acc * PERFORMANCE.PIPE_ACC);
    expect(topSpeedOf(c)).toBeCloseTo(VEHICLE_SPECS.crosser.max * PERFORMANCE.PIPE_TOP);
  });

  it('grips off the road on knobbly tyres and on tarmac on supermoto ones', () => {
    const on = (tyres: string) => gripShare(noMods(), { 'bike-tyres': tyres });
    const off = (tyres: string) => on(tyres) * offroadGripShare({ 'bike-tyres': tyres });
    expect(on('knobbly')).toBeLessThan(1);
    expect(off('knobbly')).toBeGreaterThan(1);
    expect(on('supermoto')).toBeGreaterThan(1);
    expect(off('supermoto')).toBeLessThan(1);
    expect(off('knobbly')).toBeGreaterThan(off('supermoto'));
    expect(on('supermoto')).toBeGreaterThan(on('knobbly'));
  });

  it('keeps a fully upgraded motocross under the police car on the road, and quicker off the mark than stock', () => {
    const stock = carOf('crosser'),
      full = carOf('crosser', { sprocket: 'big', pipe: 'expansion' }),
      quick = carOf('crosser', { sprocket: 'small', pipe: 'expansion' });
    expect(accelOf(full)).toBeGreaterThan(accelOf(stock));
    expect(topSpeedOf(quick)).toBeGreaterThan(topSpeedOf(stock));
    expect(topSpeedOf(quick)).toBeLessThan(VEHICLE_SPECS.polis.max);
  });
});
