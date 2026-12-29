import { expect, test } from 'vitest';
import { hasLamps } from '#game/car-lamps';
import { partsFor } from '#game/sim/car-parts';
import { takesDecal, takesPaint } from '#game/sim/paint-jobs';
import { engineSoundFor, SOUND } from '#game/sim/sounds/library';
import { upgradesFor } from '#game/sim/upgrades';
import { isRidden, specFor } from '#game/sim/vehicle-spec';

test('the cargo moped is a slow ridden vehicle that keeps its own paint and engine (30 km/h, two-stroke)', () => {
  const spec = specFor('flakmoped');
  expect(spec.max * 3.6).toBeCloseTo(30, 0);
  expect(isRidden(spec)).toBe(true);
  expect(spec.twoWheel).toBeUndefined(); // it stands on three wheels: no lean, hop or slide
  expect(hasLamps('flakmoped')).toBe(true);
  expect(takesPaint('flakmoped') || takesDecal('flakmoped')).toBe(false);
  expect(upgradesFor('flakmoped')).toEqual([]);
  expect(partsFor('flakmoped')).toEqual([]);
  expect(engineSoundFor({ type: 'flakmoped', model: 'mcb-1189' })).toBe(SOUND.ENGINE_FLAKMOPED);
});
