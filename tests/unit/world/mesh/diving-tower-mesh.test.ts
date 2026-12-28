import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { DECK_RISE_M, Decks } from '#world/decks';
import { DIVING_TOWER, DiveLevelId, DivingTower } from '#world/diving-tower';
import { landmarkPoint } from '#world/landmarks';
import { divingTowerMesh } from '#world/mesh/diving-tower-mesh';
import { DIVING_JETTY } from '#world/slattsjon';

const LEVEL = 10;
const decks = new Decks([DIVING_JETTY], () => LEVEL);
const tower = new DivingTower(
  () => LEVEL,
  (x, z) => decks.deckAt(x, z) ?? LEVEL - 1.2,
);
const mesh = divingTowerMesh(LEVEL);
const box = new THREE.Box3().setFromObject(mesh);

/** the highest point of the mesh straight above (x, z), by a ray from above */
function topOfMeshAt(x: number, z: number) {
  const hits = new THREE.Raycaster(new THREE.Vector3(x, LEVEL + 20, z), new THREE.Vector3(0, -1, 0)).intersectObject(
    mesh,
  );
  return hits.length ? hits[0].point.y : -Infinity;
}

describe('divingTowerMesh', () => {
  it('is one mesh named for the tower, vertex coloured, with no texture, casting shadows', () => {
    expect(mesh.name).toBe('diving tower');
    const m = mesh.material as THREE.MeshLambertMaterial;
    expect(m.vertexColors).toBe(true);
    expect(m.map).toBeNull();
    expect(mesh.castShadow && mesh.receiveShadow).toBe(true);
  });

  it('stays under 5 000 triangles', () => {
    const g = mesh.geometry;
    const tris = (g.index ? g.index.count : g.getAttribute('position').count) / 3;
    expect(tris).toBeLessThan(5000);
  });

  it("stands from the planks up to the top's railing, within the head and the boards' overhang", () => {
    expect(box.min.y).toBeGreaterThan(LEVEL + DECK_RISE_M - 0.01);
    expect(box.max.y).toBeLessThan(LEVEL + 3 + 1.3);
    const corners = [
      [-1.05, 36.3],
      [7.2, 36.3],
      [-1.05, 42.1],
      [7.2, 42.1],
    ].map(([u, v]) => landmarkPoint(DIVING_JETTY, u, v));
    expect(box.min.x).toBeGreaterThan(Math.min(...corners.map(c => c.x)));
    expect(box.max.x).toBeLessThan(Math.max(...corners.map(c => c.x)));
    expect(box.min.z).toBeGreaterThan(Math.min(...corners.map(c => c.z)));
    expect(box.max.z).toBeLessThan(Math.max(...corners.map(c => c.z)));
  });

  it('lays the boards you stand on where the tower stands you, within 1 cm', () => {
    for (const id of [DiveLevelId.TOP, DiveLevelId.LOW]) {
      const l = DIVING_TOWER.levels.find(k => k.id === id)!;
      for (const [u, v] of [
        [l.u0 + 0.3, (l.v0 + l.v1) / 2],
        [l.u1 - 0.2, l.v0 + 0.4],
      ]) {
        const p = landmarkPoint(DIVING_JETTY, u, v);
        expect(Math.abs(topOfMeshAt(p.x, p.z) - tower.topAt(p.x, p.z))).toBeLessThan(0.01);
      }
    }
  });
});
