import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { Person } from '#game/render/models';
import { MeleeMove } from '#game/sim/melee';
import { SHOVEL, SHOVEL_HOLD_M, SHOVEL_LENGTH_M } from '#game/sim/shovel';

/** no reduced-motion preference: the pose moves in full */
const FULL_MOTION = { matches: false };

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as worn-items.test.ts does
let playerPerson: () => Person;
let kaparenParts: (castsShadow: boolean) => Person;
let PlayerPose: typeof import('#game/render/player-pose').PlayerPose;
let dressPerson: typeof import('#game/render/models').dressPerson;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ playerPerson, dressPerson } = await import('#game/render/models'));
  ({ kaparenParts } = await import('#game/render/kaparen-body'));
  ({ PlayerPose } = await import('#game/render/player-pose'));
});

// a point on `o`, in the body `p`'s frame, turned and stretched as the pose set its parts
function inBody(p: Person, o: THREE.Object3D, at: THREE.Vector3): THREE.Vector3 {
  p.updateMatrixWorld(true);
  return p.worldToLocal(o.localToWorld(at));
}

// where the right hand is: the bottom of the forearm's box
function handOf(p: Person): THREE.Vector3 {
  const forearm = p.forearms![1]!;
  forearm.geometry.computeBoundingBox();
  return inBody(p, forearm, new THREE.Vector3(0, forearm.geometry.boundingBox!.min.y, 0));
}

// a point `m` down the held shovel's shaft from its grip
function onShaft(p: Person, m: number): THREE.Vector3 {
  const held = p.hands![1]!.children.find(c => c instanceof THREE.Mesh && c.visible)!; // the finger and the transmitter hide in carry
  return inBody(p, held, new THREE.Vector3(0, 0, -m));
}

