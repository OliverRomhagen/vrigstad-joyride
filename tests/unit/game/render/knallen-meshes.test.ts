import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { KnallenCastId } from '#game/cast/knallen';
import { CAMP, type Draugr, DraugrState, KnallenActivity, makeRoundPose } from '#game/knallen-round';
import { KnallenMeshes } from '#game/render/knallen-meshes';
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
});

describe('the knallen meshes', () => {
  it('shows Dragen by day and Draugr by night, never both, and Knallen’s lantern lit only at night', () => {
    const scene = new THREE.Scene(),
      pose = makeRoundPose(),
      d = draugr(DraugrState.AWAY),
      meshes = new KnallenMeshes({ scene, doc: document, groundAt: () => GROUND_M, pose, draugr: d }),
      mesh = (id: KnallenCastId) => scene.getObjectByName(id) as THREE.Mesh;
    pose.x = 10;
    pose.z = 20;
    pose.activity = KnallenActivity.STOP;
    meshes.remember();
    meshes.draw(1);
    expect(mesh(KnallenCastId.KNALLEN).position.toArray()).toEqual([10, GROUND_M, 20]);
    expect(mesh(KnallenCastId.DRAGEN).visible).toBe(true);
    expect(mesh(KnallenCastId.DRAUGR).visible).toBe(false);
    const pool = scene.getObjectByName('knallen-lantern-pool') as THREE.Mesh,
      lantern = mesh(KnallenCastId.KNALLEN).children[0];
    // drawn on the first frame only, by day, so its shaders are made at load; hidden by day after that
    expect([pool.visible, lantern.visible]).toEqual([true, true]);
    meshes.draw(1);
    expect([pool.visible, lantern.visible]).toEqual([false, false]);
    pose.night = true;
    d.state = DraugrState.WANDER;
    meshes.remember();
    meshes.draw(1);
    expect(mesh(KnallenCastId.DRAGEN).visible).toBe(false);
    expect(mesh(KnallenCastId.DRAUGR).visible).toBe(true);
    expect(mesh(KnallenCastId.DRAUGR).position.x).toBeCloseTo(CAMP.x + 30);
    // the lantern in his hand, and its light on the ground round the camp
    expect([pool.visible, lantern.visible]).toEqual([true, true]);
    expect(pool.position.toArray()).toEqual([CAMP.x, GROUND_M, CAMP.z]);
  });
});
