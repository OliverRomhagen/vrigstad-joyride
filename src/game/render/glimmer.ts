// The treasure glimmer: a small four-pointed sparkle that flashes now and then over a hidden collectable, as sun off
// something worth picking up. Its timing is plain data (GlimmerStyle) and a pure function, so a test can work it out.
import * as THREE from 'three';
import { makeRnd, type Rnd } from '#world/random';
import { col } from '#world/three-legacy';

/** How a kind of collectable glimmers. Plain data, kept beside its user (CAN_GLIMMER for the cans). */
export interface GlimmerStyle {
  /** how long a flash lasts (s): it swells and fades in this time */
  flashS: number;
  /** the mean gap from one flash of a spot to its next (s); each spot's own is up to GAP_SPREAD either side of it */
  meanGapS: number;
  /** the sparkle's size across at its brightest (m) */
  sizeM: number;
  /** its brightness at the flash's crest, 0 to 1: added onto what's behind it, so 1 is as bright as it gets */
  peak: number;
  /** glimmers only while the sun is up, as sun off metal does */
  dayOnly: boolean;
}

/** One spot's own rhythm: its gap between flashes (s) and when in that gap it flashes (s). */
export interface GlimmerTiming {
  gapS: number;
  atS: number;
}

/** how far a spot's gap strays from the style's mean, either way, as a share of it: so no two keep step */
const GAP_SPREAD = 0.25;
/** the tint: a warm white with a touch of gold, "treasure" without shouting (sRGB) */
const TINT = '#fff0c8';
const TEXELS = 64;

/** A spot's rhythm, rolled from `rnd`: a gap of the style's mean ± GAP_SPREAD, and a moment within it. */
export function glimmerTiming(rnd: Rnd, style: Pick<GlimmerStyle, 'meanGapS'>): GlimmerTiming {
  const gapS = style.meanGapS * (1 - GAP_SPREAD + rnd() * 2 * GAP_SPREAD);
  return { gapS, atS: rnd() * gapS };
}

/** How bright a spot with `timing` glimmers at `t` (s): 0 between flashes, up to the style's peak mid-flash. */
export function glimmerAt(t: number, timing: GlimmerTiming, style: Pick<GlimmerStyle, 'flashS' | 'peak'>): number {
  const into = (((t - timing.atS) % timing.gapS) + timing.gapS) % timing.gapS;
  return into < style.flashS ? Math.sin((into / style.flashS) * Math.PI) * style.peak : 0;
}

/** What a Glimmers reads from the rest of the game. */
export interface GlimmersDeps {
  /** where its mesh hangs: the scene, or a model's group in the workbench */
  parent: Pick<THREE.Object3D, 'add' | 'remove'>;
  /** for the sparkle's texture, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  style: GlimmerStyle;
  /** the most spots it shows at once; each spot's id is under it */
  capacity: number;
  /** seeds the spots' rhythms, so they're the same on every visit and machine */
  seed: number;
  /** true when the player asked for less motion: then nothing glimmers at all */
  calm(): boolean;
  /** true while the sun is up, for a day-only style */
  sunUp(): boolean;
}

const _m = new THREE.Matrix4(),
  _pos = new THREE.Vector3(),
  _scale = new THREE.Vector3(),
  _colour = new THREE.Color();

/**
 * The shared tell for hidden collectables, the things a player finds by looking rather than is shown: each spot
 * glimmers briefly at its own seeded moment, rarely enough that finding them stays a small game of its own. The empty
 * cans are its first user; the foraging plants and mushrooms (#446) are planned next, each kind with a GlimmerStyle of
 * its own. The base game's pickups (drops worth chasing) wear the drop halo (drop-props.ts) instead. One instanced draw
 * of small squares turned to the camera for every spot (a point has no size on WebGPU); its user hands it the spots'
 * places, and it lays them again only when their version changes.
 */
export class Glimmers {
  private readonly mesh: THREE.InstancedMesh;
  private readonly deps: GlimmersDeps;
  // by spot id, its rhythm
  private readonly timingById: GlimmerTiming[];
  // by drawn spot, its id and its place (x, y, z)
  private readonly idByDrawn: Int16Array;
  private readonly at: Float32Array;
  private placedVersion = -1;

