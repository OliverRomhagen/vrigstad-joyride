// The gun you look at in the arena's setup screen, in 3D (or the shovel, in the Melee slot): lying side-on in a small box of the screen's, turning slowly,
// and turned round by dragging. A renderer of its own on the preview stage (preview-stage.ts), as the wiki's models have:
// the paused game draws its canvas once (loop.ts), and drawing the gun there would draw the whole world again every
// frame. Cel-shaded and inked as the game draws it, with the game's daytime lights. Browser only.
import * as THREE from 'three';
import type { GunBuild } from '#game/sim/gun-builds';
import type { WeaponId } from '#game/sim/weapon-id';
import { glassMat, gunModel, MODELLED_WEAPONS } from './gun-models';
import { INK_FLAG } from './ink-flag';
import { paintMat } from './models';
import { heldModel } from './pickup-props';
import { Stage } from './preview-stage';
import { gameLights, SUN_DIR } from './stage';
import { ToonStyle } from './toon-style';

const TURN_RAD_S = 0.35; // the gun turns slowly, so you see it from all sides without dragging: as the wiki's models do
const FOV_DEG = 30; // narrow, so a long gun's near end doesn't loom over its far one
const PITCH_RAD = 0.22; // the camera looks down on the gun a little, so its top shows
/** the gun's bounding sphere times this fills the frame: a little room round it, whichever way it has turned */
const FILL = 1.05;
const NEAR_M = 0.02,
  FAR_M = 20;
/** from the hand's frame (gun-models.ts: barrel down −y, top towards −z) to side-on: barrel +x (right), top +y, its +x side facing the camera */
const SIDE_ON = new THREE.Matrix4().set(0, -1, 0, 0, 0, 0, -1, 0, 1, 0, 0, 0, 0, 0, 0, 1);
/**
 * from a held item's frame (pickup-props.ts: along −z from the grip, a shovel's blade flat, thin in y) to face-on: the
 * shaft along +x (the blade right), the blade's face (+y) towards the camera, so its edge doesn't turn to you
 */
const FACE_ON = new THREE.Matrix4().set(0, 0, -1, 0, -1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1);

/** The box's gun: what it shows, and its handle to stop. */
export interface GunPreview {
  /** Shows `item`'s gun (or the shovel) from its side, turning from there; returns whether it has a model to show (null shows none). */
  show(item: string | null): boolean;
  /** Stops drawing and gives up the renderer and its WebGL context. Call it when the box goes. */
  stop(): void;
}

/** A gun's meshes (or the shovel's), centred on its bounding sphere, and the sphere's radius (m). */
export interface LyingGun {
  readonly model: THREE.Object3D;
  readonly radiusM: number;
}

/** How far a camera with a vertical field of view of `fovDeg`, at `aspect` (width / height), stands from a sphere of `radiusM` to fit it whole (m). */
export function fitDistance(radiusM: number, fovDeg: number, aspect: number): number {
  const halfV = THREE.MathUtils.degToRad(fovDeg) / 2,
    halfH = Math.atan(Math.tan(halfV) * aspect);
  return radiusM / Math.sin(Math.min(halfV, halfH));
}

/**
 * A gun's meshes as `build` (its default when left out), side-on and centred on its bounding sphere, or null for an item
 * that isn't a modelled gun: new meshes over the gun's shared geometry and materials, as GunsInHand.look makes them, as
 * the holders' own models are moved onto their arms, so none is borrowed. Nothing here is disposed, as the geometry is cached for the page's life. A gun lying
 * as a drop (drop-props.ts) is one too.
 */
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

