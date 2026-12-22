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

function setUp() {
  const scene = new THREE.Scene(),
    own = new THREE.Object3D();
  scene.add(own);
  return { scene, own, standIn: new StandIn({ scene, own, boxBodies: false }) };
}

describe('StandIn', () => {
  it('stands where you are at each draw, as Gripen! or a knock-out can move you while the builder is open', () => {
    const { scene, own, standIn } = setUp();
    standIn.show(Playable.CONNY, DEFAULT_APPEARANCE);
    own.position.set(40, 2, -15);
    own.rotation.y = 1.2;
    standIn.drawWithoutOwn(() => {});
    const body = scene.children.find(o => o !== own);
    expect(body?.position.toArray()).toEqual([40, 2, -15]);
    expect(body?.rotation.y).toBeCloseTo(1.2);
  });

  it('leaves your own body out of the draw while someone stands in, and only then', () => {
    const { own, standIn } = setUp();
    const seen: boolean[] = [];
    const draw = () => seen.push(own.visible);
    standIn.drawWithoutOwn(draw);
    standIn.show(Playable.CONNY, DEFAULT_APPEARANCE);
    standIn.drawWithoutOwn(draw);
    expect(own.visible).toBe(true); // outside the draw, your body is as whoever else set it
    standIn.show(null, DEFAULT_APPEARANCE);
    standIn.drawWithoutOwn(draw);
    expect(seen).toEqual([true, false, true]);
    expect(standIn.standingIn).toBeNull();
  });

  it('keeps a change to your visibility made while someone stands in', () => {
    const { own, standIn } = setUp();
    own.visible = false; // vanished (?lab=powers)
    standIn.show(Playable.KAPAREN, DEFAULT_APPEARANCE);
    own.visible = true; // the cloak runs out while the builder is open
    standIn.drawWithoutOwn(() => expect(own.visible).toBe(false));
    standIn.show(null, DEFAULT_APPEARANCE);
    expect(own.visible).toBe(true);
  });

  it('puts the one who stands in into the scene where you stand, and takes them out again', () => {
    const { scene, own, standIn } = setUp();
    own.position.set(3, 0, -4);
    standIn.show(Playable.CONNY, DEFAULT_APPEARANCE);
    expect(scene.children).toHaveLength(2);
    expect(scene.children[1].position.toArray()).toEqual([3, 0, -4]);
    standIn.show(null, DEFAULT_APPEARANCE);
    expect(scene.children).toEqual([own]);
  });
});
