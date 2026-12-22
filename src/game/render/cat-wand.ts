// The cat wand (#1892), while you play with your cat (cat-wand.ts): a stick in your right hand, a string from its tip,
// and a feather on the ground where the game says it lies. Rendering only: reads the feather, writes no rules.
import * as THREE from 'three';
import { boxGeo, paintMat } from './models';

const HAND_Y = -0.66, // the hand, from the shoulder along the arm (the arm's own units, as player-pose.ts's finger)
  STICK_M = 0.6, // the stick, on along the arm from the hand
  STRING_M = 0.02, // how thick the string is drawn: thicker than a real one, to be seen from the camera
  FEATHER_Y_M = 0.05; // the feather's middle above the ground

type Point = { x: number; z: number };

const _tip = new THREE.Vector3(),
  _toy = new THREE.Vector3();

/** The wand's meshes: the stick, held in the hand, and the string and feather, in the scene. */
export class CatWandMeshes {
  private readonly stick: THREE.Mesh;
  private readonly string: THREE.Mesh;
  private readonly feather: THREE.Mesh;

  /** `hand` is the right arm: the stick goes on in its hand. */
  constructor(scene: THREE.Scene, hand: THREE.Object3D) {
    this.stick = new THREE.Mesh(
      boxGeo([
        [0.045, STICK_M, 0.045, 0, HAND_Y - STICK_M / 2, 0, '#8a5a2b'],
        [0.07, 0.06, 0.07, 0, HAND_Y - 0.02, 0, '#d8442e'], // the grip
      ]),
      paintMat,
    );
    // the string is a box a metre long, laid and stretched from the tip to the feather each frame
    this.string = new THREE.Mesh(boxGeo([[STRING_M, STRING_M, 1, 0, 0, 0.5, '#2b2620']]), paintMat);
    this.feather = new THREE.Mesh(
      boxGeo([
        // a toy's size, not a real feather's: it has to read at the camera's distance
        [0.09, 0.09, 0.09, 0, 0, 0, '#f2c230'], // the knot
        [0.08, 0.05, 0.3, -0.03, 0.02, 0.17, '#e8506a'], // two feathers, splayed
        [0.08, 0.05, 0.26, 0.06, 0.02, 0.15, '#4fa3d9'],
      ]),
      paintMat,
    );
    this.stick.visible = this.string.visible = this.feather.visible = false;
    hand.add(this.stick);
    scene.add(this.string, this.feather);
  }

  /**
   * Each frame: the feather on the ground (`groundAt`), `alpha` of the way from where it `was` a step ago to where it is
   * now (its `toy`), as the player and the cats are drawn between steps; or the wand put away when `w` is null. In first
   * person your arm isn't drawn, so neither is the string from its hand: only the feather.
   */
  draw(
    w: { readonly toy: Point; readonly was: Point } | null,
    alpha: number,
    groundAt: (x: number, z: number) => number,
    firstPerson: boolean,
  ) {
    const { stick, string, feather } = this;
    stick.visible = feather.visible = w !== null;
    string.visible = w !== null && !firstPerson;
    if (!w) return;
    const x = w.was.x + (w.toy.x - w.was.x) * alpha,
      z = w.was.z + (w.toy.z - w.was.z) * alpha;
    stick.updateWorldMatrix(true, false);
    stick.localToWorld(_tip.set(0, HAND_Y - STICK_M, 0));
    _toy.set(x, groundAt(x, z) + FEATHER_Y_M, z);
    feather.position.copy(_toy);
    feather.rotation.y = Math.atan2(_toy.x - _tip.x, _toy.z - _tip.z); // trailing away from you
    string.position.copy(_tip);
    string.lookAt(_toy); // its +z, along which it is a metre long, toward the feather
    string.scale.set(1, 1, _tip.distanceTo(_toy));
  }
}