// an item with a model of its own that isn't a gun (the shovel): the one your hands and the arena's rack hold, face-on,
// its grip to the left. Its geometry is shared with them and cached for the page's life, so it isn't disposed either
function lyingHeld(item: string): LyingGun | null {
  const held = heldModel(item);
  if (!held) return null;
  if (!held.geo.boundingSphere) held.geo.computeBoundingSphere();
  const sphere = held.geo.boundingSphere as THREE.Sphere,
    model = new THREE.Mesh(held.geo, paintMat);
  model.quaternion.setFromRotationMatrix(FACE_ON);
  model.position.copy(sphere.center).applyQuaternion(model.quaternion).negate(); // the sphere's middle on the turntable's axis
  return { model, radiusM: sphere.radius };
}

/**
 * Starts the gun's box in `host`, empty until `show`. Its canvas follows `host`'s size. It draws only while the gun turns
 * or you drag it: for someone who asked for less motion, one still frame per gun.
 */
export function startGunPreview(host: HTMLElement): GunPreview {
  const stage = new Stage(host, { fov: FOV_DEG, near: NEAR_M, far: FAR_M });
  const { scene, camera, controls, renderer } = stage;
  const toon = new ToonStyle(renderer, { coarse: stage.coarse });
  const { hemi, sun } = gameLights(1);
  sun.castShadow = false; // nothing for its shadow to fall on
  sun.position.copy(SUN_DIR); // from in front of the gun, up and to the left, as the camera starts
  scene.add(hemi, sun, sun.target);
  const turntable = new THREE.Group();
  turntable.userData[INK_FLAG] = true;
  scene.add(turntable);
  controls.enableZoom = false; // the gun fills the box as it is; a wheel scrolls the screen
  // a drag only turns the gun, at the pitch it starts at, so an upright swipe scrolls the screen: OrbitControls writes
  // touch-action none on the canvas itself, which a stylesheet can't undo
  controls.minPolarAngle = controls.maxPolarAngle = Math.PI / 2 - PITCH_RAD;
  renderer.domElement.style.touchAction = 'pan-y';
  controls.target.set(0, 0, 0);
  const startCamera = () => camera.position.set(0, Math.sin(PITCH_RAD), Math.cos(PITCH_RAD)); // a unit away: fitCamera sets the distance
  startCamera();

  const guns = new Map<string, LyingGun | null>(); // by rack item, made on the first show
  const gunFor = (item: string) => {
    let gun = guns.get(item);
    if (gun === undefined) {
      gun = lyingGun(item) ?? lyingHeld(item);
      guns.set(item, gun);
    }
    return gun;
  };
  let shownItem: string | null = null,
    shown: LyingGun | null = null,
    redraw = true;

  const fitCamera = () => {
    if (!shown) return;
    const distance = fitDistance(shown.radiusM * FILL, FOV_DEG, camera.aspect);
    camera.position.setLength(distance);
  };
  stage.resized = fitCamera;
  stage.draw = () => toon.render(scene, camera);
  stage.frame = dt => {
    if (!shown || stage.still || stage.dragging || stage.hasDragged) return;
    turntable.rotation.y += TURN_RAD_S * dt;
    redraw = true;
  };
  stage.changed = () => {
    const was = redraw;
    redraw = false;
    return was;
  };

  // the toon style's shaders and the ink's, built now with a gun in the box, so the first one shown doesn't stop a frame
  const first = MODELLED_WEAPONS[0];
  const warm = first ? gunFor(first) : null;
  if (warm) {
    turntable.add(warm.model);
    toon.render(scene, camera);
    turntable.remove(warm.model);
  }
  stage.start();

  return {
    show(item) {
      if (item === shownItem) return shown !== null;
      if (shown) turntable.remove(shown.model);
      shownItem = item;
      shown = item === null ? null : gunFor(item);
      redraw = true;
      if (!shown) return false;
      turntable.add(shown.model);
      turntable.rotation.y = 0;
      stage.hasDragged = false; // a new gun turns again, from its side
      startCamera();
      fitCamera();
      controls.update();
      return true;
    },
    stop() {
      toon.dispose(); // first: its listeners on the shared gun materials and geometry would keep it alive
      stage.dispose();
    },
  };
}
