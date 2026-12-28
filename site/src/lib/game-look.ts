// The game's look for the wiki's 3D scenes: its daytime lights (src/game/render/stage.ts), and a small scene around one
// model on a patch of grass that turns slowly, on the stage every scene of the wiki's stands on (render/preview-stage.ts).
// Browser only: import it on demand, from an attachment.
import * as THREE from 'three';
import { Stage } from '#game/render/preview-stage';
import { gameLights, SUN_DIR } from '#game/render/stage';
// importing three-legacy turns colour management off, as the game's colours expect
import { col } from '#world/three-legacy';

/** The game's daytime lights (render/stage.ts), the sun from the game's direction, its shadow covering `reach` m around `at`. */
export function addGameLights(scene: THREE.Scene, at: THREE.Vector3Like, reach: number) {
  const { hemi, sun } = gameLights(reach);
  scene.add(hemi);
  sun.target.position.set(at.x, at.y, at.z);
  sun.position
    .copy(SUN_DIR)
    .multiplyScalar(reach * 3)
    .add(sun.target.position);
  // gameLights sizes the shadow's box and its offset to `reach`: the game's offset would lift a cat off its shadow here
  Object.assign(sun.shadow.camera, { near: 0.5, far: reach * 6 });
  scene.add(sun, sun.target);
}

/** The grass the wiki's scenes stand on: sRGB, as the game's colours. */
export const GRASS = 0x6b7a48;

const TURN_RAD_S = 0.35; // the model turns slowly, so you see it from all sides without dragging
const PERSON_M = 1.83; // Plåt-Pelle's height, to the top of his cap: the camera's numbers below are set for him
const LENGTH_TO_HEIGHT = 1.4; // a long animal is framed as a person this many times its length would be

/** Starts the scene in `host` and returns what stops it. The camera frames the model, facing −z, by its height. */
export function startPreview(host: HTMLElement, model: THREE.Object3D): () => void {
  const turntable = new THREE.Group();
  turntable.add(model);
  // the model's own body, measured and casting the shadow: not its soft blob shadow, a see-through plane that would cast a
  // hard square of its own and add its width to the model's
  const body = new THREE.Box3();
  model.updateMatrixWorld(true);
  const part = new THREE.Box3();
  model.traverse(o => {
    if (!(o instanceof THREE.Mesh) || (o.material as THREE.Material).transparent) return;
    o.castShadow = true;
    // the mesh's own geometry: expandByObject would take in its children too, and the cat's shadow is a child of its body
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    body.union(part.copy(o.geometry.boundingBox as THREE.Box3).applyMatrix4(o.matrixWorld));
  });

  // Plåt-Pelle fills the frame at these numbers; anything else gets them scaled by its size: by its height, or by its length
  // for an animal that is longer than it is tall (a cat), so that it fills about as much of a phone's wider frame as a person
  const size = body.getSize(new THREE.Vector3());
  const k = Math.max(size.y, LENGTH_TO_HEIGHT * Math.max(size.x, size.z)) / PERSON_M || 1;
  const stage = new Stage(host, { fov: 35, near: 0.1 * k, far: 50 });
  const { scene, camera, controls } = stage;
  addGameLights(scene, { x: 0, y: 0, z: 0 }, 3);

  const grassGeo = new THREE.CircleGeometry(3, 40);
  const grassMat = new THREE.MeshLambertMaterial({ color: col(GRASS) });
  const grass = new THREE.Mesh(grassGeo, grassMat);
  grass.rotation.x = -Math.PI / 2;
  grass.receiveShadow = true;
  scene.add(grass, turntable);

  camera.position.set(1.4 * k, 1.5 * k, -3.6 * k); // in front, a little to one side, at eye height
  controls.target.set(0, (0.95 / PERSON_M) * size.y, 0); // Plåt-Pelle's chest, at 0.95 m; the same share of a cat's height
  controls.minDistance = 1.6 * k;
  controls.maxDistance = 7 * k;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.update();
  if (stage.coarse) {
    // the model sits in the page's text on a phone: a finger moving up or down scrolls the page, as anywhere else on it, and
    // one moving sideways turns the model. So it turns round only, at the height the camera starts from, and doesn't zoom.
    stage.renderer.domElement.style.touchAction = 'pan-y';
    controls.minPolarAngle = controls.maxPolarAngle = controls.getPolarAngle();
    controls.enableZoom = false;
  }

  stage.frame = dt => {
    if (!stage.still && !stage.hasDragged) turntable.rotation.y += TURN_RAD_S * dt;
  };
  stage.start();

  return () => {
    stage.dispose();
    grassGeo.dispose();
    grassMat.dispose();
    // the model's materials are the game's shared ones, so they stay. Its geometry is shared and cached (the cast's, the
    // cat's) or made for this preview (npc-models.ts' box models, Bulten's): either way nothing to dispose here, as the
    // renderer's dispose and its lost context free what it uploaded
  };
}