describe('carrying the shovel at your side', () => {
  for (const [name, body] of [
    ['the box person', () => playerPerson()],
    ['Kaparen', () => kaparenParts(false)],
  ] as const)
    it(`holds it in the right hand, the blade low in front and clear of the ground, for ${name}`, () => {
      const m = body(),
        pose = new PlayerPose(m, FULL_MOTION);
      for (const phase of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
        expect(pose.carry(SHOVEL.id, phase, false)).not.toBeNull();
        expect(handOf(m).distanceTo(onShaft(m, SHOVEL_HOLD_M))).toBeLessThan(0.01);
        const blade = onShaft(m, SHOVEL_LENGTH_M);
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
        pose = new PlayerPose(m, FULL_MOTION);
      for (let k = 0; k <= 1.0001; k += 0.05) {
        const at = pose.swing(MeleeMove.SHOVEL, k, SHOVEL.id),
          blade = onShaft(m, SHOVEL_LENGTH_M),
          // the loop leans the body about the feet (rotation x by at.lean): forward lowers what is in front
          y = blade.y * Math.cos(at.lean) - blade.z * Math.sin(at.lean);
        expect(y, `at ${k.toFixed(2)}`).toBeGreaterThan(0.02);
      }
      expect(pose.swing(MeleeMove.SHOVEL, 1, SHOVEL.id).twist).toBeCloseTo(0);
    });

  it('shows nothing for an item with no model of its own', () => {
    expect(new PlayerPose(playerPerson(), FULL_MOTION).carry('cat-treat', 0, false)).toBeNull();
  });
});

describe('the elbow', () => {
  for (const [name, body] of [
    ['the box person', () => playerPerson()],
    ['Kaparen', () => kaparenParts(false)],
  ] as const)
    it(`holds what is in the hand at the hand, straight or bent, and the poses straighten it, for ${name}`, () => {
      const m = body(),
        pose = new PlayerPose(m, FULL_MOTION),
        hand = m.hands![1]!,
        atHand = () => inBody(m, hand, new THREE.Vector3(0, handOfAt(m), 0));
      pose.walk(0, false);
      expect(atHand().distanceTo(handOf(m))).toBeLessThan(1e-6); // straight: the hand frame is the arm's own
      m.forearms![1]!.rotation.x = 1.2; // the forearm brought up and forward
      expect(atHand().distanceTo(handOf(m))).toBeLessThan(1e-6);
      expect(handOf(m).z).toBeLessThan(-0.1); // in front
      pose.walk(0, false);
      expect(m.forearms!.map(f => f.rotation.x)).toEqual([0, 0]);
    });
});

// how far down the hand frame the right hand is: the bottom of the forearm's box, measured from the shoulder
function handOfAt(p: Person) {
  const forearm = p.forearms![1]!;
  forearm.geometry.computeBoundingBox();
  return forearm.geometry.boundingBox!.min.y + forearm.position.y; // the hand frame is as far above the forearm as it hangs below the shoulder
}

describe('a dressed body', () => {
  it('swaps both halves of each arm, and keeps the hand where the forearm ends', async () => {
    const { DEFAULT_APPEARANCE } = await import('#game/sim/appearance'),
      m = playerPerson(),
      [upperBefore, forearmBefore] = [m.arms![0]!.geometry, m.forearms![0]!.geometry];
    dressPerson(m, { ...DEFAULT_APPEARANCE }, false);
    expect(m.arms![0]!.geometry).not.toBe(upperBefore);
    expect(m.forearms![0]!.geometry).not.toBe(forearmBefore);
    expect(m.forearms![1]!.geometry).toBe(m.forearms![0]!.geometry);
    new PlayerPose(m, FULL_MOTION).walk(0, false);
    expect(handOf(m).y).toBeCloseTo(m.arms![1]!.position.y - 0.6, 2); // the box person's 0.6 m arm, hanging
  });
});

describe('reaching for a point', () => {
  for (const [name, body] of [
    ['the box person', () => playerPerson()],
    ['Kaparen', () => kaparenParts(false)],
  ] as const)
    it(`puts the right hand on it with the elbow bent, and stops short of one out of reach, for ${name}`, () => {
      const m = body(),
        pose = new PlayerPose(m, FULL_MOTION),
        shoulder = m.arms![1]!.position;
      for (const at of [
        [0.3, 0.95, -0.3], // ahead and low, a cat's back
        [0.2, 1.3, -0.25], // close in front of the chest
        [0.5, 1.2, -0.2], // out to the side
      ] as const) {
        pose.walk(0, false);
        const target = new THREE.Vector3(...at);
        pose.reach(target, 1);
        expect(handOf(m).distanceTo(target), `at ${at}`).toBeLessThan(0.01);
        expect(m.arms![1]!.scale.y).toBe(1);
      }
      expect(m.forearms![1]!.rotation.x).toBeGreaterThan(0.5); // the close one: bent
      pose.walk(0, false);
      const far = new THREE.Vector3(shoulder.x, shoulder.y - 2, shoulder.z - 1);
      pose.reach(far, 1);
      expect(m.forearms![1]!.rotation.x).toBeCloseTo(0); // straight
      expect(handOf(m).distanceTo(far)).toBeGreaterThan(1); // not stretched to it
    });
});

describe('getting on the motocross mid-pet', () => {
  it('straightens the elbow and puts the treat away', async () => {
    const { newPetDrawn } = await import('#game/render/petting'),
      m = playerPerson(),
      pose = new PlayerPose(m, FULL_MOTION),
      d = newPetDrawn(),
      shown = () => m.hands![1]!.children.filter(c => c.visible).length;
    d.treat = true;
    pose.pet(d, 0);
    pose.reach(new THREE.Vector3(0.2, 1.3, -0.25), 1);
    expect(m.forearms![1]!.rotation.x).toBeGreaterThan(0.5);
    expect(shown()).toBe(1);
    pose.rest();
    expect(m.forearms![1]!.rotation.x).toBe(0);
    expect(shown()).toBe(0);
  });
});

describe('reaching while hugging', () => {
  it('keeps the right elbow at least as bent as the smaller of the hug and the reach, halfway between them', async () => {
    const { newPetDrawn } = await import('#game/render/petting'),
      target = new THREE.Vector3(0.2, 1.3, -0.25),
      bend = (w: number) => {
        const m = playerPerson(),
          pose = new PlayerPose(m, FULL_MOTION),
          d = newPetDrawn();
        d.cradle = 1; // a full hug bends the right elbow too: the blend must start from there, not from straight
        pose.pet(d, 0);
        pose.reach(target, w);
        return m.forearms![1]!.rotation.x;
      },
      hug = bend(0),
      reach = bend(1);
    expect(bend(0.5)).toBeGreaterThanOrEqual(Math.min(hug, reach) - 1e-6);
  });
});

describe('hugging your cat', () => {
  it('bends the left arm round the front of the chest, never through it', async () => {
    const { newPetDrawn } = await import('#game/render/petting'),
      m = playerPerson(),
      pose = new PlayerPose(m, FULL_MOTION),
      d = newPetDrawn();
    d.cradle = 1;
    pose.pet(d, 0);
    const arm = m.arms![0]!,
      forearm = m.forearms![0]!;
    forearm.geometry.computeBoundingBox();
    expect(forearm.rotation.x).toBeGreaterThan(0.3); // bent
    // the box person's body: 0.5 m wide, 0.28 m deep, from 0.805 m to 1.455 m up
    const inChest = (p: THREE.Vector3) => Math.abs(p.x) < 0.25 && Math.abs(p.z) < 0.14 && p.y > 0.805 && p.y < 1.455;
    for (let k = 0.1; k <= 1; k += 0.1) {
      const onUpper = inBody(m, arm, new THREE.Vector3(0, -forearm.position.y * -k, 0)),
        onForearm = inBody(m, forearm, new THREE.Vector3(0, forearm.geometry.boundingBox!.min.y * k, 0));
      expect(inChest(onUpper), `upper arm at ${k.toFixed(1)}`).toBe(false);
      expect(inChest(onForearm), `forearm at ${k.toFixed(1)}`).toBe(false);
    }
  });
});
