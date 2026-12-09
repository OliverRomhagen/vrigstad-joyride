import * as THREE from 'three';
import { expect, test } from 'vitest';
import { gameLights } from '#game/render/stage';
import {
  SHADOW_AHEAD_M,
  SHADOW_BIAS,
  SHADOW_BOX_M,
  SHADOW_FAR_M,
  SHADOW_MAP_TEXELS,
  SHADOW_NEAR_M,
  SHADOW_NORMAL_BIAS_M,
  SHADOW_SUN_M,
  shadowFocus,
  steadyShadowCentre,
} from '#game/render/sun-shadow';

const SUN = new THREE.Vector3(-0.55, 0.75, 0.37).normalize(); // the game's sun at its default hour (render/stage.ts)
const TEXEL_M = SHADOW_BOX_M / SHADOW_MAP_TEXELS; // the game's shadow box over its map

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
  const texelX = 220 / 2048,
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
  expect(steps.size).toBeLessThan(20); // 100 positions over a metre share about one box position per texel (~7 cm)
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
  // a grid fixed to the world's origin would slide ~50 texels in this second, 1 km out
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

test('the box keeps its texels small: under 7 cm, so an edge redrawn as the sun turns moves by little', () => {
  expect(TEXEL_M).toBeLessThan(0.07);
});

test('the box covers the player and the camera, and reaches 110 m ahead, whatever the sun and the view', () => {
  const half = SHADOW_MAP_TEXELS / 2;
  for (const sun of [SUN, new THREE.Vector3(-0.89, 0.46, 0.03), new THREE.Vector3(0.93, 0.29, -0.23)]) {
    sun.normalize();
    for (let yaw = 0; yaw < 2 * Math.PI; yaw += Math.PI / 8) {
      const player = new THREE.Vector3(37.2, 4, -81.6),
        dirX = Math.sin(yaw),
        dirZ = -Math.cos(yaw),
        camX = player.x - dirX * 10, // a car's camera, 10 m back
        camZ = player.z - dirZ * 10,
        focus = shadowFocus({ x: 0, y: 0, z: 0 }, player.x, player.z, player.y, camX, camZ),
        box = steadyShadowCentre(new THREE.Vector3(), player, focus, sun, TEXEL_M, TEXEL_M) as THREE.Vector3;
      for (const ahead of [-10, 0, 110]) {
        const [a, b] = inShadowImage(
          new THREE.Vector3(player.x + dirX * ahead, player.y, player.z + dirZ * ahead),
          box,
          sun,
        );
        expect(Math.max(Math.abs(a), Math.abs(b))).toBeLessThan(half);
      }
    }
  }
});

test('counted from a pivot at the player, a turning sun barely slides the shadow under them, with the box 50 m ahead', () => {
  const player = new THREE.Vector3(12, 0, 36),
    focus = shadowFocus(new THREE.Vector3(), player.x, player.z, player.y, player.x, player.z + 10) as THREE.Vector3,
    turn = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0.0046 / 60); // the day's pace, a frame at 60 fps
  /** How far the pixel grid slides under the player over ten seconds of the day (texels), with the grid counted from `pivotAtPlayer` or the box. */
  const slide = (pivotAtPlayer: boolean) => {
    const sun = SUN.clone(),
      pivot = player.clone(),
      box = new THREE.Vector3();
    steadyShadowCentre(box, pivot, focus, sun, TEXEL_M, TEXEL_M);
    let [a0, b0] = inShadowImage(player, box, sun),
      a = 0,
      b = 0;
    for (let frame = 0; frame < 600; frame++) {
      sun.applyQuaternion(turn);
      if (pivotAtPlayer) {
        steadyShadowCentre(pivot, pivot, player, sun, TEXEL_M, TEXEL_M);
        steadyShadowCentre(box, pivot, focus, sun, TEXEL_M, TEXEL_M);
      } else steadyShadowCentre(box, box, focus, sun, TEXEL_M, TEXEL_M);
      const [a1, b1] = inShadowImage(player, box, sun);
      a += a1 - a0 - Math.round(a1 - a0); // whole-texel steps of the box don't slide the grid; only the rest does
      b += b1 - b0 - Math.round(b1 - b0);
      [a0, b0] = [a1, b1];
    }
    return Math.hypot(a, b);
  };
  expect(slide(true)).toBeLessThan(0.1);
  expect(slide(false)).toBeGreaterThan(10); // the image turns about the box's centre, 50 m off
});

