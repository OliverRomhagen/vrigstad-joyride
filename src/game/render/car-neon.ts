// Plåt-Pelle's neon (#455): the colour a car wearing it throws on the road under and round itself. Like the lamps' beams (car-beams.ts) it is
// a decal on the ground, not a light, so no material recompiles and a phone pays one draw call for every car in view: one additive mesh,
// a strip per car with each corner on the ground under it. Looks only; the model has nothing of it (render/car-parts/neon.ts). It
// shows brighter in the dark and only faintly by day, and in the garage the car on the lift lights the showroom's floor.
import * as THREE from 'three';
import { wrecked } from '#game/health';
import { PART_SLOTS } from '#game/sim/car-part-types';
import { NEON_IDS } from '#game/sim/parts/neon';
import { clamp } from '#world/math';
import { col } from '#world/three-legacy';
import { SHOWROOM_LAYER } from './camera-rig';
import { StripBatch } from './car-beams';
import type { RenderedCar } from './car-meshes';
import { drawnHeading } from './smoothing';

/** at most this many cars glow at once, preallocated (the lamps' glow has a budget of 64 cars; few will fit neon) */
export const NEON_MAX = 32;
/** how far the pool reaches past the car's body on every side (m) */
const MARGIN_M = 1.1;
/** cars further than this from the camera's focus (m) glow no road; the pool fades out towards it */
const NEON_RANGE_M = 120;
/** a car in the air throws a pool that weakens and spreads as it rises: gone this high up (m), and this much wider on every side per metre */
const GONE_AT_M = 2,
  SPREAD_PER_M = 0.5;
/** strength = BASE + dark * NIGHT_GAIN: faint enough by day that the asphalt stays asphalt, and short of full in the dark, where a playtest found it too strong */
const BASE_STRENGTH = 0.15,
  NIGHT_GAIN = 0.55;
/** the garage's room is lit by lamps, not by the day, so its floor shows the glow as at night (0 to 1, as lightLevel's dark) */
const SHOWROOM_DARK = 0.85;
/** a subtle breathing of the glow when the player allows motion: the share it swings either way, and its period (s) */
const PULSE_SHARE = 0.08,
  PULSE_PERIOD_S = 3.2;
/** a pool is cut into this many rows along the car and columns across it, so each corner lies on the ground under it */
const POOL_ROWS = 3,
  POOL_COLS = 4;

/** The glow's colours by option id, sRGB as painted (col() makes them linear; the vertex colours are drawn as given, toneMapped off). */
const NEON_COLOURS: Readonly<Record<string, THREE.Color>> = {
  [NEON_IDS.BLUE]: col(0x2a6dff),
  [NEON_IDS.PINK]: col(0xff2fa6),
  [NEON_IDS.GREEN]: col(0x2cff5a),
};

/** The colour a neon option throws, or undefined for a car with none (or an id this build doesn't know). */
export const neonColour = (id: string | undefined) => (id === undefined ? undefined : NEON_COLOURS[id]);

/** How strong the pool is, 0 to 1: faint by day (`dark` 0), strongest in the dark (1). */
export const neonStrength = (dark: number) => BASE_STRENGTH + clamp(dark, 0, 1) * NIGHT_GAIN;

/** The pool's breathing as a factor round 1; steady (exactly 1) for someone who asked for less motion. */
export const neonPulse = (timeS: number, calm: boolean) =>
  calm ? 1 : 1 + PULSE_SHARE * Math.sin((timeS / PULSE_PERIOD_S) * Math.PI * 2);

/** A soft rounded-rectangle glow, full in the middle and fading to nothing at the edge, drawn once on a canvas. The caller disposes it. */
function poolTexture(doc: Pick<Document, 'createElement'>) {
  const cv = doc.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  if (x) {
    const img = x.createImageData(64, 64);
    for (let j = 0; j < 64; j++)
      for (let i = 0; i < 64; i++) {
        const u = (i / 63) * 2 - 1,
          v = (j / 63) * 2 - 1,
          edge = (u ** 4 + v ** 4) ** 0.25, // a rounded square: 0 in the middle, 1 on the middle of a side
          fade = clamp((1 - edge) / 0.6, 0, 1);
        img.data.set([255, 255, 255, fade * fade * 255], (j * 64 + i) * 4);
      }
    x.putImageData(img, 0, 0);
  }
  return new THREE.CanvasTexture(cv);
}

export interface CarNeonDeps {
  scene: THREE.Scene;
  /** for the pool's soft shape, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  groundAt(x: number, z: number): number;
  /** prefers-reduced-motion: the glow holds steady */
  calm(): boolean;
}

export class CarNeon {
  /** how many cars glowed in the last update */
  count = 0;
  private readonly pools: StripBatch;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly texture: THREE.CanvasTexture;

  constructor(private readonly deps: CarNeonDeps) {
    this.texture = poolTexture(deps.doc);
    // no fog: the pool fades with its car's distance instead, where a fogged additive one would add the fog's pale colour
    this.material = new THREE.MeshBasicMaterial({
      map: this.texture,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -46, // past the road paint's, so the glow lies on it (against the beams it doesn't matter: both add and write no depth)
      toneMapped: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.pools = new StripBatch(this.material, 'car-neon', NEON_MAX, POOL_ROWS, POOL_COLS);
    this.pools.mesh.renderOrder = 4; // over the blob shadows (3) and the roads, under the lamps' glow (10)
    this.pools.mesh.layers.enable(SHOWROOM_LAYER); // the garage's camera sees only that layer: the car on the lift lights its floor
    deps.scene.add(this.pools.mesh);
  }

  /**
   * Once a frame: a pool under each car near `focus` that wears neon, scaled by `dark` (lightLevel's) and the distance. While the garage is
   * open, `showroomCar` is the car on the lift and the only one drawn (the camera sees nothing else), lit as in the dark.
   */
  update(
    cars: readonly RenderedCar[],
    dark: number,
    focus: { x: number; z: number },
    timeS: number,
    showroomCar: RenderedCar | null = null,
  ) {
    const strength =
      neonStrength(showroomCar ? Math.max(dark, SHOWROOM_DARK) : dark) * neonPulse(timeS, this.deps.calm());
    let n = 0;
    for (const c of cars) {
      if (n >= NEON_MAX) break;
      if (showroomCar && c !== showroomCar) continue;
      const colour = neonColour(c.parts[PART_SLOTS.NEON]);
      if (!colour || (!showroomCar && (wrecked(c) || c.neonOff))) continue; // wrecked or switched off with N, but always shown while trying it on
      const fade = showroomCar ? 1 : clamp(2 * (1 - Math.hypot(c.x - focus.x, c.z - focus.z) / NEON_RANGE_M), 0, 1);
      const { x, y, z } = c.mesh.position, // where and which way the car is drawn, between two of the game's steps (render/smoothing.ts)
        h = drawnHeading(c.mesh),
        upM = Math.max(0, y - this.deps.groundAt(x, z)), // below it in water
        near = fade * (1 - upM / GONE_AT_M);
      if (near <= 0) continue;
      const margin = MARGIN_M + upM * SPREAD_PER_M,
        length = c.T.lengthM + 2 * margin,
        width = c.T.widthM + 2 * margin;
      this.pools.place(
        n++,
        this.deps.groundAt,
        x,
        z,
        Math.sin(h),
        -Math.cos(h),
        -length / 2,
        0,
        1,
        length,
        width,
        width,
        colour,
        strength * near,
      );
    }
    this.count = n;
    this.pools.finish(n);
  }
}
