import { describe, expect, it } from 'vitest';
import { type CarParts, PART_EFFECTS, PART_SLOTS, PART_TABS, type PartSlot } from '#game/sim/car-part-types';
import { effectOf, hasSets, optionOf, partsFor, shelfFor, withSets } from '#game/sim/car-parts';
import { TUNE_PRESET } from '#game/sim/parts/tune-presets';
import { TUNING } from '#game/sim/parts/tuning';
import { accelOf, brakeShare, dirtGripShare, gripShare, noMods, steerResponseOf, topSpeedOf } from '#game/sim/upgrades';
import { specFor } from '#game/sim/vehicle-spec';

const { TUNE_SPRINGS, TUNE_GEARING, TUNE_BRAKES, TUNE_STEERING } = PART_SLOTS;
const BENCH: PartSlot[] = [TUNE_SPRINGS, TUNE_GEARING, TUNE_BRAKES, TUNE_STEERING];
const car = (parts: CarParts) => ({
  T: specFor('volvo'),
  type: 'volvo' as const,
  limiterOff: false,
  mods: noMods(),
  parts,
});
const near = (a: number, b: number) => expect(a).toBeCloseTo(b, 6);

describe('the tuning bench', () => {
  it('is five free steps a shelf with the stock in the middle, on its own tab', () => {
    for (const slot of BENCH) {
      const s = shelfFor(slot)!;
      expect(s.tab).toBe(PART_TABS.TUNING);
      expect(s.free).toBe(true);
      expect(s.options).toHaveLength(4);
      expect(s.stockAt).toBe(2);
      expect(s.options.every(o => o.kr === 0)).toBe(true);
    }
  });

  it('fits the civilian cars, not the police or the crosser', () => {
    for (const t of ['volvo', 'saab', 'epa', 'traktor'] as const)
      expect(partsFor(t).map(s => s.slot)).toEqual(expect.arrayContaining(BENCH));
    for (const t of ['polis', 'crosser'] as const)
      expect(partsFor(t).some(s => s.tab === PART_TABS.TUNING)).toBe(false);
  });

  it('keeps every step within 8 % of the stock', () => {
    for (const slot of BENCH)
      for (const o of shelfFor(slot)!.options)
        for (const v of Object.values(o.effects ?? {})) expect(Math.abs(v - 1)).toBeLessThanOrEqual(0.0801);
  });

  it('trades grip and steering in the springs', () => {
    const soft = car({ [TUNE_SPRINGS]: 'min' }),
      hard = car({ [TUNE_SPRINGS]: 'max' });
    near(gripShare(soft.mods, soft.parts), 1 + 2 * TUNING.SPRINGS_GRIP_STEP);
    near(gripShare(hard.mods, hard.parts), 1 - 2 * TUNING.SPRINGS_GRIP_STEP);
    expect(steerResponseOf(soft)).toBeGreaterThan(steerResponseOf(hard));
    expect(dirtGripShare(soft.parts)).toBeGreaterThan(dirtGripShare(hard.parts));
  });

  it('trades acceleration and top speed in the gearing', () => {
    const base = car({}),
      short = car({ [TUNE_GEARING]: 'min' }),
      long = car({ [TUNE_GEARING]: 'max' });
    near(accelOf(short) / accelOf(base), 1.08);
    near(topSpeedOf(short) / topSpeedOf(base), 0.92);
    near(accelOf(long) / accelOf(base), 0.92);
    near(topSpeedOf(long) / topSpeedOf(base), 1.08);
  });

  it('moves the brake balance between stopping and turning in', () => {
    const front = car({ [TUNE_BRAKES]: 'min' }),
      rear = car({ [TUNE_BRAKES]: 'max' });
    near(brakeShare(front.parts), 1.06);
    near(brakeShare(rear.parts), 0.94);
    expect(steerResponseOf(front)).toBeGreaterThan(steerResponseOf(rear));
  });

  it('speeds the steering up and slows it down', () => {
    const slow = car({ [TUNE_STEERING]: 'min' }),
      quick = car({ [TUNE_STEERING]: 'max' });
    near(steerResponseOf(slow) / steerResponseOf(car({})), 1.08);
    near(steerResponseOf(quick) / steerResponseOf(car({})), 0.92);
    near(effectOf({ [TUNE_STEERING]: 'more' }, PART_EFFECTS.STEER_RESPONSE), 0.96);
  });

  it('reads the tunables while you play', () => {
    const old = TUNING.STEERING_STEP;
    TUNING.STEERING_STEP = 0.01;
    near(effectOf({ [TUNE_STEERING]: 'max' }, PART_EFFECTS.STEER_RESPONSE), 0.98);
    TUNING.STEERING_STEP = old;
  });
});

describe('the tuning presets', () => {
  it('each set all four shelves to a step of its own', () => {
    expect(TUNE_PRESET.options).toHaveLength(5);
    for (const o of TUNE_PRESET.options) {
      expect(Object.keys(o.sets!).sort()).toEqual([...BENCH].sort());
      for (const slot of BENCH) {
        const id = o.sets![slot];
        expect(id === null || !!optionOf(shelfFor(slot)!, id!)).toBe(true);
      }
    }
    expect(TUNE_PRESET.options.map(o => o.name)).toEqual([
      'Landsväg',
      'Grusväg',
      'Vinterväg',
      'Polisjakt',
      'Raggarrunda',
    ]);
  });

  it('are applied over what the car wears, and recognised after', () => {
    for (const o of TUNE_PRESET.options) {
      const parts = withSets({ [TUNE_STEERING]: 'max', rims: 'gold' }, o.sets!);
      expect(hasSets(parts, o.sets!)).toBe(true);
      expect(parts.rims).toBe('gold');
    }
    const normal = withSets(
      { [TUNE_SPRINGS]: 'min', [TUNE_GEARING]: 'max', [TUNE_BRAKES]: 'min', [TUNE_STEERING]: 'max' },
      TUNE_PRESET.stockSets!,
    );
    expect(BENCH.some(s => s in normal)).toBe(false);
  });
});
