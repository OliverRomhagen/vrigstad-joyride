// What addTrees (world-meshes.ts) draws of each forest and street tree, for the trunks
// (tree-trunks.ts) to collide with and the falls (tree-falls.ts) to tip over. Its own module, so drawing the trees
// doesn't import the falls.
import type * as THREE from 'three';

/** the forests' and streets' trees stand this far down in the ground, so none floats on a slope (m) */
export const TREE_SUNK_M = 0.3;

/** One drawn tree: its crown's and trunk's instanced meshes, its slot in both, and its trunk's radius at the foot (m). */
export interface DrawnTree {
  crown: THREE.InstancedMesh;
  trunk: THREE.InstancedMesh;
  slot: number;
  trunkR: number;
}
