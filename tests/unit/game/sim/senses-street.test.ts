// The senses on a small real street (docs/plans/senses.md, PRs): the line of sight cast through a PhysicsWorld, and
// noises muffled by a BuildingIndex, both built from one hand-made village rather than stubs.
import RAPIER from '@dimforge/rapier3d-compat';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { PhysicsWorld, type PhysicsWorldOptions } from '#game/sim/physics-world';
import { physicsClearLine } from '#game/sim/police-sight';
import {
  fillEye,
  NOISE_RADIUS_M,
  NoiseKind,
  NoiseSource,
  Noises,
  newEye,
  newHeardNoise,
  newSightTarget,
  PLAINLY_SEEN_SHARE,
  SENSES,
  SenseKind,
  SightPose,
  visibleShare,
} from '#game/sim/senses';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind } from '#world/data';
import { makeWorld } from '../../world/fixture';

const walker = SENSES[SenseKind.PEDESTRIAN];
const DAY = 1;

// flat ground over a 200 m square, sampled every 5 m
const flat: PhysicsWorldOptions['heightfield'] = {
  nx: 41,
  nz: 41,
  sampleCoordX: i => -100 + i * 5,
  sampleCoordZ: j => -100 + j * 5,
  sampleHeight: () => 0,
  heightAt: () => 0,
};

// A street running east–west along z 0. South of it, a hedge 2 m high along z 10 from x −5 to 5, and a house from
// x 20 to 30 and z 2 to 6, its walls 5 m high.
const data = makeWorld({ b: [{ p: [20, 2, 30, 2, 30, 6, 20, 6], h: 5, k: BuildingKind.OTHER }] });
let world: PhysicsWorld;

beforeAll(async () => {
  await RAPIER.init();
  world = new PhysicsWorld(RAPIER, {
    data,
    heightfield: flat,
    props: [],
    sightWalls: [{ p: [-5, 10, 5, 10], heightM: 2 }],
  });
});
afterAll(() => world.dispose());

describe('the senses on a small street', () => {
  // a pedestrian on the street at the origin, looking south (+z)
  const eye = () => fillEye(newEye(), walker, 0, 0, Math.PI, 0);
  const standing = (x: number, z: number) => {
    const t = newSightTarget();
    t.x = x;
    t.z = z;
    t.pose = SightPose.STANDING;
    return t;
  };
  const clearLine = physicsClearLine(
    () => world,
    () => null,
  );

  it('sees nothing of someone behind the hedge', () => {
    expect(visibleShare(eye(), walker, standing(0, 20), DAY, clearLine)).toBe(0);
  });

  it('plainly sees someone as far away in the open, past the hedge', () => {
    expect(visibleShare(eye(), walker, standing(-15, 20), DAY, clearLine)).toBeGreaterThanOrEqual(PLAINLY_SEEN_SHARE);
  });

  it("doesn't hear a sprint behind a house that it hears as near in the open", () => {
    const buildings = new BuildingIndex(data);
    const noises = new Noises((ax, az, bx, bz, max) => buildings.crossings(ax, az, bx, bz, max));
    const heard = newHeardNoise();
    expect(buildings.crossings(25, 0, 25, 8, 2)).toBe(1);
    // a listener on the street north of the house, at x 25; a sprint 8 m off behind the house, then one 8 m along the
    // street
    noises.raise(25, 8, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER);
    expect(noises.clearestHeard(25, 0, walker.hearScale, NoiseSource.NONE, heard)).toBe(false);
    noises.clear();
    noises.raise(17, 0, NOISE_RADIUS_M[NoiseKind.SPRINT], NoiseKind.SPRINT, NoiseSource.PLAYER);
    expect(noises.clearestHeard(25, 0, walker.hearScale, NoiseSource.NONE, heard)).toBe(true);
    expect(heard.houses).toBe(0);
  });
});
