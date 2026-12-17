import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { KioskKeeperId } from '#game/cast/kiosk-keeper';
import { KIOSK } from '#game/places';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';
import '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as the look is checked in the game
let render: typeof import('#game/render/kiosk-keeper');
let hatch: typeof import('#game/render/places').KIOSK_HATCH;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  render = await import('#game/render/kiosk-keeper');
  ({ KIOSK_HATCH: hatch } = await import('#game/render/places'));
});

const GROUND_M = 3;
const build = () => {
  const scene = new THREE.Scene();
  return { scene, keeper: new render.KioskKeeperMeshes(scene, () => GROUND_M) };
};
const shown = (scene: THREE.Scene) => scene.children.filter(m => m.visible);

describe('the kiosk keeper at the kiosk', () => {
  it('shows nothing until the clock is read, then one look at a time', () => {
    const { scene, keeper } = build();
    expect(scene.children).toHaveLength(2);
    expect(shown(scene)).toHaveLength(0);
    expect(keeper.look).toBeNull();
    keeper.update(12);
    expect(keeper.look).toBe(KioskKeeperId.DAY);
    expect(shown(scene)).toHaveLength(1);
    keeper.update(20);
    expect(keeper.look).toBe(KioskKeeperId.NIGHT);
    expect(shown(scene)).toHaveLength(1);
  });

  it('has both looks inked before either shows, so dusk swaps one in without baking it then', () => {
    const { scene } = build();
    for (const m of scene.children as THREE.Mesh[]) expect(m.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
  });

  it('stands in the booth, her forearms on the counter', () => {
    const { scene } = build();
    for (const m of scene.children) {
      expect(m.position.x).toBe(KIOSK.x);
      expect(m.position.y).toBeCloseTo(GROUND_M + hatch.counterTopM - 1.05, 6);
      // her back (0.15 m behind her) inside the booth, behind the kiosk's front
      expect(m.position.z - 0.15).toBeGreaterThan(KIOSK.z + KIOSK.d / 2 - hatch.depthM);
      expect(m.position.z).toBeLessThan(KIOSK.z + KIOSK.d / 2);
    }
  });
});
