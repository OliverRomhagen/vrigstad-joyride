import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { WORLD_CHUNK_M } from '../../../../src/world/chunks';
import { Surface } from '../../../../src/world/data';
import { batchByChunk, SidewalkMesh } from '../../../../src/world/mesh/sidewalk-mesh';
import { Part, type Soup } from '../../../../src/world/streetscape';

const soup = (): Soup => ({ pos: [], part: [], src: [], surface: [], tone: [] });
/** One road-level triangle at (x, z), on `surface`. */
function patch(x: number, z: number, surface: Surface): Soup {
  return { pos: [x, 0, z, x + 1, 0, z, x, 0, z + 1], part: [Part.ROAD], src: [0], surface: [surface], tone: [0] };
}

describe('SidewalkMesh road patches (#399)', () => {
  it('draw with the ribbons’ material and the colour of their own surface, never black', () => {
    const ribbon = new THREE.MeshLambertMaterial({ vertexColors: true }),
      paving = new THREE.Color(0.3, 0.2, 0.1),
      asphalt = new THREE.Color(0.05, 0.05, 0.05),
      roadPatches = [soup(), soup(), patch(10, 20, Surface.PAVING), soup(), soup(), soup()];
    const mesh = new SidewalkMesh(
      { surface: soup(), markings: soup(), roadPatches },
      {
        surface: new THREE.MeshLambertMaterial(),
        markings: new THREE.MeshLambertMaterial(),
        roadMaterials: [undefined, undefined, ribbon],
        roadColour: (s, out) => out.copy(s === Surface.PAVING ? paving : asphalt),
      },
    );
    const [m] = mesh.meshes.filter(x => x.material === ribbon);
    const col = m.geometry.getAttribute('color'),
      uv = m.geometry.getAttribute('uv');
    expect(col.count).toBe(3);
    for (let i = 0; i < 3; i++)
      expect([col.getX(i), col.getY(i), col.getZ(i)]).toEqual([0.3, 0.2, 0.1].map(Math.fround));
    expect(uv.getX(0)).toBeCloseTo(10 / 4, 5); // the ribbons' world-space tiling
    expect(uv.getY(0)).toBeCloseTo(20 / 4, 5);
  });
});

describe('batchByChunk', () => {
  // two triangles a chunk apart, the second west of the origin
  const two = (): Soup => {
    const a = patch(10, 20, Surface.ASPHALT),
      b = patch(10 - WORLD_CHUNK_M, 20, Surface.ASPHALT);
    return { ...a, pos: [...a.pos, ...b.pos], part: [...a.part, ...b.part] };
  };
  const firstX = (m: THREE.Mesh) => m.geometry.getAttribute('position').getX(0);

  it("makes one mesh per chunk, each at its chunk's corner with its vertices counted from there", () => {
    const meshes = batchByChunk(two(), new THREE.MeshBasicMaterial(), null);
    expect(meshes.map(m => [m.position.x, m.position.z, firstX(m)])).toEqual([
      [-WORLD_CHUNK_M, 0, 10],
      [0, 0, 10],
    ]);
  });

  it('makes one mesh at the origin, in world coordinates, when the chunk size is infinite', () => {
    const meshes = batchByChunk(two(), new THREE.MeshBasicMaterial(), null, Infinity);
    expect(meshes).toHaveLength(1);
    expect(meshes[0].position.toArray()).toEqual([0, 0, 0]);
    expect(meshes[0].geometry.getAttribute('position').count).toBe(6);
    expect(firstX(meshes[0])).toBe(10);
  });
});
