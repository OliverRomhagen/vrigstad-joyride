import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { hasLamps } from '#game/car-lamps';
import { CIVILIAN_CAR_TYPES } from '#game/render/vehicle-registry';
import { GatewayId, JETSKI_MOORING, JETSKI_SHORE_M, vattenskoterSite } from '#game/sim/gateways';
import { engineSoundFor, SOUND } from '#game/sim/sounds/library';
import { isRidden, Locomotion, specFor } from '#game/sim/vehicle-spec';
import type { WorldData } from '#world/data';
import { Heightfield } from '#world/heightfield';
import { WaterBodies } from '#world/water-shapes';

test('the jetski floats, is ridden on its saddle, and has its own engine and no lamps (#2786)', () => {
  const spec = specFor('jetski');
  expect(spec.locomotion).toBe(Locomotion.WATER);
  expect(spec.max * 3.6).toBeCloseTo(72, 0);
  expect(isRidden(spec)).toBe(true);
  expect(hasLamps('jetski')).toBe(false);
  expect(engineSoundFor({ type: 'jetski', model: null })).toBe(SOUND.ENGINE_JETSKI);
  expect([...CIVILIAN_CAR_TYPES.values()]).not.toContain('jetski'); // the car command and Skroten never park one on land
});

test('the hire jetski lies out on Slättsjön, and its bank and gateway are dry, in reach of it', () => {
  // the real lake, as the mooring was measured on it: a change to the data or the shore that moves the waterline fails here
  const D = JSON.parse(readFileSync('data/vrigstad.json', 'utf8')) as WorldData,
    lakes = new WaterBodies(D, new Heightfield(D)),
    shoreM = (x: number, z: number) => lakes.lakeShoreDistance(x, z);
  expect(shoreM(JETSKI_MOORING.x, JETSKI_MOORING.z)).toBeGreaterThan(2.5); // a hull's 1.2 m shore margin and more
  expect(shoreM(JETSKI_MOORING.x, JETSKI_MOORING.z + JETSKI_SHORE_M)).toBeLessThan(-0.5);
  expect(JETSKI_SHORE_M).toBeLessThan(4.4); // REACH_M in player.ts: `enter` takes it from there
  const site = vattenskoterSite();
  expect(site.gateway.id).toBe(GatewayId.VATTENSKOTER);
  expect(shoreM(site.x, site.z)).toBeLessThan(-1);
});
