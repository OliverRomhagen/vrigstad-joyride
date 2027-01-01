import { describe, expect, it } from 'vitest';
import { CIVILIAN_CAR_TYPES, GARAGE_VEHICLES, vehicleDefinition } from '#game/render/vehicle-registry';
import { NEON } from '#game/sim/parts/neon';
import { type CarType, canBeDriven, DRIVEN_TYPES, newCarPaints, specFor, VEHICLE_SPECS } from '#game/sim/vehicle-spec';

describe('newCarPaints', () => {
  it('is only the green for a tractor, whichever model it is, and all of the other types’ paints', () => {
    expect(newCarPaints(specFor('traktor', vehicleDefinition('jd6820')))).toEqual(['#367c2b']);
    for (const T of Object.values(VEHICLE_SPECS)) {
      if (T !== VEHICLE_SPECS.traktor) expect(newCarPaints(T)).toBe(T.cols);
      for (const paint of newCarPaints(T)) expect(T.cols).toContain(paint); // so the garage offers it back
    }
  });
});

describe('canBeDriven', () => {
  it('keeps what only stands in the village, the bus, out of every list of cars to drive or work on (#194)', () => {
    const standing = (Object.keys(VEHICLE_SPECS) as CarType[]).filter(type => !canBeDriven(VEHICLE_SPECS[type]));
    expect(standing).toEqual(['buss']);
    for (const type of standing) {
      expect(DRIVEN_TYPES).not.toContain(type);
      expect([...CIVILIAN_CAR_TYPES.values()]).not.toContain(type);
      expect(GARAGE_VEHICLES.map(v => v.archetype)).not.toContain(type);
      expect(NEON.fits(type)).toBe(false);
    }
  });
});

describe('specFor', () => {
  it('returns the type as it is when the model changes nothing', () => {
    expect(specFor('traktor')).toBe(VEHICLE_SPECS.traktor);
    expect(specFor('volvo', {})).toBe(VEHICLE_SPECS.volvo);
  });
  it('takes the model’s wheelbase and layers its ride on the type', () => {
    const impala = specFor('volvo', vehicleDefinition('impala1970'));
    expect(impala.handling).toEqual({ ...VEHICLE_SPECS.volvo.handling, wheelbaseM: 3.0226, rearAxleM: 1.2294 });
    expect(impala.suspension.freqHz).toBeLessThan(VEHICLE_SPECS.volvo.suspension.freqHz);
    expect(impala.suspension.maxPitchRad).toBe(VEHICLE_SPECS.volvo.suspension.maxPitchRad);
    expect(impala.max).toBe(VEHICLE_SPECS.volvo.max);
  });
  it('leaves the shared table alone', () => {
    specFor('saab', vehicleDefinition('micra-k11'));
    expect(VEHICLE_SPECS.saab.suspension.freqHz).toBe(1.6);
    expect(VEHICLE_SPECS.saab.handling.wheelbaseM).toBe(2.8);
  });
  it('lets the XC70 answer and ride heavier than the Saab it shares a type with', () => {
    const xc70 = specFor('saab', vehicleDefinition('xc70')),
      saab = specFor('saab', vehicleDefinition('saab900'));
    expect(xc70.handling.steerResponseS).toBeGreaterThan(saab.handling.steerResponseS);
    expect(xc70.handling.throttleResponseS).toBeGreaterThan(saab.handling.throttleResponseS);
    expect(xc70.suspension.maxRollRad).toBeGreaterThan(saab.suspension.maxRollRad);
    expect(xc70.max).toBe(saab.max);
  });
  it('takes the model’s size for its hitbox, so a Micra is shorter than an Impala (#201)', () => {
    const micra = specFor('saab', vehicleDefinition('micra-k11')),
      impala = specFor('volvo', vehicleDefinition('impala1970'));
    expect([micra.lengthM, micra.widthM]).toEqual([3.7, 1.59]);
    expect([impala.lengthM, impala.widthM]).toEqual([5.49, 2.03]);
    expect(VEHICLE_SPECS.saab.lengthM).toBe(4.6);
  });
  it('lets the John Deere look and collide as its model, but turn and stand you on its bonnet as measured (#662)', () => {
    const deere = specFor('traktor', vehicleDefinition('jd6820'));
    expect(deere.handling.wheelbaseM).toBe(VEHICLE_SPECS.traktor.handling.wheelbaseM); // turns as the tractor did
    expect(deere.handling.rearAxleM).toBe(1.3495); // about the rear wheels it draws, so they roll rather than slide
    expect([deere.lengthM, deere.widthM]).toEqual([4.75, 2.38]); // what you see is what you hit
    expect(deere.deckM).toBe(1.8);
    expect(deere.tyresM).toEqual({ aheadM: 2.778 - 1.3495, behindM: 1.3495, frontRadiusM: 0.6705, rearRadiusM: 0.868 }); // where a spike finds its tyres
    expect(deere.roofM).toBe(2.75);
  });
  it('keeps every rear axle between the wheels', () => {
    for (const { handling } of Object.values(VEHICLE_SPECS)) {
      expect(handling.rearAxleM).toBeGreaterThan(0);
      expect(handling.rearAxleM).toBeLessThan(handling.wheelbaseM);
    }
  });
  it('throws on an unknown type instead of quietly driving like a Volvo', () => {
    expect(() => specFor('ufo' as CarType)).toThrow('unknown car type: ufo');
  });
  it('makes the tractor slower to answer than the police car', () => {
    const { traktor, polis } = VEHICLE_SPECS;
    expect(traktor.handling.steerResponseS).toBeGreaterThan(polis.handling.steerResponseS);
    expect(traktor.handling.throttleResponseS).toBeGreaterThan(polis.handling.throttleResponseS);
  });
});
