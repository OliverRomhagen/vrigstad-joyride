// The gun you look at in the arena's setup screen, in 3D (or the shovel, in the Melee slot): lying side-on in a small box of the screen's, turning slowly,
// and turned round by dragging. A renderer of its own on the preview stage (preview-stage.ts), as the wiki's models have:
// the paused game draws its canvas once (loop.ts), and drawing the gun there would draw the whole world again every
// frame. Cel-shaded and inked as the game draws it, with the game's daytime lights. Browser only.
import * as THREE from 'three';
import { MODELLED_WEAPONS } from './gun-models';
import { INK_FLAG } from './ink-flag';
import { type LyingGun, lyingGun, lyingHeld } from './lying-gun';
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

/** The box's gun: what it shows, and its handle to stop. */
export interface GunPreview {
  /** Shows `item`'s gun (or the shovel) from its side, turning from there; returns whether it has a model to show (null shows none). */
  show(item: string | null): boolean;
  /** Stops drawing and gives up the renderer and its WebGL context. Call it when the box goes. */
  stop(): void;
}

/** How far a camera with a vertical field of view of `fovDeg`, at `aspect` (width / height), stands from a sphere of `radiusM` to fit it whole (m). */
export function fitDistance(radiusM: number, fovDeg: number, aspect: number): number {
  const halfV = THREE.MathUtils.degToRad(fovDeg) / 2,
    halfH = Math.atan(Math.tan(halfV) * aspect);
  return radiusM / Math.sin(Math.min(halfV, halfH));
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
