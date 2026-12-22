import { expect, test } from 'vitest';
import { kitOf, VEHICLES } from '#game/render/vehicle-registry';
import { DECK_SEAT_Z, EXHAUST_SEAT_Y, measureModel } from '../../../tools/vehicle-kit';

const TOLERANCE_M = 0.02;
const WITH_KIT = VEHICLES.filter(v => kitOf(v));

test('the bolt-on models are the civilian cars with a boot or a roof, and no tractor, bike or police car', () => {
  expect(WITH_KIT.map(v => v.id)).toEqual(['volvo240', 'saab900', 'xc70', 'impala1970', 'micra-k11', 'duett-epa']);
});

test.each(WITH_KIT)('$id: its kit anchors are where the model is (#456)', async spec => {
  const kit = kitOf(spec)!;
  // at the report's own seat, so the registry and the list `pnpm run vehicles:kit` prints from can't drift apart
  const measured = await measureModel(spec.url, DECK_SEAT_Z[spec.id]!, kit.exhaust.y);
  for (const group of ['roof', 'deck'] as const)
    for (const [key, value] of Object.entries(kit[group]))
      expect(Math.abs(value - (measured[group] as Record<string, number>)[key]!), `${group}.${key}`).toBeLessThan(
        key === 'pitchRad' ? 0.05 : TOLERANCE_M,
      );
  for (const [key, value] of Object.entries(kit.exhaust))
    expect(Math.abs(value - (measured.exhaust as Record<string, number>)[key]!), `exhaust.${key}`).toBeLessThan(
      TOLERANCE_M,
    );
  expect(EXHAUST_SEAT_Y[spec.id]).toBe(kit.exhaust.y);
  // sane for a car: the roof above the deck, ahead of it, and inside the car
  expect(kit.roof.y).toBeGreaterThan(kit.deck.y - 0.05);
  expect(kit.roof.zFront).toBeLessThan(kit.roof.zBack);
  expect(kit.roof.halfWidth).toBeLessThan(spec.width / 2);
  expect(kit.deck.halfWidth).toBeLessThanOrEqual(spec.width / 2 + 0.01);
  expect(Math.abs(kit.roof.y - ('height' in spec ? spec.height : 0))).toBeLessThan(0.3); // the registry's height is the spec sheet's
});
