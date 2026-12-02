import * as THREE from 'three';
import { expect, test } from 'vitest';
import { makeClock, type Sky, skyAt } from '#game/day-cycle';
import {
  GroundShadow,
  groundShadowCentre,
  groundShadowView,
  SHADOW_AHEAD_M,
  SHADOW_BOX_M,
  SHADOW_DEPTH_M,
  SHADOW_MAP_TEXELS,
  SHADOW_PLANE_BAND_M,
  shadowFocus,
  shadowPlaneHeight,
} from '#game/render/sun-shadow';

const TEXEL_M = SHADOW_BOX_M / SHADOW_MAP_TEXELS; // a texel of the game's shadow map (m)
const GAME_H_S = (12 * 60) / 14; // real seconds per game hour: dawn to dusk, 05:00 to 19:00, in 12 minutes (day-cycle.ts)

/** The game's sun at `hour`, as the day cycle aims it. */
function sunAt(hour: number) {
  const s: Sky = skyAt(makeClock(hour), { x: 0, y: 1, z: 0, sun: 1, warm: 0, light: 1 });
  return new THREE.Vector3(s.x, s.y, s.z);
}

/** The light and its shadow as the game makes them (render/stage.ts), driven by a GroundShadow. */
function gameSun() {
  const sun = new THREE.DirectionalLight();
  sun.shadow.mapSize.set(SHADOW_MAP_TEXELS, SHADOW_MAP_TEXELS);
  const half = SHADOW_BOX_M / 2;
  Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half });
  return { sun, shadow: new GroundShadow(sun) };
}

/** Where `p` falls in `sun`'s shadow map, in texels, and its depth (0 near the sun, 1 far), as three's shader looks it up. */
function lookUp(sun: THREE.DirectionalLight, p: THREE.Vector3) {
  sun.shadow.updateMatrices(sun);
  const q = p.clone().applyMatrix4(sun.shadow.matrix);
  return { u: q.x * SHADOW_MAP_TEXELS, v: q.y * SHADOW_MAP_TEXELS, depth: q.z };
}

/** Where `p` falls in a shadow image facing the sun, as three's own lookAt places it: the image the game used before. */
function inSunFacingImage(p: THREE.Vector3, centre: THREE.Vector3, sun: THREE.Vector3) {
  const cam = new THREE.OrthographicCamera();
  cam.position.copy(centre).addScaledVector(sun, 400);
  cam.lookAt(centre);
  cam.updateMatrixWorld();
  const local = p.clone().applyMatrix4(cam.matrixWorldInverse);
  return [local.x / TEXEL_M, local.y / TEXEL_M];
}

/** How far `v` is from a whole number. */
const offWhole = (v: number) => Math.abs(v - Math.round(v));

test('every point along a ray of sunlight falls on the same pixel, nearer the sun in depth', () => {
  const sun = sunAt(18),
    view = groundShadowView(new THREE.Matrix4(), { x: 12.3, y: 4, z: -7 }, sun),
    ground = new THREE.Vector3(30, 2, 40),
    a = ground.clone().applyMatrix4(view),
    b = ground.clone().addScaledVector(sun, 25).applyMatrix4(view);
  expect(b.x).toBeCloseTo(a.x, 9);
  expect(b.y).toBeCloseTo(a.y, 9);
  expect(b.z).toBeGreaterThan(a.z); // towards the camera, which looks down -z: what is higher along the ray hides what is lower
});

test('the ground keeps its place on the pixels as the sun turns from noon to dusk', () => {
  const centre = { x: 0, y: 0, z: 0 },
    noon = groundShadowView(new THREE.Matrix4(), centre, sunAt(13)),
    dusk = groundShadowView(new THREE.Matrix4(), centre, sunAt(18.9));
  for (const p of [new THREE.Vector3(100, 0, -60), new THREE.Vector3(-3, 0, 2)]) {
    const a = p.clone().applyMatrix4(noon),
      b = p.clone().applyMatrix4(dusk);
    expect(b.x).toBeCloseTo(a.x, 9);
    expect(b.y).toBeCloseTo(a.y, 9);
  }
});

test('a step of the old sun-facing image slid the ground 100 m away by most of a pixel at 13:00, the ground image none', () => {
  // the 0.03° the sun-facing image waited for before following the sun, about 0.11 s of the day at 13:00
  const before = sunAt(13),
    after = sunAt(13 + 0.11 / GAME_H_S),
    centre = new THREE.Vector3(),
    { sun, shadow } = gameSun();
  let worst = 0,
    worstGround = 0;
  for (let deg = 0; deg < 360; deg += 15) {
    const p = new THREE.Vector3(100 * Math.cos((deg * Math.PI) / 180), 0, 100 * Math.sin((deg * Math.PI) / 180)),
      [a0, b0] = inSunFacingImage(p, centre, before),
      [a1, b1] = inSunFacingImage(p, centre, after);
    worst = Math.max(worst, Math.abs(a1 - a0), Math.abs(b1 - b0));
    shadow.place({ x: 0, y: 0, z: 0 }, 0, before);
    const g0 = lookUp(sun, p);
    shadow.place({ x: 0, y: 0, z: 0 }, 0, after);
    const g1 = lookUp(sun, p);
    worstGround = Math.max(worstGround, Math.abs(g1.u - g0.u), Math.abs(g1.v - g0.v));
  }
  expect(worst).toBeGreaterThan(0.5); // every shadow edge out there redrawn at once: the jump players saw
  expect(worstGround).toBeLessThan(1e-6);
});

