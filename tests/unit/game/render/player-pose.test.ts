import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Person } from '#game/render/models';
import { MeleeMove } from '#game/sim/melee';
import { SHOVEL, SHOVEL_HOLD_M, SHOVEL_LENGTH_M } from '#game/sim/shovel';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as worn-items.test.ts does
let playerPerson: () => Person;
let kaparenParts: (castsShadow: boolean) => Person;
let PlayerPose: typeof import('#game/render/player-pose').PlayerPose;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ playerPerson } = await import('#game/render/models'));
  ({ kaparenParts } = await import('#game/render/kaparen-body'));
  ({ PlayerPose } = await import('#game/render/player-pose'));
});

// where an arm's hand is, in the body's frame: the bottom of its box, turned and stretched as the pose set it
function handOf(arm: THREE.Mesh): THREE.Vector3 {
  arm.geometry.computeBoundingBox();
  arm.updateMatrix();
  return new THREE.Vector3(0, arm.geometry.boundingBox!.min.y, 0).applyMatrix4(arm.matrix);
}

// a point `m` down the held shovel's shaft from its grip, in the body's frame
function onShaft(right: THREE.Object3D, m: number): THREE.Vector3 {
  const held = right.children.find(c => c instanceof THREE.Mesh && c.visible)!; // the finger and the transmitter hide in carry
  held.updateMatrix();
  right.updateMatrix();
  return new THREE.Vector3(0, 0, -m).applyMatrix4(held.matrix).applyMatrix4(right.matrix);
}

describe('carrying the shovel at your side', () => {
  for (const [name, body] of [
    ['the box person', () => playerPerson()],
    ['Kaparen', () => kaparenParts(false)],
  ] as const)
    it(`holds it in the right hand, the blade low in front and clear of the ground, for ${name}`, () => {
      const m = body(),
        pose = new PlayerPose(m);
      for (const phase of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
        expect(pose.carry(SHOVEL.id, phase, false)).not.toBeNull();
        const right = m.arms![1];
        expect(handOf(right).distanceTo(onShaft(right, SHOVEL_HOLD_M))).toBeLessThan(0.01);
        const blade = onShaft(right, SHOVEL_LENGTH_M);
        expect(blade.y).toBeGreaterThan(0.02); // feet at y 0
        expect(blade.z).toBeLessThan(0); // in front
      }
    });

  for (const [name, body] of [
    ['the box person', () => playerPerson()],
    ['Kaparen', () => kaparenParts(false)],
  ] as const)
    it(`swinging it keeps the blade above the ground all the way through, and ends facing ahead, for ${name}`, () => {
      const m = body(),
        pose = new PlayerPose(m);
      for (let k = 0; k <= 1.0001; k += 0.05) {
        const at = pose.swing(MeleeMove.SHOVEL, k, SHOVEL.id),
          blade = onShaft(m.arms![1], SHOVEL_LENGTH_M),
          // the loop leans the body about the feet (rotation x by at.lean): forward lowers what is in front
          y = blade.y * Math.cos(at.lean) - blade.z * Math.sin(at.lean);
        expect(y, `at ${k.toFixed(2)}`).toBeGreaterThan(0.02);
      }
      expect(pose.swing(MeleeMove.SHOVEL, 1, SHOVEL.id).twist).toBeCloseTo(0);
    });

  it('shows nothing for an item with no model of its own', () => {
    expect(new PlayerPose(playerPerson()).carry('cat-treat', 0, false)).toBeNull();
  });
});
