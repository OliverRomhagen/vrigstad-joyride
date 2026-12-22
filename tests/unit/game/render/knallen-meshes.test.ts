import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { KnallenCastId } from '#game/cast/knallen';
import { CAMP, type Draugr, DraugrState, KnallenActivity, makeRoundPose } from '#game/knallen-round';
import { KnallenMeshes, KnallenPropName } from '#game/render/knallen-meshes';
import '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, stubbed before the imports
vi.hoisted(() => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
});

const GROUND_M = 2;
const draugr = (state: Draugr['state']): Draugr => ({
  x: CAMP.x + 30,
  z: CAMP.z,
  h: 0,
  state,
  t: 0,
  speed: 0,
  walked: 0,
  goal: { x: 0, z: 0 },
  stuckS: 0,
  creeping: false,
  creepS: 0,
  stareS: 0,
  side: 1,
  wind: 1,
  fleeH: 0,
});

describe('the knallen meshes', () => {
  it('shows Dragen by day and Draugr by night, never both; sat at the camp, and its fire and lantern lit only at night', () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      d = draugr(DraugrState.AWAY),
      meshes = new KnallenMeshes({ scene, doc: document, groundAt: () => GROUND_M, pose, draugr: d, now: () => 0 }),
      shown = (name: string) => (scene.getObjectByName(name) as THREE.Object3D).visible,
      lit = () => [KnallenPropName.LANTERN_POOL, KnallenPropName.FIRE].map(shown);
    pose.x = 10;
    pose.z = 20;
    pose.activity = KnallenActivity.STOP;
    meshes.remember();
    meshes.draw(1);
    // the first frame shows everything, by day too, so its shaders are made at load and not as a hitch at dusk
    expect(
      [
        KnallenCastId.KNALLEN,
        KnallenCastId.DRAGEN,
        KnallenCastId.DRAUGR,
        KnallenPropName.KNALLEN_SAT,
        KnallenPropName.DRAGEN_SAT,
      ].map(shown),
    ).toEqual([true, true, true, true, true]);
    expect(lit()).toEqual([true, true]);
    meshes.draw(1);
    // at a stop by day: the two standing, nobody sat, nothing lit
    expect((scene.getObjectByName(KnallenCastId.KNALLEN) as THREE.Mesh).position.toArray()).toEqual([10, GROUND_M, 20]);
    expect(
      [
        KnallenCastId.KNALLEN,
        KnallenCastId.DRAGEN,
        KnallenCastId.DRAUGR,
        KnallenPropName.KNALLEN_SAT,
        KnallenPropName.DRAGEN_SAT,
      ].map(shown),
    ).toEqual([true, true, false, false, false]);
    expect(lit()).toEqual([false, false]);
    // the morning at the camp: both sat
    pose.activity = KnallenActivity.CAMP;
    meshes.draw(1);
    expect(
      [KnallenCastId.KNALLEN, KnallenCastId.DRAGEN, KnallenPropName.KNALLEN_SAT, KnallenPropName.DRAGEN_SAT].map(shown),
    ).toEqual([false, false, true, true]);
    // the night: Knallen sat alone by the fire with the lantern lit, Dragen's block empty, Draugr out
    pose.night = true;
    d.state = DraugrState.WANDER;
    meshes.remember();
    meshes.draw(1);
    expect(
      [KnallenCastId.DRAGEN, KnallenPropName.KNALLEN_SAT, KnallenPropName.DRAGEN_SAT, KnallenCastId.DRAUGR].map(shown),
    ).toEqual([false, true, false, true]);
    expect((scene.getObjectByName(KnallenCastId.DRAUGR) as THREE.Mesh).position.x).toBeCloseTo(CAMP.x + 30);
    expect(lit()).toEqual([true, true]);
    expect((scene.getObjectByName(KnallenPropName.LANTERN_POOL) as THREE.Mesh).position.toArray()).toEqual([
      CAMP.x,
      GROUND_M,
      CAMP.z,
    ]);
  });

  it('leans Draugr in by the game time drawn, the same at any frame rate', () => {
    const leanAfter = (frames: number) => {
      const scene = new THREE.Scene(),
        d = draugr(DraugrState.SKULK),
        clock = { s: 0 },
        meshes = new KnallenMeshes({
          scene,
          doc: document,
          groundAt: () => GROUND_M,
          pose: makeRoundPose(),
          draugr: d,
          now: () => clock.s,
        });
      meshes.remember();
      meshes.draw(1); // the first frame moves nothing
      d.speed = 1; // creeping: he leans forward, from his frozen lean
      for (let i = 1; i <= frames; i++) {
        clock.s = (0.1 * i) / frames;
        meshes.draw(1);
      }
      return (scene.getObjectByName(KnallenCastId.DRAUGR) as THREE.Mesh).rotation.x;
    };
    const at30 = leanAfter(3),
      at144 = leanAfter(14);
    expect(at144).toBeCloseTo(at30, 6);
    expect(at30).toBeGreaterThan(0.1); // and he has moved most of the way in a tenth of a second
  });

  // the legs, by the order castWalker adds them to the root: the body, then the right leg and the left
  const legsOf = (scene: THREE.Scene, id: string) => {
    const [, right, left] = (scene.getObjectByName(id) as THREE.Object3D).children;
    return [right.rotation.x, left.rotation.x];
  };

  it('swings Knallen’s and Dragen’s legs as they walk, feet on the ground, and eases them to standing at a stop', () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose,
        draugr: draugr(DraugrState.AWAY),
        now: () => clock.s,
      }),
      y = () => (scene.getObjectByName(KnallenCastId.KNALLEN) as THREE.Object3D).position.y,
      KNALLEN_HIP_M = 0.72;
    meshes.remember();
    meshes.draw(1);
    pose.activity = KnallenActivity.WALK;
    pose.x += 0.35; // half a step: one leg forward, the other back, as far as they go
    pose.dragen.x += 0.35;
    meshes.draw(1);
    for (const id of [KnallenCastId.KNALLEN, KnallenCastId.DRAGEN]) {
      const [right, left] = legsOf(scene, id);
      expect(right).toBeCloseTo(0.35);
      expect(left).toBeCloseTo(-0.35);
    }
    // legs apart reach less far down: lowered by as much, so his feet stay on the ground
    expect(y()).toBeCloseTo(GROUND_M - KNALLEN_HIP_M * (1 - Math.cos(0.35)));
    pose.x += 1.05; // two steps on: legs passing, at his full height
    meshes.draw(1);
    expect(legsOf(scene, KnallenCastId.KNALLEN)[0]).toBeCloseTo(0);
    expect(y()).toBeCloseTo(GROUND_M);
    pose.x += 0.35; // legs apart again as they arrive, then the walk ends: no snap, eased to standing
    meshes.draw(1);
    pose.activity = KnallenActivity.STOP;
    clock.s = 1 / 60;
    meshes.draw(1);
    expect(legsOf(scene, KnallenCastId.KNALLEN)[0]).toBeGreaterThan(0.2);
    clock.s = 1;
    meshes.draw(1);
    expect(Math.abs(legsOf(scene, KnallenCastId.KNALLEN)[0])).toBeLessThan(0.001);
    expect(y()).toBeCloseTo(GROUND_M);
  });

  it('steps Dragen however he moves: still while he waits to fall in, stepping as he comes round to Knallen’s side', () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose,
        draugr: draugr(DraugrState.AWAY),
        now: () => 0,
      });
    meshes.remember();
    meshes.draw(1);
    pose.activity = KnallenActivity.WALK;
    pose.x += 0.35;
    meshes.draw(1);
    expect(legsOf(scene, KnallenCastId.KNALLEN)[0]).toBeCloseTo(0.35);
    expect(legsOf(scene, KnallenCastId.DRAGEN)[0]).toBe(0);
    pose.dragen.z += 0.35; // round to his side, before he walks on along the way
    meshes.draw(1);
    expect(legsOf(scene, KnallenCastId.DRAGEN)[0]).toBeCloseTo(0.35);
  });

  it('takes no steps for a jump, as when the clock is set or sped up, and eases the legs towards standing', () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose,
        draugr: draugr(DraugrState.AWAY),
        now: () => clock.s,
      });
    meshes.remember();
    meshes.draw(1);
    pose.activity = KnallenActivity.WALK;
    pose.x += 50;
    meshes.draw(1);
    expect(legsOf(scene, KnallenCastId.KNALLEN)[0]).toBe(0);
    pose.x += 0.35; // a step, legs apart, then sped up: 4 m a frame
    meshes.draw(1);
    for (let i = 1; i <= 60; i++) {
      clock.s = i / 60;
      pose.x += 4;
      meshes.draw(1);
    }
    expect(Math.abs(legsOf(scene, KnallenCastId.KNALLEN)[0])).toBeLessThan(0.001);
  });

  it('swings Draugr’s legs while he creeps, and settles them still when he freezes', () => {
    const scene = new THREE.Scene(),
      d = draugr(DraugrState.SKULK),
      clock = { s: 0 },
      meshes = new KnallenMeshes({
        scene,
        doc: document,
        groundAt: () => GROUND_M,
        pose: makeRoundPose(),
        draugr: d,
        now: () => clock.s,
      });
    meshes.remember();
    meshes.draw(1);
    d.speed = 0.5;
    d.walked = 0.225; // half a creeping step: legs as far apart as they go
    for (let i = 1; i <= 30; i++) {
      clock.s = i / 60;
      meshes.draw(1);
    }
    const [right, left] = legsOf(scene, KnallenCastId.DRAUGR);
    expect(right).toBeGreaterThan(0.2);
    expect(left).toBeCloseTo(-right);
    d.speed = 0; // he freezes
    for (let i = 31; i <= 90; i++) {
      clock.s = i / 60;
      meshes.draw(1);
    }
    expect(Math.abs(legsOf(scene, KnallenCastId.DRAUGR)[0])).toBeLessThan(0.001);
  });
});