test("the game's sun shadow covers SHADOW_BOX_M, and its normal bias is half a texel of it", () => {
  const { sun } = gameLights(SHADOW_BOX_M / 2),
    cam = sun.shadow.camera;
  expect(cam.right - cam.left).toBe(SHADOW_BOX_M);
  expect(cam.top - cam.bottom).toBe(SHADOW_BOX_M);
  expect(sun.shadow.mapSize.x).toBe(SHADOW_MAP_TEXELS);
  expect(sun.shadow.normalBias).toBeCloseTo(TEXEL_M / 2, 9);
});

test('the box is deep enough for the ground 100 m round the player and a 30 m roof, from dawn to noon', () => {
  const player = new THREE.Vector3(0, 0, 0);
  for (const up of [0.1, 0.3, 0.6, 0.81]) {
    // the sun at that height (up = sin of its elevation), from a few directions
    for (let az = 0; az < 2 * Math.PI; az += Math.PI / 4) {
      const flat = Math.sqrt(1 - up * up),
        sun = new THREE.Vector3(Math.cos(az) * flat, up, Math.sin(az) * flat),
        focus = shadowFocus({ x: 0, y: 0, z: 0 }, 0, 0, 0, 0, 10),
        centre = steadyShadowCentre(new THREE.Vector3(), player, focus, sun, TEXEL_M, TEXEL_M) as THREE.Vector3;
      for (let x = -100; x <= 100; x += 10)
        for (let z = -100; z <= 100; z += 10)
          for (const y of [0, 30]) {
            const p = new THREE.Vector3(x, y, z);
            if (Math.hypot(x, z) > 100) continue;
            const [a, b] = inShadowImage(p, centre, sun);
            if (Math.max(Math.abs(a), Math.abs(b)) > SHADOW_MAP_TEXELS / 2) continue; // outside the box anyway
            const depth = SHADOW_SUN_M - p.clone().sub(centre).dot(sun); // from the light, along the sunlight
            expect(depth).toBeGreaterThan(SHADOW_NEAR_M);
            expect(depth).toBeLessThan(SHADOW_FAR_M);
          }
    }
  }
});

test('the depth bias is 0.3 of a texel of world depth, and the normal bias 1.5 texels', () => {
  expect(-SHADOW_BIAS * (SHADOW_FAR_M - SHADOW_NEAR_M)).toBeCloseTo(0.3 * TEXEL_M, 9);
  expect(SHADOW_NORMAL_BIAS_M).toBeCloseTo(1.5 * TEXEL_M, 9);
  expect(-SHADOW_BIAS * (SHADOW_FAR_M - SHADOW_NEAR_M)).toBeLessThan(0.03); // m: the shadows sit on their casters
});

test("a low sun's long shadows keep their casters: a 20 m tree up to 300 m towards the sun is in the box's depth", () => {
  const up = 0.1, // the lowest the game's sun goes
    flat = Math.sqrt(1 - up * up);
  for (let az = 0; az < 2 * Math.PI; az += Math.PI / 4) {
    const sun = new THREE.Vector3(Math.cos(az) * flat, up, Math.sin(az) * flat);
    for (let view = 0; view < 2 * Math.PI; view += Math.PI / 4) {
      const focus = shadowFocus({ x: 0, y: 0, z: 0 }, 0, 0, 0, -Math.sin(view), Math.cos(view)),
        centre = steadyShadowCentre(
          new THREE.Vector3(),
          new THREE.Vector3(),
          focus,
          sun,
          TEXEL_M,
          TEXEL_M,
        ) as THREE.Vector3;
      for (let d = 0; d <= 300; d += 25) {
        // the tree's top, d m from the player towards the sun: its shadow, 200 m long, reaches back towards the player
        const top = new THREE.Vector3((sun.x / flat) * d, 20, (sun.z / flat) * d),
          depth = SHADOW_SUN_M - top.clone().sub(centre).dot(sun);
        expect(depth).toBeGreaterThan(SHADOW_NEAR_M);
      }
    }
  }
});
