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

const GROUND_M = 3,
  STEP_S = 1 / 60;
const build = () => {
  const scene = new THREE.Scene();
  return { scene, keeper: new render.KioskKeeperMeshes(scene, () => GROUND_M) };
};
// her two looks are named for them; the shutter and its box are the others
const LOOKS: string[] = Object.values(KioskKeeperId);
const her = (scene: THREE.Scene) => scene.children.filter(m => LOOKS.includes(m.name));
const shown = (scene: THREE.Scene) => her(scene).filter(m => m.visible);
// runs the keeper `s` seconds of game time at `hour`, in the game's steps
const run = (keeper: InstanceType<typeof render.KioskKeeperMeshes>, hour: number, s: number) => {
  for (let t = 0; t < s; t += STEP_S) keeper.update(hour, STEP_S);
};

describe('the kiosk keeper at the kiosk', () => {
  it('opens on the kiosk as it is at the hour, not rolling', () => {
    const day = build();
    day.keeper.update(12, 0);
    expect([day.keeper.look, day.keeper.shutterDown]).toEqual([KioskKeeperId.DAY, 0]);
    expect(shown(day.scene)).toHaveLength(1);
    const shut = build();
    shut.keeper.update(17.5, 0);
    expect([shut.keeper.look, shut.keeper.shutterDown]).toEqual([null, 1]);
    expect(shown(shut.scene)).toHaveLength(0);
  });

  it('rolls the shutter down quickly at closing, and hides her before it reaches the counter', () => {
    const { scene, keeper } = build();
    keeper.update(12, 0);
    run(keeper, 17, 0.5);
    expect(keeper.shutterDown).toBeGreaterThan(0);
    expect(keeper.shutterDown).toBeLessThan(1);
    run(keeper, 17, 1);
    expect([keeper.look, keeper.shutterDown]).toEqual([null, 1]);
    expect(shown(scene)).toHaveLength(0);
  });

  it('rolls it up slowly on her night side, and shows her once it is past her shoulders', () => {
    const { scene, keeper } = build();
    keeper.update(17.5, 0);
    run(keeper, 18, 1);
    expect(keeper.look).toBe(KioskKeeperId.NIGHT);
    expect(keeper.shutterDown).toBeGreaterThan(0.5); // slower up than down
    expect(shown(scene)).toHaveLength(0);
    run(keeper, 18, 5);
    expect(keeper.shutterDown).toBe(0);
    expect(shown(scene).map(m => m.visible)).toEqual([true]);
  });

  it('shuts before she changes at dawn, and opens again on her day side', () => {
    const { keeper } = build();
    keeper.update(20, 0);
    run(keeper, 5, 0.6);
    expect(keeper.look).toBe(KioskKeeperId.NIGHT); // still her, the shutter coming down
    run(keeper, 5, 7);
    expect([keeper.look, keeper.shutterDown]).toEqual([KioskKeeperId.DAY, 0]);
  });

  it('rolls the shutter into its box with its slats their own size, drawing only those still below the hatch top', () => {
    const { scene, keeper } = build(),
      shutter = scene.children.find(m => !LOOKS.includes(m.name) && m.position.z > KIOSK.z) as THREE.Mesh,
      all = shutter.geometry.attributes.position.count;
    keeper.update(17.5, 0);
    expect(shutter.geometry.drawRange.count).toBe(all);
    expect(shutter.position.y).toBeCloseTo(GROUND_M + hatch.topM, 6);
    run(keeper, 18, 2.5); // halfway up
    const halfway = shutter.geometry.drawRange.count;
    expect(halfway).toBeGreaterThan(0);
    expect(halfway).toBeLessThan(all);
    expect(shutter.scale.y).toBe(1);
    expect(shutter.position.y).toBeGreaterThan(GROUND_M + hatch.topM);
    run(keeper, 18, 3);
    expect(shutter.visible).toBe(false);
  });

  it('has her looks and the shutter inked before they show, so none bakes as it comes in', () => {
    const { scene } = build();
    for (const m of scene.children as THREE.Mesh[]) expect(m.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
  });

  it('stands her in the booth, her forearms on the counter', () => {
    const { scene } = build();
    const looks = her(scene);
    expect(looks).toHaveLength(2);
    for (const m of looks) {
      expect(m.position.x).toBe(KIOSK.x);
      expect(m.position.y).toBeCloseTo(GROUND_M + hatch.counterTopM - 1.05, 6);
      // her back (0.15 m behind her) inside the booth, behind the kiosk's front
      expect(m.position.z - 0.15).toBeGreaterThan(KIOSK.z + KIOSK.d / 2 - hatch.depthM);
    }
  });
});
