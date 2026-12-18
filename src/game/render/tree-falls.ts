// Trees a car snaps (lab tree-trunks) tip over the way it went, about where they meet the ground, faster as they go,
// and stay down. Only reads which trees fell: the snap itself is the sim's (src/game/sim/tree-snapping.ts).
import * as THREE from 'three';
import { type DrawnTree, TREE_SUNK_M } from './drawn-trees';

/**
 * how far a fallen tree ends up from upright (rad): short of flat, so a birch's crown, the tree that snaps most,
 * rests on the ground rather than sinking into it, which it starts to at about 66°
 */
const FALL_RAD = (66 * Math.PI) / 180;
/** how long the fall takes (s) */
const FALL_S = 1.3;
/** floats in one instance's matrix */
const MATRIX_FLOATS = 16;

interface Fall {
  tree: DrawnTree;
  /** the tree's matrix as it stood */
  base: THREE.Matrix4;
  /** where it meets the ground, which it turns about: above its sunk foot, or the trunk falls into the ground */
  foot: THREE.Vector3;
  /** the axis it turns about: across the way it falls */
  axis: THREE.Vector3;
  /** its slot in the instance buffers, so only its 64 bytes go to the GPU each frame, not its whole cell's */
  range: { start: number; count: number };
  t: number;
}

const _turn = new THREE.Matrix4(),
  _m = new THREE.Matrix4(),
  _reach = new THREE.Sphere(),
  _up = new THREE.Vector3();

/** Grows `mesh`'s bounds, if three has measured them, to hold a tree as tall as its geometry over `foot`, at any angle. */
function holdFall(mesh: THREE.InstancedMesh, foot: THREE.Vector3, base: THREE.Matrix4) {
  if (!mesh.boundingSphere) return; // measured when it's next culled, with the tree where it is then
  const g = mesh.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  const s = g.boundingSphere!;
  _reach.set(foot, (s.center.y + s.radius) * _up.setFromMatrixColumn(base, 1).length() + s.radius);
  mesh.boundingSphere.union(_reach);
}

/** Marks slot range `r` of `attribute` to go to the GPU, once however many frames pass before it is drawn. */
function markRange(attribute: THREE.InstancedBufferAttribute, r: { start: number; count: number }) {
  if (!attribute.updateRanges.includes(r)) attribute.updateRanges.push(r);
  attribute.needsUpdate = true;
}

export class TreeFalls {
  private readonly falls: Fall[] = [];

  constructor(private readonly trees: readonly DrawnTree[]) {}

  /** Starts tree i falling along (dx, dz), a unit vector on the ground. */
  topple(i: number, dx: number, dz: number) {
    const tree = this.trees[i];
    if (!tree) return;
    const base = new THREE.Matrix4();
    tree.trunk.getMatrixAt(tree.slot, base);
    const foot = new THREE.Vector3().setFromMatrixPosition(base);
    foot.y += TREE_SUNK_M;
    // its cell is culled by bounds measured with it standing: grown now, or a tree near the edge vanishes as it falls
    holdFall(tree.crown, foot, base);
    holdFall(tree.trunk, foot, base);
    // turning up (y) towards (dx, 0, dz) is a turn about y × d = (dz, 0, -dx)
    this.falls.push({
      tree,
      base,
      foot,
      axis: new THREE.Vector3(dz, 0, -dx).normalize(),
      range: { start: tree.slot * MATRIX_FLOATS, count: MATRIX_FLOATS },
      t: 0,
    });
  }

  /** Moves each falling tree on by dt (s); one that has landed is left lying. */
  update(dt: number) {
    for (let k = this.falls.length - 1; k >= 0; k--) {
      const f = this.falls[k];
      f.t = Math.min(f.t + dt, FALL_S);
      const u = f.t / FALL_S,
        angle = FALL_RAD * u * u; // slow at first, then quicker, as a falling tree does
      // about the foot: there, turned, back
      _m.makeTranslation(f.foot.x, f.foot.y, f.foot.z)
        .multiply(_turn.makeRotationAxis(f.axis, angle))
        .multiply(_turn.makeTranslation(-f.foot.x, -f.foot.y, -f.foot.z))
        .multiply(f.base);
      const { crown, trunk, slot } = f.tree;
      crown.setMatrixAt(slot, _m);
      trunk.setMatrixAt(slot, _m);
      markRange(crown.instanceMatrix, f.range);
      markRange(trunk.instanceMatrix, f.range);
      if (f.t < FALL_S) continue;
      // measured again once it lies, tighter than the bounds grown for the fall
      crown.boundingSphere = null;
      trunk.boundingSphere = null;
      this.falls.splice(k, 1);
    }
  }
}
