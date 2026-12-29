import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { DEFAULT_APPEARANCE } from '#game/sim/appearance';
import { Playable } from '#game/sim/playable';

// the bodies are built with models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D context draws
// nothing, as models.test.ts does
let StandIn: typeof import('#game/render/stand-in').StandIn;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ StandIn } = await import('#game/render/stand-in'));
});

const SPOT = { x: 0, y: 0, z: 0, yaw: 0 };

function setUp() {
  const scene = new THREE.Scene(),
    own = new THREE.Object3D();
  scene.add(own);
  return { scene, own, standIn: new StandIn({ scene, own, boxBodies: false }) };
}

describe('StandIn', () => {
  it('stands where your feet are at each draw, as Gripen! or a knock-out can move you while the builder is open', () => {
    const { scene, own, standIn } = setUp();
    standIn.show(Playable.CONNY, DEFAULT_APPEARANCE);
    standIn.drawWithoutOwn(() => {}, { x: 40, y: 2, z: -15, yaw: 1.2 });
    const body = scene.children.find(o => o !== own);
    expect(body?.position.toArray()).toEqual([40, 2, -15]);
    expect(body?.rotation.y).toBeCloseTo(1.2);
  });

  it("takes neither the lift nor the lean nor the twist of an emote on your own body: a sit doesn't sink them", () => {
    const { scene, own, standIn } = setUp();
    own.position.set(40, 2 - 0.7, -15); // sitting
    own.rotation.set(0.3, 1.2 + 0.4, 0, 'YXZ'); // leaning and twisting in a dance
    standIn.show(Playable.CONNY, DEFAULT_APPEARANCE);
    standIn.drawWithoutOwn(() => {}, { x: 40, y: 2, z: -15, yaw: 1.2 });
    const body = scene.children.find(o => o !== own);
    expect(body?.position.toArray()).toEqual([40, 2, -15]);
    expect(body?.rotation.x).toBe(0);
    expect(body?.rotation.z).toBe(0);
    expect(body?.rotation.y).toBeCloseTo(1.2);
  });

  it('leaves your own body out of the draw while someone stands in, and only then', () => {
    const { own, standIn } = setUp();
    const seen: boolean[] = [];
    const draw = () => seen.push(own.visible);
    standIn.drawWithoutOwn(draw, SPOT);
    standIn.show(Playable.CONNY, DEFAULT_APPEARANCE);
    standIn.drawWithoutOwn(draw, SPOT);
    expect(own.visible).toBe(true); // outside the draw, your body is as whoever else set it
    standIn.show(null, DEFAULT_APPEARANCE);
    standIn.drawWithoutOwn(draw, SPOT);
    expect(seen).toEqual([true, false, true]);
    expect(standIn.standingIn).toBeNull();
  });

  it('keeps a change to your visibility made while someone stands in', () => {
    const { own, standIn } = setUp();
    own.visible = false; // vanished (the bracelet)
    standIn.show(Playable.KAPAREN, DEFAULT_APPEARANCE);
    own.visible = true; // the cloak runs out while the builder is open
    standIn.drawWithoutOwn(() => expect(own.visible).toBe(false), SPOT);
    standIn.show(null, DEFAULT_APPEARANCE);
    expect(own.visible).toBe(true);
  });

  it('puts the one who stands in into the scene where you stand, and takes them out again', () => {
    const { scene, own, standIn } = setUp();
    standIn.show(Playable.CONNY, DEFAULT_APPEARANCE);
    standIn.drawWithoutOwn(() => {}, { x: 3, y: 0, z: -4, yaw: 0 });
    expect(scene.children).toHaveLength(2);
    expect(scene.children[1].position.toArray()).toEqual([3, 0, -4]);
    standIn.show(null, DEFAULT_APPEARANCE);
    expect(scene.children).toEqual([own]);
  });
});
