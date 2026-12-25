// The stage: the renderer's settings, and the scene with its fog, lights, sky and camera.
// Moved from src/game/main.ts (#177); main.ts makes the renderer, since it shows the fail screen when WebGL is missing, and passes it in.
import * as THREE from 'three';
import { parseCloudConfig } from '#world/clouds';
import { col, LEGACY_LIGHT, srgb } from '#world/three-legacy';
import { Sky } from './sky';
import {
  SHADOW_BIAS,
  SHADOW_BOX_M,
  SHADOW_FAR_M,
  SHADOW_MAP_TEXELS,
  SHADOW_NEAR_M,
  SHADOW_NORMAL_BIAS_M,
} from './sun-shadow';

// filmic tone mapping on an sRGB pipeline: colours below are written in sRGB and converted to linear with col()
// three applies fog after the output colour space conversion, so the fog, clear and sky colours stay in sRGB
const HORIZON = 0xd6e4e6,
  FOG_PER_M = 0.0007; // FogExp2 density: about 40% haze at 1 km
/** Half the width of the box the game's sun shadow covers, around the player (m). */
const GAME_SHADOW_M = SHADOW_BOX_M / 2;
export const SUN_DIR = new THREE.Vector3(-0.55, 0.75, 0.37).normalize();
/** The camera's field of view on foot and at rest (degrees); the car camera widens it with speed (camera-rig.ts). */
export const CAMERA_FOV_DEG = 58;
// sky: a gradient dome with the sun's glow and drifting fair-weather clouds (src/game/render/sky.ts); it follows the camera
// and fades into the fog at the horizon. ?clouds=clear|scattered|partly|mostly|off, cloudSeed, wind=from°,m/s (see clouds.ts)

// ?dpr= (dev mode): the range a forced pixel ratio is kept in. Below 0.5 nothing can be read; above 4 a phone's canvas
// passes the size its browser will make
const PIXEL_RATIO_MIN = 0.5,
  PIXEL_RATIO_MAX = 4;

/** The pixel ratio `?dpr=<number>` asks for, kept within 0.5 to 4; null for a value that isn't a number above 0. */
export function pixelRatioParam(raw: string): number | null {
  const ratio = Number(raw);
  if (!raw.trim() || !Number.isFinite(ratio) || ratio <= 0) return null;
  return Math.min(PIXEL_RATIO_MAX, Math.max(PIXEL_RATIO_MIN, ratio));
}

/** Highest pixel ratio the game draws at with a mouse: a 3× screen gets 2×, which costs less and looks the same. */
const MAX_PIXEL_RATIO = 2;
/** Highest pixel ratio on a touch screen, whose GPU is a phone's. */
const MAX_TOUCH_PIXEL_RATIO = 1.5;
/**
 * Multisample antialiasing only below this pixel ratio: at 2× the extra pixels already hide the jaggies, and MSAA there
 * was most of a WebGL frame (at Torget on a Mac, a typical frame 17.8 ms with it, 10.7 ms without).
 */
const MSAA_BELOW_PIXEL_RATIO = 2;

/** The pixel ratio the game draws at, from the screen's and whether the pointer is coarse (touch). */
export function pixelRatio(coarse: boolean, screenRatio: number) {
  return Math.min(screenRatio || 1, coarse ? MAX_TOUCH_PIXEL_RATIO : MAX_PIXEL_RATIO);
}

/** Whether a renderer drawing at `ratio` (from pixelRatio) asks for multisample antialiasing, which is fixed when its context is made. */
export function wantsMsaa(ratio: number) {
  return ratio < MSAA_BELOW_PIXEL_RATIO;
}

/**
 * Sets up the renderer: pixel ratio, shadows, colour space and tone mapping. `ratio` is pixelRatio's, or one `?dpr=`
 * forces; the caller decides antialiasing from the same number when it makes the renderer (wantsMsaa).
 */
export function setUpRenderer(renderer: THREE.WebGLRenderer, ratio: number) {
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
}

/**
 * The game's lights: the sky's and the ground's, and the sun, casting a shadow over a box `shadowHalfM` metres either side of
 * where the sun points. Where the sun stands, and the depth of its shadow (`sun.shadow.camera`'s near and far), are the
 * caller's: the game's follows the player, the wiki's frames one scene. The caller adds `sun.target` to the scene with the
 * sun, or the target's position is never applied and the shadow misses what it should cover.
 */
export function gameLights(shadowHalfM: number) {
  const hemi = new THREE.HemisphereLight(0xffffff, col(0x9aa58a), 0.62 * LEGACY_LIGHT);
  const sun = new THREE.DirectionalLight(col(0xfff4dd), 0.95 * LEGACY_LIGHT); // intensity: the time of day's (Daylight.sunIntensity), times the clouds' sunFactor
  sun.castShadow = true;
  sun.shadow.mapSize.set(SHADOW_MAP_TEXELS, SHADOW_MAP_TEXELS);
  Object.assign(sun.shadow.camera, { left: -shadowHalfM, right: shadowHalfM, top: shadowHalfM, bottom: -shadowHalfM });
  sun.shadow.bias = -0.0006;
  // m: half a texel of the shadow box, so a smaller box gets a smaller bias and shadows stay on the feet. The game sets its
  // own, with the depth of its box (buildStage)
  sun.shadow.normalBias = shadowHalfM / SHADOW_MAP_TEXELS;
  sun.shadow.radius = 1.25; // texels the edge is blurred over: three's 1 shows the map's steps (about 7 cm in the game); 1.5 and up fade thin shadows (a lamp post's, the player's at dusk) and leave a dotted grain. Free: three takes the same five samples, spread wider
  return { hemi, sun };
}

/** The scene with its fog, lights and sky dome, and the camera; `search` is the page's query string, for the clouds. The sky draws the night's stars and moon (#1677). The time of day (render/daylight.ts) drives the lights, the sky and the fog. */
export function buildStage(coarse: boolean, search: string) {
  const scene = new THREE.Scene();
  // the scene never moves: left on, its own matrix counts as changed every frame, and three then works out the world
  // matrix of every object under it, the thousands of hidden tree chunks included, where only what moved needs it.
  // So a mesh that turns matrixAutoUpdate off calls updateMatrix() once it is placed, or it is drawn where it was made
  scene.matrixAutoUpdate = false;
  scene.background = srgb(HORIZON);
  scene.fog = new THREE.FogExp2(HORIZON, FOG_PER_M);
  const camera = new THREE.PerspectiveCamera(CAMERA_FOV_DEG, 1, 0.8, 4200);
  const { hemi, sun } = gameLights(GAME_SHADOW_M);
  scene.add(hemi);
  const skyDome = new Sky({
    top: 0x5f97c9,
    horizon: HORIZON,
    sunColour: 0xfff1d0,
    sunDir: SUN_DIR,
    clouds: parseCloudConfig(new URLSearchParams(search), coarse),
    night: true,
  });
  const dome = skyDome.mesh;
  scene.add(dome);
  // the box's depth and the biases that go with it (render/sun-shadow.ts); set before the first frame, as three applies
  // the shadow camera's box only when it makes the shadow map
  Object.assign(sun.shadow.camera, { near: SHADOW_NEAR_M, far: SHADOW_FAR_M });
  Object.assign(sun.shadow, { bias: SHADOW_BIAS, normalBias: SHADOW_NORMAL_BIAS_M });
  scene.add(sun, sun.target);
  return { scene, camera, hemi, sun, skyDome };
}
