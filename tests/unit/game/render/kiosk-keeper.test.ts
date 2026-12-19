import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { KioskKeeperId } from '#game/cast/kiosk-keeper';
import { KIOSK } from '#game/places';
import { inkEdges } from '#game/render/ink-edges';
import { INK_EDGE_ATTRIBUTE } from '#game/render/ink-flag';
import '#world/three-legacy';

// models.ts draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing, as the look is checked in the game
let render: typeof import('#game/render/kiosk-keeper');
let hatch: typeof import('#game/render/places').KIOSK_HATCH;
let backHatch: typeof import('#game/render/places').KIOSK_BACK_HATCH;
let creaseDeg: number;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  render = await import('#game/render/kiosk-keeper');
  ({ KIOSK_HATCH: hatch, KIOSK_BACK_HATCH: backHatch } = await import('#game/render/places'));
  ({ INK_CREASE_DEG: creaseDeg } = await import('#game/render/toon-style'));
});

const GROUND_M = 3,
  STEP_S = 1 / 60;
const build = () => {
  const scene = new THREE.Scene();
  return { scene, keeper: new render.KioskKeeperMeshes(scene, () => GROUND_M) };
};
const named = (scene: THREE.Scene, id: string) => scene.children.find(m => m.name === id) as THREE.Mesh;
const day = (scene: THREE.Scene) => named(scene, KioskKeeperId.DAY);
const night = (scene: THREE.Scene) => named(scene, KioskKeeperId.NIGHT);
// the shutter is the mesh in front of the kiosk, the back hatch's panel the one just inside its back wall
const shutter = (scene: THREE.Scene) => scene.children.find(m => m.position.z > KIOSK.z + KIOSK.d / 2) as THREE.Mesh;
const backPanel = (scene: THREE.Scene) =>
  scene.children.find(m => !m.name && m.position.z < KIOSK.z - KIOSK.d / 2 + 0.1) as THREE.Mesh;
// runs the keeper `s` seconds of game time at `hour`, in the game's steps, with the back hatch `backOpenShare` up
const run = (k: InstanceType<typeof render.KioskKeeperMeshes>, hour: number, s: number, backOpenShare = 0) => {
  for (let t = 0; t < s; t += STEP_S) k.update(hour, STEP_S, backOpenShare);
};

describe('the kiosk keeper at the kiosk', () => {
  it('opens on the kiosk as it is at the hour, not rolling', () => {
    const open = build();
    open.keeper.update(12, 0, 0);
    expect([open.keeper.look, open.keeper.shutterDown, day(open.scene).visible]).toEqual([KioskKeeperId.DAY, 0, true]);
    const shut = build();
    shut.keeper.update(20, 0, 0);
    expect([shut.keeper.look, shut.keeper.shutterDown, day(shut.scene).visible]).toEqual([null, 1, false]);
  });

  it('rolls the shutter down quickly at closing, hides her before it reaches the counter, and keeps it down all night', () => {
    const { scene, keeper } = build();
    keeper.update(12, 0, 0);
    run(keeper, 17, 0.5);
    expect(keeper.shutterDown).toBeGreaterThan(0);
    expect(keeper.shutterDown).toBeLessThan(1);
    run(keeper, 17, 1);
    expect([keeper.look, keeper.shutterDown, day(scene).visible]).toEqual([null, 1, false]);
    run(keeper, 18.5, 3);
    expect(keeper.shutterDown).toBe(1);
  });

  it('rolls it up slowly at dawn, its slats their own size, drawing only those still below the hatch top', () => {
    const { scene, keeper } = build(),
      s = shutter(scene),
      all = s.geometry.attributes.position.count;
    keeper.update(20, 0, 0);
    expect(s.geometry.drawRange.count).toBe(all);
    run(keeper, 5, 2.5);
    expect(keeper.look).toBe(KioskKeeperId.DAY);
    expect(s.geometry.drawRange.count).toBeGreaterThan(0);
    expect(s.geometry.drawRange.count).toBeLessThan(all);
    expect(s.scale.y).toBe(1);
    expect(s.position.y).toBeGreaterThan(GROUND_M + hatch.topM);
    run(keeper, 5, 3);
    expect(s.visible).toBe(false);
    expect(day(scene).visible).toBe(true);
  });

  it('shows her night side round the back once the back hatch is partway up, and slides its panel up into the wall', () => {
    const { scene, keeper } = build(),
      panel = backPanel(scene);
    keeper.update(20, 0, 0);
    const shutY = panel.position.y;
    expect(night(scene).visible).toBe(false);
    keeper.update(20, STEP_S, 0.2);
    expect(night(scene).visible).toBe(false);
    keeper.update(20, STEP_S, 1);
    expect(night(scene).visible).toBe(true);
    expect(panel.position.y - shutY).toBeCloseTo(backHatch.topM - backHatch.bottomM, 6);
  });

  it('turns her night side to face the back, inside the niche behind the hatch', () => {
    const { scene } = build(),
      n = night(scene);
    expect(n.rotation.y).toBeCloseTo(Math.PI, 6);
    const backWall = KIOSK.z - KIOSK.d / 2;
    expect(n.position.z - 0.3).toBeGreaterThan(backWall); // her front, the coat's flap and what hangs in it, inside
    expect(n.position.z + 0.16).toBeLessThan(backWall + backHatch.depthM); // her back clear of the niche's
  });

  it("draws the WebGL 2 style's ink lines only for the slats it draws, not the ones up in the box", () => {
    const { scene, keeper } = build(),
      s = shutter(scene),
      lines = new THREE.LineSegments(inkEdges(s.geometry, creaseDeg)); // as toon-style.ts addInk builds them
    s.add(lines);
    keeper.update(20, 0, 0);
    run(keeper, 5, 2.5); // partway up
    // the renderer as the hook sees it: it reads none of its arguments, and Node has no WebGL to make a real one
    s.onBeforeRender(
      {} as THREE.WebGLRenderer,
      scene,
      new THREE.Camera(),
      s.geometry,
      s.material as THREE.Material,
      new THREE.Group(),
    );
    const shown = s.geometry.drawRange.count,
      drawn = lines.geometry.drawRange.count,
      meshY = s.geometry.attributes.position,
      lineY = lines.geometry.attributes.position;
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThan(lineY.count);
    let top = -Infinity;
    for (let i = 0; i < shown; i++) top = Math.max(top, meshY.getY(i));
    for (let i = 0; i < drawn; i++) expect(lineY.getY(i)).toBeLessThanOrEqual(top + 1e-6);
  });

  it('has her looks, the shutter and the back hatch inked before they show, so none bakes as it comes in', () => {
    const { scene } = build();
    for (const m of scene.children as THREE.Mesh[]) expect(m.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
  });

  it('stands her day side in the booth, her forearms on the counter', () => {
    const d = day(build().scene);
    expect(d.position.x).toBe(KIOSK.x);
    expect(d.position.y).toBeCloseTo(GROUND_M + hatch.counterTopM - 1.05, 6);
    expect(d.position.z - 0.15).toBeGreaterThan(KIOSK.z + KIOSK.d / 2 - hatch.depthM);
  });
});
