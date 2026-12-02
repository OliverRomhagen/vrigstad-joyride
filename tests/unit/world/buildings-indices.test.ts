import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { forEachBuilding } from '../../../src/world/buildings';
import { BuildingKind } from '../../../src/world/data';
import { Heightfield } from '../../../src/world/heightfield';
import { PaintedBuildingShells } from '../../../src/world/mesh/building-shells';
import { makeWorld, square } from './fixture';

const house = (x: number) => ({ p: square(x, 0, 10), h: 5, k: BuildingKind.OTHER });
const world = makeWorld({ b: [house(0), house(100), house(300)], bounds: [-500, -500, 500, 500] });
const flat = new Heightfield(world);

describe('forEachBuilding with indices', () => {
  it('passes each building its index in data order', () => {
    const seen: number[] = [];
    forEachBuilding(world, flat, (shape, index) => seen.push(index === world.b.indexOf(shape.building) ? index : -1));
    expect(seen).toEqual([0, 1, 2]);
  });

  it('visits only the listed buildings, in the order listed', () => {
    const seen: number[] = [];
    forEachBuilding(world, flat, (_shape, index) => seen.push(index), [2, 0]);
    expect(seen).toEqual([2, 0]);
  });
});

describe('PaintedBuildingShells with indices', () => {
  const paint = { wall: new THREE.Color(), wallFoot: new THREE.Color(), roof: new THREE.Color() };
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });

  it('draws only the listed buildings, and says which index each colour is asked for', () => {
    const asked: number[] = [];
    const shells = new PaintedBuildingShells(world, flat, {
      material,
      colours: (_shape, index) => {
        asked.push(index);
        return paint;
      },
      indices: [1],
    });
    expect(asked).toEqual([1]);
    expect(shells.meshes).toHaveLength(1);
    const x = shells.meshes[0].geometry.getAttribute('position');
    expect(Math.min(...Array.from({ length: x.count }, (_, i) => x.getX(i)))).toBe(100);
  });
});
