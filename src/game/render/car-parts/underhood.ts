// The light under the hood (#465): a blue additive glow on the ground under the front of the car, placed from the model's own box
// (no per-model anchors yet). Hung on the model's root so it follows the body; never in the shadow pass.
import * as THREE from 'three';
import { glowDot } from '#game/render/car-glow';
import { col } from '#world/three-legacy';
import type { PartDrawer, PartTarget } from './index';

const GLOW_NAME = 'underhood_glow';
const GLOW_COLOUR = 0x2a8cff;
const GLOW_FRONT_SHARE = 0.27; // how far back from the nose the glow's middle sits, of the car's length
const GLOW_WIDTH_SHARE = 0.85; // of the car's width
const GLOW_LENGTH_SHARE = 0.4; // of the car's length
const GLOW_LIFT_M = 0.04; // above the lowest point, so the road doesn't swallow it
const GLOW_OPACITY = 0.85;

const _box = new THREE.Box3(),
  _part = new THREE.Box3(),
  _size = new THREE.Vector3(),
  _to = new THREE.Matrix4(),
  _m = new THREE.Matrix4();
let _dot: THREE.CanvasTexture | null = null;
let _plane: THREE.PlaneGeometry | null = null; // one unit quad, flat on the ground, that every car's glow shares and sizes with its scale: never disposed

/** The model's box in its own frame (m), whatever it hangs under and however it is turned: each mesh's own box, carried into the
 * root's frame. (Box3.setFromObject measures along the world's axes, which on the turning garage floor is a bigger, shifted box.) */
function localBox(root: THREE.Object3D) {
  root.updateWorldMatrix(true, true);
  _to.copy(root.matrixWorld).invert();
  _box.makeEmpty();
  root.traverse(node => {
    if (!(node instanceof THREE.Mesh) || node.name === GLOW_NAME) return;
    if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
    _part.copy(node.geometry.boundingBox!).applyMatrix4(_m.multiplyMatrices(_to, node.matrixWorld));
    _box.union(_part);
  });
  return _box;
}

export const UNDERHOOD_DRAWER: PartDrawer = {
  apply({ root, materials }: PartTarget, id) {
    const old = root.getObjectByName(GLOW_NAME) as THREE.Mesh | undefined;
    if (old) {
      root.remove(old);
      materials.delete(old.material as THREE.Material);
      (old.material as THREE.Material).dispose();
    }
    if (!id) return;
    const box = localBox(root);
    box.getSize(_size);
    _dot ??= glowDot(document);
    _plane ??= new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      map: _dot,
      color: col(GLOW_COLOUR),
      transparent: true,
      opacity: GLOW_OPACITY,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
      fog: false, // additive: in fog it would add the fog's colour, a pale smear (as car-beams.ts)
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    });
    const glow = new THREE.Mesh(_plane, mat);
    glow.scale.set(_size.x * GLOW_WIDTH_SHARE, 1, _size.z * GLOW_LENGTH_SHARE);
    glow.name = GLOW_NAME;
    glow.castShadow = false;
    glow.receiveShadow = false;
    glow.renderOrder = 4; // over the blob shadow
    // the nose is local -z, as the drift effects have it
    glow.position.set((box.min.x + box.max.x) / 2, box.min.y + GLOW_LIFT_M, box.min.z + _size.z * GLOW_FRONT_SHARE);
    materials.add(mat);
    root.add(glow);
  },
};
