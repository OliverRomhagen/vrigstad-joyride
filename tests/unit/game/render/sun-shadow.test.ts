import * as THREE from 'three';
import { expect, test } from 'vitest';
import {
  placeShadowBox,
  SHADOW_AHEAD_M,
  SHADOW_BOX_M,
  SHADOW_MAP_TEXELS,
  SHADOW_SUN_STEP_DEG,
  shadowFocus,
  steadyShadowCentre,
  stepShadowSun,
} from '#game/render/sun-shadow';

const SUN = new THREE.Vector3(-0.55, 0.75, 0.37).normalize(); // the game's sun at its default hour (render/stage.ts)
const TEXEL_M = SHADOW_BOX_M / SHADOW_MAP_TEXELS; // a texel of the game's shadow map (m)

/**
 * Where `p` falls in the shadow image of a box centred on `centre`, in texels `texelX` wide and `texelY` high: three's own
 * lookAt, as the shadow uses.
 */
function inShadowImage(p: THREE.Vector3, centre: THREE.Vector3, sun = SUN, texelX = TEXEL_M, texelY = TEXEL_M) {
  const cam = new THREE.OrthographicCamera();
  cam.position.copy(centre).addScaledVector(sun, 400);
  cam.lookAt(centre);
  cam.updateMatrixWorld();
  const local = p.clone().applyMatrix4(cam.matrixWorldInverse);
  return [local.x / texelX, local.y / texelY];
}

/** How far `v` is from a whole number. */
const offWhole = (v: number) => Math.abs(v - Math.round(v));

test('the box moves in whole texels of its own image, so the world keeps its place on the pixels', () => {
  const from = new THREE.Vector3(3.3, 1, -7.1),
    world = new THREE.Vector3(20, 0, 15); // any fixed point in the world
  for (const [x, y, z] of [
    [12.345, 3.2, -87.65],
    [-410.07, 11.9, 633.3],
  ]) {
    const to = steadyShadowCentre(new THREE.Vector3(), from, { x, y, z }, SUN, TEXEL_M, TEXEL_M) as THREE.Vector3,
      [a0, b0] = inShadowImage(world, from),
      [a1, b1] = inShadowImage(world, to);
    expect(offWhole(a1 - a0)).toBeLessThan(1e-6);
    expect(offWhole(b1 - b0)).toBeLessThan(1e-6);
  }
});

test('a box that is not square moves in whole texels along each side of its image', () => {
  const texelX = TEXEL_M,
    texelY = 160 / 1024, // a box and map that are wider than high, so the two texel sizes differ
    from = new THREE.Vector3(3.3, 1, -7.1),
    world = new THREE.Vector3(20, 0, 15),
    to = steadyShadowCentre(
      new THREE.Vector3(),
      from,
      { x: -41.07, y: 2.5, z: 63.33 },
      SUN,
      texelX,
      texelY,
    ) as THREE.Vector3,
    [a0, b0] = inShadowImage(world, from, SUN, texelX, texelY),
    [a1, b1] = inShadowImage(world, to, SUN, texelX, texelY);
  expect(offWhole(a1 - a0)).toBeLessThan(1e-6);
  expect(offWhole(b1 - b0)).toBeLessThan(1e-6);
});

test('it stays within half a texel of the focus across the image, and takes its depth along the sun', () => {
  const focus = new THREE.Vector3(37.71, 4.4, -12.93),
    c = steadyShadowCentre(new THREE.Vector3(), new THREE.Vector3(), focus, SUN, TEXEL_M, TEXEL_M) as THREE.Vector3,
    [a, b] = inShadowImage(focus, c);
  expect(Math.abs(a)).toBeLessThanOrEqual(0.5 + 1e-9);
  expect(Math.abs(b)).toBeLessThanOrEqual(0.5 + 1e-9);
  expect(c.dot(SUN)).toBeCloseTo(focus.dot(SUN), 9);
});

