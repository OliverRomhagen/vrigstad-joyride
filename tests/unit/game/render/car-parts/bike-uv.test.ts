import * as THREE from 'three';
import { expect, it } from 'vitest';
import { BikeUv, ensureBikeUv } from '#game/render/car-parts/bike-uv';

const plate = () => {
  const g = new THREE.BufferGeometry();
  // two side plates, z from -1 to 1 and y from 0 to 2, one on each side of the bike
  g.setAttribute('position', new THREE.Float32BufferAttribute([0.2, 0, -1, 0.2, 2, 1, -0.2, 0, -1, -0.2, 2, 1], 3));
  return g;
};
const uvAt = (g: THREE.BufferGeometry, i: number) => [g.attributes.uv!.getX(i), g.attributes.uv!.getY(i)];

it('projects a pattern with the nose to the right on both sides', () => {
  const g = plate();
  ensureBikeUv(g, BikeUv.PATTERN);
  expect(uvAt(g, 0)).toEqual([1, 0]); // nose (-z) is u = 1
  expect(uvAt(g, 2)).toEqual([1, 0]);
  expect(uvAt(g, 1)).toEqual([0, 1]);
});

it('projects a number to read the right way round on each side', () => {
  const g = plate();
  ensureBikeUv(g, BikeUv.SIDE_NUMBER);
  expect(uvAt(g, 0)).toEqual([1, 0]); // right side seen from the right: the nose is on the right
  expect(uvAt(g, 2)).toEqual([0, 0]); // left side seen from the left: the nose is on the left
});

it("gives a front plate its right on the viewer's left, and projects a geometry once", () => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0.1, 0, 0, -0.1, 1, 0], 3));
  ensureBikeUv(g, BikeUv.FRONT_NUMBER);
  expect(uvAt(g, 0)).toEqual([0, 0]);
  expect(uvAt(g, 1)).toEqual([1, 1]);
  const uv = g.attributes.uv;
  ensureBikeUv(g, BikeUv.FRONT_NUMBER);
  expect(g.attributes.uv).toBe(uv);
});
