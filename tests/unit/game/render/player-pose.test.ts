import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Person } from '#game/render/models';
import { SHOVEL, SHOVEL_OFF_GRIP_M } from '#game/sim/shovel';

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

describe('carrying the shovel in both hands', () => {
  for (const [name, body] of [
    ['the box person', () => playerPerson()],
    ['Kaparen', () => kaparenParts(false)],
  ] as const)
    it(`puts the left hand on the shaft, within its reach, for ${name}`, () => {
      const m = body(),
        pose = new PlayerPose(m);
      expect(pose.carry(SHOVEL.id, 0, false)).not.toBeNull();
      const [left, right] = m.arms!;
      expect(left.scale.y).toBeGreaterThan(0.8); // not clamped at either end of its reach
      expect(left.scale.y).toBeLessThan(1.2);
      // the held shovel lies along its −z from the grip in the right hand: the left hand is at the grip point on it
      const held = right.children.find(c => c instanceof THREE.Mesh && c.visible)!; // the finger and the transmitter hide in carry
      held.updateMatrix();
      right.updateMatrix();
      const onShaft = new THREE.Vector3(0, 0, -SHOVEL_OFF_GRIP_M).applyMatrix4(held.matrix).applyMatrix4(right.matrix);
      expect(handOf(left).distanceTo(onShaft)).toBeLessThan(0.02);
    });

  it('shows nothing for an item with no model of its own', () => {
    expect(new PlayerPose(playerPerson()).carry('cat-treat', 0, false)).toBeNull();
  });
});