test('driving a few centimetres leaves the box where it is', () => {
  const box = new THREE.Vector3(),
    world = new THREE.Vector3(0, 0, 0),
    steps = new Set<string>(),
    [a0, b0] = inShadowImage(world, box);
  for (let x = 0; x < 1; x += 0.01) {
    steadyShadowCentre(box, box, { x, y: 0, z: 0 }, SUN, TEXEL_M, TEXEL_M);
    const [a, b] = inShadowImage(world, box);
    expect(offWhole(a - a0)).toBeLessThan(1e-6); // every position is whole texels from the first, not half or less
    expect(offWhole(b - b0)).toBeLessThan(1e-6);
    steps.add(`${Math.round(a - a0)},${Math.round(b - b0)}`);
  }
  expect(steps.size).toBeLessThan(20); // 100 positions over a metre share about one box position per texel (~11 cm)
});

test('a turning sun barely slides the shadow under a player standing still, even far from Torget', () => {
  const player = new THREE.Vector3(800, 0, -600),
    box = player.clone(),
    sun = SUN.clone(),
    turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.0046 / 60); // the day's pace, a frame at 60 fps
  const start = inShadowImage(player, box, sun);
  for (let frame = 0; frame < 60; frame++) {
    sun.applyQuaternion(turn);
    steadyShadowCentre(box, box, player, sun, TEXEL_M, TEXEL_M);
  }
  const end = inShadowImage(player, box, sun);
  // a grid fixed to the world's origin would slide ~34 texels in this second, 1 km out
  expect(Math.hypot(end[0] - start[0], end[1] - start[1])).toBeLessThan(1);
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

test('the shadows follow the sun only once it has turned a step, and at once from nothing or after a jump', () => {
  const sunAt = (deg: number) => {
    const a = (deg * Math.PI) / 180;
    return new THREE.Vector3(Math.cos(a), Math.sin(a), 0.3).normalize();
  };
  const shadowSun = { x: 0, y: 0, z: 0 },
    first = sunAt(30);
  stepShadowSun(shadowSun, first); // the first frame
  expect(shadowSun).toEqual({ x: first.x, y: first.y, z: first.z });
  stepShadowSun(shadowSun, sunAt(30 + SHADOW_SUN_STEP_DEG * 0.8));
  expect(shadowSun).toEqual({ x: first.x, y: first.y, z: first.z });
  const past = sunAt(30 + SHADOW_SUN_STEP_DEG * 1.2);
  stepShadowSun(shadowSun, past);
  expect(shadowSun).toEqual({ x: past.x, y: past.y, z: past.z });
  const jumped = sunAt(70); // `time 16:30` in the console
  stepShadowSun(shadowSun, jumped);
  expect(shadowSun).toEqual({ x: jumped.x, y: jumped.y, z: jumped.z });
});

test('with the box 50 m ahead, a turning sun holds the pixels still at the player only when the grid turns about them', () => {
  const player = new THREE.Vector3(800, 0, -600),
    focus = shadowFocus(new THREE.Vector3(), player.x, player.z, 0, player.x, player.z + 6) as THREE.Vector3,
    // the day's pace, a frame at 60 fps: the sun swings round and sinks at once
    turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0.3, 1, 0.2).normalize(), 0.0046 / 60);
  const slide = (aboutPlayer: boolean) => {
    const sun = SUN.clone(),
      shadowSun = new THREE.Vector3(),
      pivot = player.clone().add(new THREE.Vector3(0.37, 0.2, -0.61).multiplyScalar(TEXEL_M)), // off the player's grid
      box = new THREE.Vector3();
    stepShadowSun(shadowSun, sun);
    placeShadowBox(box, pivot, player, focus, shadowSun, TEXEL_M, TEXEL_M);
    const start = inShadowImage(player, box, shadowSun);
    let worst = 0;
    for (let frame = 0; frame < 600; frame++) {
      sun.applyQuaternion(turn);
      if (aboutPlayer) {
        stepShadowSun(shadowSun, sun);
        placeShadowBox(box, pivot, player, focus, shadowSun, TEXEL_M, TEXEL_M);
      } else {
        shadowSun.copy(sun);
        steadyShadowCentre(box, box, focus, shadowSun, TEXEL_M, TEXEL_M);
      }
      const [a, b] = inShadowImage(player, box, shadowSun);
      worst = Math.max(worst, offWhole(a - start[0]), offWhole(b - start[1])); // a whole texel lands on the same grid
    }
    return worst;
  };
  expect(slide(false)).toBeGreaterThan(0.4); // about 2 texels a second, turning about the box's centre, so every fraction
  expect(slide(true)).toBeLessThan(0.05); // the pivot is up to half a texel off the player, so a hair of turn is left
});
