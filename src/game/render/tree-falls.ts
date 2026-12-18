// Trees a car snaps (lab tree-trunks) tip over the way it went, about where they meet the ground, faster as they go,
// and stay down. Only reads which trees fell: the snap itself is the sim's (src/game/sim/tree-snapping.ts). A forest or
// street tree (drawn-trees.ts) and a young town or bank tree (VegetationRenderer.partsOf) are both a FallTarget.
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

/** A tree that can fall: where it is drawn, and how far its matrix stands below where it meets the ground (m). */
export interface FallTarget {
  /** the instanced meshes that draw it, all with it at `slot`; the first holds its matrix as it stands */
  meshes: readonly THREE.InstancedMesh[];
  slot: number;
  sunkM: number;
  /** its vertices baked into a merged mesh, drawn far off: laid down at once, as nobody near sees that copy fall */
  baked?: { mesh: THREE.Mesh; start: number; count: number };
}

/** A forest or street tree as a FallTarget. */
export const drawnTreeFall = (tree: DrawnTree): FallTarget => ({
  meshes: [tree.crown, tree.trunk],
  slot: tree.slot,
  sunkM: TREE_SUNK_M,
});

interface Fall {
  target: FallTarget;
  /** the tree's matrix as it stood */
  base: THREE.Matrix4;
  /** where it meets the ground, which it turns about: above its sunk foot, or the trunk falls into the ground */
  foot: THREE.Vector3;
  /** the axis it turns about: across the way it falls */
  axis: THREE.Vector3;
  /**
   * its slot in each mesh's instance buffer, so only its 64 bytes go to the GPU each frame, not its whole cell's: one
   * object per mesh, as a renderer may merge a range into its neighbour's in place
   */
  ranges: { start: number; count: number }[];
  t: number;
}

const _turn = new THREE.Matrix4(),
  _m = new THREE.Matrix4(),
  _n = new THREE.Matrix3(),
  _v = new THREE.Vector3(),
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

/** Sets `out` to the turn by `angle` about `axis` through `foot`: there, turned, back. */
const turnAbout = (out: THREE.Matrix4, foot: THREE.Vector3, axis: THREE.Vector3, angle: number) =>
  out
    .makeTranslation(foot.x, foot.y, foot.z)
    .multiply(_turn.makeRotationAxis(axis, angle))
    .multiply(_turn.makeTranslation(-foot.x, -foot.y, -foot.z));

/** Lays a baked copy down at once: its vertices turned by `turn`, its normals by its rotation, and only they uploaded. */
function layBaked(baked: NonNullable<FallTarget['baked']>, turn: THREE.Matrix4) {
  const g = baked.mesh.geometry,
    pos = g.getAttribute('position') as THREE.BufferAttribute,
    nor = g.getAttribute('normal') as THREE.BufferAttribute;
  _n.setFromMatrix4(turn); // a rigid turn: its own 3×3 turns the normals
  for (let v = baked.start; v < baked.start + baked.count; v++) {
    _v.fromBufferAttribute(pos, v).applyMatrix4(turn);
    pos.setXYZ(v, _v.x, _v.y, _v.z);
    _v.fromBufferAttribute(nor, v).applyMatrix3(_n);
    nor.setXYZ(v, _v.x, _v.y, _v.z);
  }
  for (const a of [pos, nor]) {
    a.addUpdateRange(baked.start * 3, baked.count * 3);
    a.needsUpdate = true;
  }
  g.computeBoundingSphere(); // once, the chunk's far mesh culled by it
}

export class TreeFalls {
  private readonly falls: Fall[] = [];

  /** `targetOf` gives the tree each trunk index draws, or null for one that can't fall. */
  constructor(private readonly targetOf: (i: number) => FallTarget | null) {}

  /** Starts tree i falling along (dx, dz), a unit vector on the ground. */
  topple(i: number, dx: number, dz: number) {
    const target = this.targetOf(i);
    if (!target) return;
    const base = new THREE.Matrix4();
    target.meshes[0].getMatrixAt(target.slot, base);
    const foot = new THREE.Vector3().setFromMatrixPosition(base);
    foot.y += target.sunkM;
    // its cell is culled by bounds measured with it standing: grown now, or a tree near the edge vanishes as it falls
    for (const mesh of target.meshes) holdFall(mesh, foot, base);
    // turning up (y) towards (dx, 0, dz) is a turn about y × d = (dz, 0, -dx)
    const axis = new THREE.Vector3(dz, 0, -dx).normalize();
    if (target.baked) layBaked(target.baked, turnAbout(_m, foot, axis, FALL_RAD));
    this.falls.push({
      target,
      base,
      foot,
      axis,
      ranges: target.meshes.map(() => ({ start: target.slot * MATRIX_FLOATS, count: MATRIX_FLOATS })),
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
      turnAbout(_m, f.foot, f.axis, angle).multiply(f.base);
      const { meshes, slot } = f.target;
      for (let j = 0; j < meshes.length; j++) {
        meshes[j].setMatrixAt(slot, _m);
        markRange(meshes[j].instanceMatrix, f.ranges[j]);
      }
      if (f.t < FALL_S) continue;
      // measured again once it lies, tighter than the bounds grown for the fall
      for (const mesh of meshes) mesh.boundingSphere = null;
      this.falls.splice(k, 1);
    }
  }
}
