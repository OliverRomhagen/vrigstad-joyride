import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { ballColour, ballOpacity } from '#game/render/drift-flame';
import { glowOpacity, nearerEye, STEP_S, stepNoise } from '#game/render/drift-look';

describe('stepNoise', () => {
  it('gives the same number for the same step and part, so a shape holds for its whole step', () => {
    expect(stepNoise(12, 3)).toBe(stepNoise(12, 3));
  });

  it('stays in [0, 1) and differs between steps and between parts', () => {
    const seen = new Set<number>();
    for (let step = 0; step < 50; step++)
      for (let part = 0; part < 20; part++) {
        const n = stepNoise(step, part);
        expect(n).toBeGreaterThanOrEqual(0);
        expect(n).toBeLessThan(1);
        seen.add(n);
      }
    expect(seen.size).toBeGreaterThan(990); // nearly every one of the 1000 differs
  });

  it('spreads over the whole range, not one corner of it', () => {
    let low = 0;
    for (let step = 0; step < 1000; step++) if (stepNoise(step, 0) < 0.5) low++;
    expect(low).toBeGreaterThan(400);
    expect(low).toBeLessThan(600);
  });

  it('moves on twos: 12 shapes a second', () => {
    expect(STEP_S).toBeCloseTo(1 / 12);
  });
});

describe('glowOpacity', () => {
  it('is the day value by day, the night value in the dark, and between them at dusk', () => {
    expect(glowOpacity(0, 0.3, 0.7)).toBe(0.3);
    expect(glowOpacity(1, 0.3, 0.7)).toBe(0.7);
    expect(glowOpacity(0.5, 0.3, 0.7)).toBeCloseTo(0.5);
  });
});

describe('ballColour', () => {
  it('steps from the core through orange and red to smoke, never fading between them', () => {
    const hex = (t: number) => ballColour(t).getHex();
    expect(hex(0)).toBe(hex(0.1)); // the core, for its first steps
    expect(hex(0.2)).not.toBe(hex(0)); // orange
    expect(hex(0.4)).not.toBe(hex(0.2)); // red
    expect(hex(0.9)).not.toBe(hex(0.4)); // smoke
    expect(hex(0.5)).toBe(hex(0.99)); // smoke to the end
  });
  it('is sheer all its life, so it reads as gas, and thins out in steps as smoke', () => {
    const ts = Array.from({ length: 100 }, (_, i) => i / 100);
    for (const t of ts) expect(ballOpacity(t)).toBeLessThan(1);
    for (let i = 1; i < ts.length; i++) expect(ballOpacity(ts[i])).toBeLessThanOrEqual(ballOpacity(ts[i - 1]));
    expect(ballOpacity(0.99)).toBeLessThan(0.2);
    expect(new Set(ts.map(ballOpacity)).size).toBeLessThan(8); // steps, not a fade
  });
});

describe('nearerEye', () => {
  it('draws a halo its radius nearer the camera, the same however often it is drawn', () => {
    const halo = new THREE.Sprite(),
      camera = new THREE.PerspectiveCamera();
    halo.position.set(1, 0.5, 2);
    halo.scale.setScalar(1.4);
    halo.updateMatrixWorld();
    camera.position.set(1, 0.5, 12);
    camera.updateMatrixWorld();
    nearerEye(halo, camera);
    nearerEye(halo, camera); // the toon style's second draw, with no world update between
    const drawn = new THREE.Vector3().setFromMatrixPosition(halo.matrixWorld);
    expect(drawn.x).toBeCloseTo(1);
    expect(drawn.y).toBeCloseTo(0.5);
    expect(drawn.z).toBeCloseTo(2.7); // 0.7 m, its radius, towards the camera
  });
});