test('the box sits on whole texels of a grid fixed to the world, within half a texel of where the focus falls', () => {
  const sun = sunAt(16),
    focus = { x: 37.71, y: 6.4, z: -12.93 },
    c = groundShadowCentre({ x: 0, y: 0, z: 0 }, focus, 2, sun, TEXEL_M),
    drop = (focus.y - 2) / sun.y;
  expect(offWhole(c.x / TEXEL_M)).toBeLessThan(1e-6);
  expect(offWhole(c.z / TEXEL_M)).toBeLessThan(1e-6);
  expect(c.y).toBe(2);
  expect(Math.abs(c.x - (focus.x - sun.x * drop))).toBeLessThanOrEqual(TEXEL_M / 2 + 1e-9);
  expect(Math.abs(c.z - (focus.z - sun.z * drop))).toBeLessThanOrEqual(TEXEL_M / 2 + 1e-9);
});

test('walking moves the image in whole texels, so the world keeps its place on the pixels', () => {
  const { sun, shadow } = gameSun(),
    dir = sunAt(15),
    world = new THREE.Vector3(20, 0, 15);
  shadow.place({ x: 0, y: 0, z: 0 }, 0, dir);
  const start = lookUp(sun, world);
  for (let x = 0; x < 3; x += 0.037) {
    shadow.place({ x, y: 0, z: x / 2 }, 0, dir);
    const now = lookUp(sun, world);
    expect(offWhole(now.u - start.u)).toBeLessThan(1e-6);
    expect(offWhole(now.v - start.v)).toBeLessThan(1e-6);
  }
});

test('a point on the ground lands inside the map, at the depth of the ground plane', () => {
  const { sun, shadow } = gameSun();
  shadow.place({ x: 800, y: 30, z: -600 }, 30, sunAt(18));
  const { u, v, depth } = lookUp(sun, new THREE.Vector3(800, 30, -600));
  expect(u).toBeGreaterThan(SHADOW_MAP_TEXELS / 2 - 1);
  expect(u).toBeLessThan(SHADOW_MAP_TEXELS / 2 + 1);
  expect(v).toBeGreaterThan(SHADOW_MAP_TEXELS / 2 - 1);
  expect(v).toBeLessThan(SHADOW_MAP_TEXELS / 2 + 1);
  expect(depth).toBeCloseTo(0.5, 9); // SHADOW_DEPTH_M above and below
  expect(sun.shadow.camera.far).toBe(2 * SHADOW_DEPTH_M);
});

test('the view survives a renderer that updates the camera before drawing, as WebGPURenderer does for shadows', () => {
  const { sun, shadow } = gameSun();
  shadow.place({ x: 40, y: 3, z: -20 }, 3, sunAt(18));
  sun.shadow.updateMatrices(sun);
  const cam = sun.shadow.camera,
    view = cam.matrixWorldInverse.clone();
  // common/Renderer.js render(): updates a camera with no parent unless matrixWorldAutoUpdate is off
  if (cam.parent === null && cam.matrixWorldAutoUpdate) cam.updateMatrixWorld();
  expect(cam.matrixWorldInverse.equals(view)).toBe(true);
});

test('the light still shades from the sun', () => {
  const { sun, shadow } = gameSun(),
    dir = sunAt(17);
  shadow.place({ x: 5, y: 1, z: 9 }, 1, dir);
  const shading = sun.position.clone().sub(sun.target.position).normalize();
  expect(shading.distanceTo(dir)).toBeLessThan(1e-9);
});

test('the ground plane follows the player only once they leave its band', () => {
  expect(shadowPlaneHeight(Number.NaN, 31)).toBe(31); // the first frame
  expect(shadowPlaneHeight(31, 31 + SHADOW_PLANE_BAND_M * 0.9)).toBe(31); // a car's roof, a bump in the road
  expect(shadowPlaneHeight(31, 31 - SHADOW_PLANE_BAND_M * 1.1)).toBe(31 - SHADOW_PLANE_BAND_M * 1.1);
});

test('the focus is SHADOW_AHEAD_M ahead of the player, away from the camera, however close the camera is', () => {
  for (const [camX, camZ] of [
    [10, 20 + 6.2], // on foot, the camera 6.2 m back
    [10.3, 20.4], // the camera half a metre away
    [10 - 46, 20], // the intro, 46 m out
  ]) {
    const f = shadowFocus({ x: 0, y: 0, z: 0 }, 10, 20, 3, camX, camZ),
      away = Math.atan2(20 - camZ, 10 - camX);
    expect(Math.hypot(f.x - 10, f.z - 20)).toBeCloseTo(SHADOW_AHEAD_M, 9);
    expect(Math.atan2(f.z - 20, f.x - 10)).toBeCloseTo(away, 9);
    expect(f.y).toBe(3);
  }
});
