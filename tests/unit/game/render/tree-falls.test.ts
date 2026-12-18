import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { type DrawnTree, TREE_SUNK_M } from '#game/render/drawn-trees';
import { drawnTreeFall, TreeFalls } from '#game/render/tree-falls';

// one tree standing at (5, 2, 7): a unit box for its crown and trunk is enough to see where its instance goes
const drawnTree = (): DrawnTree => {
  const geometry = new THREE.BoxGeometry(),
    material = new THREE.MeshBasicMaterial();
  const crown = new THREE.InstancedMesh(geometry, material, 1),
    trunk = new THREE.InstancedMesh(geometry, material, 1);
  const at = new THREE.Matrix4().makeTranslation(5, 2, 7);
  crown.setMatrixAt(0, at);
  trunk.setMatrixAt(0, at);
  return { crown, trunk, slot: 0, trunkR: 0.2 };
};
// where a point 10 m up the tree ends up
const top = (tree: DrawnTree) => {
  const m = new THREE.Matrix4();
  tree.crown.getMatrixAt(tree.slot, m);
  return new THREE.Vector3(0, 10, 0).applyMatrix4(m);
};

describe('a snapped tree', () => {
  it('tips over about its foot the way it was hit, and stays down', () => {
    const tree = drawnTree(),
      falls = new TreeFalls(i => (i === 0 ? drawnTreeFall(tree) : null));
    tree.crown.computeBoundingSphere();
    const standingR = tree.crown.boundingSphere!.radius;
    falls.topple(0, 1, 0); // east
    falls.update(0.1);
    falls.update(0.2); // two frames before a draw: its range goes to the GPU once
    // only its own matrix goes to the GPU, and its cell's bounds have grown to hold it as it falls
    expect(tree.crown.instanceMatrix.updateRanges).toEqual([{ start: 0, count: 16 }]);
    expect(tree.crown.boundingSphere!.radius).toBeGreaterThan(standingR);
    const early = top(tree);
    expect(early.x).toBeGreaterThan(5);
    expect(early.y).toBeLessThan(12);
    for (let i = 0; i < 20; i++) falls.update(0.1);
    // it turns about where it meets the ground, TREE_SUNK_M above its sunk foot: 9.7 m below the point
    const down = top(tree),
      up = 10 - TREE_SUNK_M,
      fallen = (66 * Math.PI) / 180;
    expect(down.x).toBeCloseTo(5 + up * Math.sin(fallen));
    expect(down.y).toBeCloseTo(2 + TREE_SUNK_M + up * Math.cos(fallen));
    expect(down.z).toBeCloseTo(7);
    // and the trunk stays where it meets the ground
    const m = new THREE.Matrix4();
    tree.trunk.getMatrixAt(0, m);
    const ground = new THREE.Vector3(0, TREE_SUNK_M, 0).applyMatrix4(m);
    expect(ground.x).toBeCloseTo(5);
    expect(ground.y).toBeCloseTo(2 + TREE_SUNK_M);
    expect(ground.z).toBeCloseTo(7);
  });

  it('lays its far copy down at once, uploading only its own vertices', () => {
    // a far chunk's merged mesh: some other tree's 3 vertices, then this tree's 2, a point at its foot and one 10 m up
    const positions = new Float32Array([9, 9, 9, 9, 9, 9, 9, 9, 9, 5, 2, 7, 5, 12, 7]),
      normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]),
      geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    const far = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial()),
      { crown } = drawnTree(),
      falls = new TreeFalls(() => ({ meshes: [crown], slot: 0, sunkM: 0, baked: { mesh: far, start: 3, count: 2 } }));
    falls.topple(0, 1, 0); // east
    const fallen = (66 * Math.PI) / 180;
    // lying already, before any frame: the foot stays, the top is down to the east, and its normal turned with it
    expect([...positions.slice(9, 12)]).toEqual([5, 2, 7]);
    expect(positions[12]).toBeCloseTo(5 + 10 * Math.sin(fallen));
    expect(positions[13]).toBeCloseTo(2 + 10 * Math.cos(fallen));
    expect(normals[12]).toBeCloseTo(Math.sin(fallen));
    expect([...positions.slice(0, 9)]).toEqual([9, 9, 9, 9, 9, 9, 9, 9, 9]); // the other tree is untouched
    expect((geometry.getAttribute('position') as THREE.BufferAttribute).updateRanges).toEqual([{ start: 9, count: 6 }]);
    expect((geometry.getAttribute('normal') as THREE.BufferAttribute).updateRanges).toEqual([{ start: 9, count: 6 }]);
  });

  it('leaves a tree with nothing to fall standing', () => {
    const tree = drawnTree(),
      falls = new TreeFalls(() => null);
    falls.topple(0, 1, 0);
    falls.update(2);
    expect(top(tree).toArray()).toEqual([5, 12, 7]);
  });
});
