import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { StrideStyle } from '#game/render/cast-stride';

// cast-mesh.ts loads models.ts, which draws its blob shadow on a canvas as it loads: one whose 2D context draws nothing
let CastStride: typeof import('#game/render/cast-stride').CastStride;
beforeAll(async () => {
  const ctx = new Proxy({}, { get: () => () => ({ addColorStop: () => {} }) });
  vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) });
  ({ CastStride } = await import('#game/render/cast-stride'));
});

const HIP_Y = 0.8,
  DT = 1 / 60,
  STYLE: StrideStyle = { strideM: 0.7, legSwingRad: 0.35, paceMs: 1.1, shortestStep: 0.6, maxStrideRadS: 6 };

// a walker's two legs, each pivoted at a hip HIP_Y m up, and a stride for them
function walking(style = STYLE) {
  const legs: [THREE.Mesh, THREE.Mesh] = [new THREE.Mesh(), new THREE.Mesh()];
  for (const leg of legs) leg.position.y = HIP_Y;
  return { legs, stride: new CastStride({ legs }, style) };
}

// walks it north at `ms` for `s` seconds from `at`, and gives the largest drop and swing it drew
function walk(w: ReturnType<typeof walking>, at: { x: number; z: number }, ms: number, s: number) {
  let drop = 0,
    swing = 0;
  for (let t = 0; t < s; t += DT) {
    at.z -= ms * DT;
    drop = Math.max(drop, w.stride.step(at, DT));
    swing = Math.max(swing, Math.abs(w.legs[0].rotation.x));
  }
  return { drop, swing };
}

describe('a drafted person’s stride', () => {
  it('stands with legs together where they stay put', () => {
    const w = walking(),
      at = { x: 3, z: 4 };
    for (let i = 0; i < 60; i++) expect(w.stride.step(at, DT)).toBe(0);
    expect(w.legs[0].rotation.x).toBe(0);
    expect(w.stride.pace).toBe(0);
  });

  it('swings the legs opposite ways at a walk, lowered so a foot stays on the ground', () => {
    const w = walking(),
      at = { x: 0, z: 0 };
    const { swing } = walk(w, at, 1.1, 3);
    expect(swing).toBeGreaterThan(0.3);
    expect(swing).toBeLessThanOrEqual(STYLE.legSwingRad);
    expect(w.legs[1].rotation.x).toBe(-w.legs[0].rotation.x);
    const drop = w.stride.step(at, 0);
    expect(drop).toBeCloseTo(HIP_Y * (1 - Math.cos(w.legs[0].rotation.x)), 10);
    expect(w.stride.pace).toBeGreaterThan(0.9);
  });

  it('takes shorter, smaller steps at an amble', () => {
    const fast = walk(walking(), { x: 0, z: 0 }, 1.1, 3),
      slow = walk(walking(), { x: 0, z: 0 }, 0.3, 3);
    expect(slow.swing).toBeLessThan(fast.swing);
    expect(slow.swing).toBeGreaterThan(STYLE.legSwingRad * STYLE.shortestStep * 0.8);
  });

  it('eases to standing once they stop, and starts the next walk from standing', () => {
    const w = walking(),
      at = { x: 0, z: 0 };
    walk(w, at, 1.1, 1.3);
    for (let i = 0; i < 60; i++) w.stride.step(at, DT);
    expect(Math.abs(w.legs[0].rotation.x)).toBeLessThan(0.01);
    expect(Math.abs(w.stride.roll)).toBeLessThan(0.01);
    // the first step of a new walk swings the right leg back, onto which they roll
    at.z -= 1.1 * DT;
    w.stride.step(at, DT);
    expect(w.legs[0].rotation.x).toBeGreaterThan(0);
    expect(w.stride.roll).toBeGreaterThan(0);
  });

  it('steps no legs for a jump, such as a clock set', () => {
    const w = walking(),
      at = { x: 0, z: 0 };
    w.stride.step(at, DT);
    at.x += 50;
    expect(w.stride.step(at, DT)).toBe(0);
    expect(w.legs[0].rotation.x).toBe(0);
  });

  it('cycles the stride no faster than its style allows, with the clock sped up', () => {
    // at 20 m/s, uncapped, a 0.7 m step would pass in under a frame; capped, the legs still swing far
    const { swing } = walk(walking(), { x: 0, z: 0 }, 20, 2);
    expect(swing).toBeGreaterThan(0.3);
  });
});