  constructor(deps: GlimmersDeps) {
    this.deps = deps;
    const rnd = makeRnd(deps.seed);
    this.timingById = Array.from({ length: deps.capacity }, () => glimmerTiming(rnd, deps.style));
    this.idByDrawn = new Int16Array(deps.capacity);
    this.at = new Float32Array(deps.capacity * 3);
    this.mesh = new THREE.InstancedMesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: sparkle(deps.doc),
        color: col(TINT),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending, // light added onto what's behind it, so its black corners show nothing
        toneMapped: false,
        fog: true,
      }),
      deps.capacity,
    );
    this.mesh.count = 0;
    // its spots spread wide: three works out an instanced mesh's bounds once, at its first cull
    this.mesh.frustumCulled = false;
    deps.parent.add(this.mesh);
  }

  /** whether it draws this frame: false under less motion, and for a day-only style while the sun is down */
  get shown(): boolean {
    return this.mesh.visible;
  }

  /**
   * The spots to glimmer over: `count` of them, the k-th at `places[3k..3k+2]` with the id `ids[k]` (under the capacity),
   * which keeps its rhythm whatever else comes and goes. Laid again only when `version` changes.
   */
  place(places: ArrayLike<number>, ids: ArrayLike<number>, count: number, version: number) {
    if (version === this.placedVersion) return;
    this.placedVersion = version;
    const n = Math.min(count, this.deps.capacity);
    for (let k = 0; k < n; k++) {
      this.idByDrawn[k] = ids[k]!;
      this.at[k * 3] = places[k * 3]!;
      this.at[k * 3 + 1] = places[k * 3 + 1]!;
      this.at[k * 3 + 2] = places[k * 3 + 2]!;
    }
    this.mesh.count = n;
  }

  /** Each frame: the flashes at `timeS`, facing the camera (its world rotation). */
  draw(timeS: number, facing: THREE.Quaternion) {
    const { style } = this.deps;
    this.mesh.visible = !this.deps.calm() && (!style.dayOnly || this.deps.sunUp());
    if (!this.mesh.visible) return;
    for (let k = 0; k < this.mesh.count; k++) {
      const b = glimmerAt(timeS, this.timingById[this.idByDrawn[k]!]!, style);
      // between flashes it has no size, so nothing is drawn; a flash grows as it brightens
      _scale.setScalar(style.peak > 0 ? (b / style.peak) * style.sizeM : 0);
      _pos.fromArray(this.at, k * 3);
      _m.compose(_pos, facing, _scale);
      this.mesh.setMatrixAt(k, _m);
      this.mesh.setColorAt(k, _colour.setScalar(b));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  dispose() {
    this.deps.parent.remove(this.mesh);
    const mat = this.mesh.material as THREE.MeshBasicMaterial;
    mat.map?.dispose();
    mat.dispose();
    this.mesh.geometry.dispose();
    this.mesh.dispose();
  }
}

// the sparkle: a soft dot with four thin rays, white on black, tinted by the material
function sparkle(doc: Pick<Document, 'createElement'>): THREE.CanvasTexture {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = TEXELS;
  const g = canvas.getContext('2d'),
    c = TEXELS / 2;
  if (g) {
    const dot = g.createRadialGradient(c, c, 0, c, c, c * 0.35);
    dot.addColorStop(0, '#ffffff');
    dot.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = dot;
    g.fillRect(0, 0, TEXELS, TEXELS);
    for (const across of [true, false]) {
      const ray = across ? g.createLinearGradient(0, c, TEXELS, c) : g.createLinearGradient(c, 0, c, TEXELS);
      ray.addColorStop(0, 'rgba(255,255,255,0)');
      ray.addColorStop(0.5, '#ffffff');
      ray.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = ray;
      if (across) g.fillRect(0, c - 1, TEXELS, 2);
      else g.fillRect(c - 1, 0, 2, TEXELS);
    }
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; // painted in sRGB: read as linear it would show paler
  return map;
}
