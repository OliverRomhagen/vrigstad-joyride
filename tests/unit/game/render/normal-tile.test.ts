import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import {
  fbmHeights,
  groundRelief,
  heightsToNormals,
  NormalPattern,
  type NormalTileSpec,
  normalTile,
} from '#game/render/normal-tile';

const SIZE = 64;

describe('fbmHeights', () => {
  it('gives the same heights for the same seed, and others for another', () => {
    expect(fbmHeights(SIZE, 7)).toEqual(fbmHeights(SIZE, 7));
    expect(fbmHeights(SIZE, 7)).not.toEqual(fbmHeights(SIZE, 8));
  });

  it('refuses a size whose lattice would leave a seam', () => {
    expect(() => fbmHeights(32, 1)).toThrow(RangeError);
    expect(() => fbmHeights(100, 1)).toThrow(RangeError);
  });

  it('stays in [0, 1]', () => {
    const h = fbmHeights(SIZE, 3);
    expect(Math.min(...h)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...h)).toBeLessThanOrEqual(1);
  });

  it('wraps: the step across an edge is no bigger than the steps inside the tile', () => {
    const h = fbmHeights(SIZE, 5);
    let inside = 0,
      across = 0;
    for (let j = 0; j < SIZE; j++) {
      for (let i = 0; i < SIZE - 1; i++) inside = Math.max(inside, Math.abs(h[j * SIZE + i + 1] - h[j * SIZE + i]));
      across = Math.max(across, Math.abs(h[j * SIZE] - h[j * SIZE + SIZE - 1]));
      across = Math.max(across, Math.abs(h[j] - h[(SIZE - 1) * SIZE + j]));
    }
    expect(across).toBeLessThanOrEqual(inside);
  });
});

describe('heightsToNormals', () => {
  it('points a flat tile straight out of the surface', () => {
    const n = heightsToNormals(new Float32Array(SIZE * SIZE).fill(0.5), SIZE, 1);
    expect([...n.subarray(0, 4)]).toEqual([128, 128, 255, 255]);
  });

  it('tilts the normal away from a rise along +x', () => {
    const h = new Float32Array(SIZE * SIZE);
    for (let j = 0; j < SIZE; j++) for (let i = 0; i < SIZE; i++) h[j * SIZE + i] = Math.sin((i / SIZE) * Math.PI * 2);
    const n = heightsToNormals(h, SIZE, 0.1);
    expect(n[0]).toBeLessThan(128); // at i = 0 the height rises with x, so the normal leans to -x
    expect(n[1]).toBe(128);
  });
});

describe('normalTile', () => {
  const spec: NormalTileSpec = { pattern: NormalPattern.FBM, size: SIZE, relief: 0.08, seed: 1 };

  it('makes the same bytes for the same spec', () => {
    expect(normalTile(spec, 1).image.data).toEqual(normalTile(spec, 1).image.data);
  });

  it('repeats and is mipmapped', () => {
    const t = normalTile(spec, 4);
    expect([t.wrapS, t.wrapT]).toEqual([THREE.RepeatWrapping, THREE.RepeatWrapping]);
    expect(t.generateMipmaps).toBe(true);
    expect(t.anisotropy).toBe(4);
  });
});

describe('groundRelief', () => {
  it('tiles the world every 6 m, and uses a smaller tile on a touch screen', () => {
    const fine = groundRelief([-1100, -1100, 1500, 1100], { coarse: false, maxAnisotropy: 1 });
    expect(fine.normalMap.repeat.x).toBeCloseTo(2600 / 6);
    expect(fine.normalMap.repeat.y).toBeCloseTo(2200 / 6);
    expect(fine.normalMap.image.width).toBe(512);
    expect(groundRelief([-1100, -1100, 1500, 1100], { coarse: true, maxAnisotropy: 1 }).normalMap.image.width).toBe(
      256,
    );
  });
});
