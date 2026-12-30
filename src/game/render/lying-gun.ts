// A gun's model (or the shovel's) lying side-on, for the pictures of it outside the game's own scene: the arena setup
// screen's turning gun (gun-preview.ts) and the HUD's weapon pictures (weapon-icons.ts). New meshes over the gun's shared
// geometry and materials, as GunsInHand.look makes them: the holders' own models are moved onto their arms, so none is
// borrowed. Nothing here is disposed, as the geometry is cached for the page's life.
import * as THREE from 'three';
import type { GunBuild } from '#game/sim/gun-builds';
import type { WeaponId } from '#game/sim/weapon-id';
import { glassMat, gunModel, MODELLED_WEAPONS } from './gun-models';
import { paintMat } from './models';
import { heldModel } from './pickup-props';

/** from the hand's frame (gun-models.ts: barrel down −y, top towards −z) to side-on: barrel +x (right), top +y, its +x side facing the camera */
const SIDE_ON = new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0, 0, 0, 1);
/**
 * from a held item's frame (pickup-props.ts: along −z from the grip, a shovel's blade flat, thin in y) to face-on: the
 * shaft along +x (the blade right), the blade's face (+y) towards the camera, so its edge doesn't turn to you
 */
const FACE_ON = new THREE.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);

/** A gun's meshes (or the shovel's), centred on its bounding sphere, and the sphere's radius (m). */
export interface LyingGun {
  readonly model: THREE.Object3D;
  readonly radiusM: number;
}

/** `item`'s gun as `build` (its default build when left out) lying side-on, its barrel to the right; null for a weapon with no model. */
export function lyingGun(item: string, build?: GunBuild): LyingGun | null {
  if (!MODELLED_WEAPONS.includes(item as WeaponId)) return null;
  const made = gunModel(item as WeaponId, build);
  if (!made) return null;
  const model = new THREE.Group();
  model.quaternion.setFromRotationMatrix(SIDE_ON);
  model.add(new THREE.Mesh(made.paint, paintMat));
  if (made.glass) model.add(new THREE.Mesh(made.glass, glassMat));
  if (!made.paint.boundingSphere) made.paint.computeBoundingSphere();
  const sphere = made.paint.boundingSphere as THREE.Sphere;
  model.position.copy(sphere.center).applyQuaternion(model.quaternion).negate(); // the sphere's middle on the turntable's axis
  return { model, radiusM: sphere.radius };
}

/**
 * An item with a model of its own that isn't a gun (the shovel): the one your hands and the arena's rack hold, face-on,
 * its grip to the left; null for one with none.
 */
export function lyingHeld(item: string): LyingGun | null {
  const held = heldModel(item);
  if (!held) return null;
  if (!held.geo.boundingSphere) held.geo.computeBoundingSphere();
  const sphere = held.geo.boundingSphere as THREE.Sphere,
    model = new THREE.Mesh(held.geo, paintMat);
  model.quaternion.setFromRotationMatrix(FACE_ON);
  model.position.copy(sphere.center).applyQuaternion(model.quaternion).negate(); // the sphere's middle on the turntable's axis
  return { model, radiusM: sphere.radius };
}
