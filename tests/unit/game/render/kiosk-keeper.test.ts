import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { KioskKeeperId } from '#game/cast/kiosk-keeper';
import { KioskShutter } from '#game/kiosk-shutter';
import { KIOSK, kioskPoint } from '#game/places';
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
  return { scene, keeper: new render.KioskKeeperMeshes(scene, () => GROUND_M), roll: new KioskShutter() };
};
type Built = ReturnType<typeof build>;
// one fixed step: the shutter's rules at `hour`, then the drawing, with the back hatch `backOpenShare` up
const step = (b: Built, hour: number, dt: number, backOpenShare = 0) => {
  b.roll.update(hour, dt);
  b.keeper.update(b.roll, backOpenShare);
};
// everything at the kiosk is in one group, turned as the house is: out through the hatch is +z in it
const kiosk = (scene: THREE.Scene) => scene.children[0];
const named = (scene: THREE.Scene, id: string) => kiosk(scene).children.find(m => m.name === id) as THREE.Mesh;
const day = (scene: THREE.Scene) => named(scene, KioskKeeperId.DAY);
const night = (scene: THREE.Scene) => named(scene, KioskKeeperId.NIGHT);
// the shutter is the mesh in front of the kiosk, the back hatch's panel the one just inside its back wall
const shutter = (scene: THREE.Scene) => kiosk(scene).children.find(m => m.position.z > KIOSK.d / 2) as THREE.Mesh;
const backPanel = (scene: THREE.Scene) =>
  kiosk(scene).children.find(m => !m.name && m.position.z < -KIOSK.d / 2 + 0.1) as THREE.Mesh;
// runs the keeper `s` seconds of game time at `hour`, in the game's steps, with the back hatch `backOpenShare` up
const run = (b: Built, hour: number, s: number, backOpenShare = 0) => {
  for (let t = 0; t < s; t += STEP_S) step(b, hour, STEP_S, backOpenShare);
};

describe('the kiosk keeper at the kiosk', () => {
  it('opens on the kiosk as it is at the hour, not rolling', () => {
    const open = build();
    step(open, 12, 0);
    expect([open.roll.frontOpen, open.roll.downShare, day(open.scene).visible]).toEqual([true, 0, true]);
    const shut = build();
    step(shut, 20, 0);
    expect([shut.roll.frontOpen, shut.roll.downShare, day(shut.scene).visible]).toEqual([false, 1, false]);
  });

  it('rolls the shutter down quickly at closing, hides her before it reaches the counter, and keeps it down all night', () => {
    const b = build(),
      { scene, roll } = b;
    step(b, 12, 0);
    run(b, 17, 0.5);
    expect(roll.downShare).toBeGreaterThan(0);
    expect(roll.downShare).toBeLessThan(1);
    run(b, 17, 1);
    expect([roll.frontOpen, roll.downShare, day(scene).visible]).toEqual([false, 1, false]);
    run(b, 18.5, 3);
    expect(roll.downShare).toBe(1);
  });

  it('rolls it up slowly at dawn, its slats their own size, drawing only those still below the hatch top', () => {
    const b = build(),
      { scene } = b,
      s = shutter(scene),
      all = s.geometry.attributes.position.count;
    step(b, 20, 0);
    expect(s.geometry.drawRange.count).toBe(all);
    run(b, 5, 2.5);
    expect(b.roll.frontOpen).toBe(true);
    expect(s.geometry.drawRange.count).toBeGreaterThan(0);
    expect(s.geometry.drawRange.count).toBeLessThan(all);
    expect(s.scale.y).toBe(1);
    expect(s.position.y).toBeGreaterThan(hatch.topM);
    run(b, 5, 3);
    expect(s.visible).toBe(false);
    expect(day(scene).visible).toBe(true);
  });

  it("shows her night side round the back from the back hatch's first crack, and slides its panel up into the wall", () => {
    const b = build(),
      { scene } = b,
      panel = backPanel(scene);
    step(b, 20, 0);
    const shutY = panel.position.y;
    expect(night(scene).visible).toBe(false);
    step(b, 20, STEP_S, 0.05); // a crack: the gap opens from the sill, at her chest, so she is there already
    expect(night(scene).visible).toBe(true);
    step(b, 20, STEP_S, 1);
    expect(night(scene).visible).toBe(true);
    expect(panel.position.y - shutY).toBeCloseTo(backHatch.topM - backHatch.bottomM, 6);
  });

  it('turns her night side to face the back, inside the niche behind the hatch', () => {
    const { scene } = build(),
      n = night(scene);
    expect(n.rotation.y).toBeCloseTo(Math.PI, 6);
    const backWall = -KIOSK.d / 2;
    expect(n.position.z - 0.3).toBeGreaterThan(backWall); // her front, the coat's flap and what hangs in it, inside
    expect(n.position.z + 0.16).toBeLessThan(backWall + backHatch.depthM); // her back clear of the niche's
  });

  it("draws the WebGL 2 style's ink lines only for the slats it draws, not the ones up in the box", () => {
    const b = build(),
      { scene } = b,
      s = shutter(scene),
      lines = new THREE.LineSegments(inkEdges(s.geometry, creaseDeg)); // as toon-style.ts addInk builds them
    s.add(lines);
    step(b, 20, 0);
    run(b, 5, 2.5); // partway up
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
    for (const m of kiosk(scene).children as THREE.Mesh[])
      expect(m.geometry.hasAttribute(INK_EDGE_ATTRIBUTE)).toBe(true);
  });

  it('stands her day side in the booth, her forearms on the counter', () => {
    const d = day(build().scene);
    expect(d.position.y).toBeCloseTo(hatch.counterTopM - 1.05, 6);
    expect(d.position.z - 0.15).toBeGreaterThan(KIOSK.d / 2 - hatch.depthM);
  });

  it('stands in Torggrillen, facing the counter, and turns towards you as you pass it', () => {
    const { scene, keeper, roll } = build(),
      d = day(scene),
      faces = () => d.getWorldDirection(new THREE.Vector3()),
      out = kioskPoint(KIOSK.d / 2 + 5);
    expect(kiosk(scene).position).toMatchObject({ x: KIOSK.x, y: GROUND_M, z: KIOSK.z });
    roll.update(12, 0);
    keeper.update(roll, 0);
    for (const aside of [0, 3]) {
      const you = { x: out.x + aside * Math.cos(KIOSK.turnRad), z: out.z - aside * Math.sin(KIOSK.turnRad) };
      for (let t = 0; t < 5; t += STEP_S) keeper.watch(you, STEP_S);
      const at = d.getWorldPosition(new THREE.Vector3()),
        away = Math.hypot(you.x - at.x, you.z - at.z);
      expect(faces().x).toBeCloseTo((you.x - at.x) / away, 3);
      expect(faces().z).toBeCloseTo((you.z - at.z) / away, 3);
    }
  });
});
