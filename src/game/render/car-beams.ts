// The cars' lamps light the road at night (#979): a soft warm beam on the road ahead of each lit headlamp, two cones that
// start at the lamps and overlap in the middle of the road, and a pool behind the car, red for the tail and brake lights, white reversing. A wreck's hazards blink amber on the road at its four corners (#1445). Drawn like decals on the ground, not
// lights in the scene: two meshes (front, rear), additive, no shader cost, and nothing drawn by day. They
// light the road only; the houses and trees ahead catching the player's own lamps is #980.
import * as THREE from 'three';
import { hasLamps, type LampState } from '#game/car-lamps';
import type { Car } from '#game/cars';
import { clamp } from '#world/math';
import { BRAKE, HAZARD, HEAD, REVERSE, TAIL } from './car-glow';
import type { RenderedCar } from './car-meshes';
import { headColourOf, tailShareOf } from './car-parts/lamps';
import { coneTexture } from './cone-texture';
import { type LampLayout, lampLayout } from './lamp-layout';
import { drawnHeading } from './smoothing';
import { uploadFirst } from './upload-range';

/** one headlamp's beam on the road: its length and its width at the lamp and at its far end (m); the two overlap, so the pair widens like a pyramid */
const BEAM_LENGTH_M = 22,
  BEAM_NEAR_M = 0.8,
  BEAM_FAR_M = 11;
/** the pool behind a car: its length (m), and how much wider than the car it is */
const POOL_LENGTH_M = 4.5,
  POOL_EXTRA_M = 1;
/** a wreck's amber cone at each corner: its length and its width at the lamp and at its far end (m), and how far out from the car's way it points */
const HAZARD_LENGTH_M = 3,
  HAZARD_NEAR_M = 0.6,
  HAZARD_FAR_M = 2.6,
  HAZARD_OUT_RAD = 0.7; // 40°
/** cars further than this from the camera's focus (m) light no road; a beam fades out towards this, as the fog would fade it */
const BEAM_RANGE_M = 150;
const _lamps: LampLayout = { y: 0, side: 0, front: 0, back: 0 }; // lampLayout writes each car's lamps here, so no frame allocates
/** how much a full beam and a full pool add to the road: low, so the asphalt stays asphalt */
const BEAM_STRENGTH = 0.6,
  POOL_STRENGTH = 0.45;
/** beams and pools lie this far over the ground (m), and are drawn in front of the roads by the polygon offset */
const BEAM_LIFT_M = 0.05;
/** at most this many pools, and twice as many beams, preallocated: four lamps a car in the glow's budget, so 64 cars */
const POOL_MAX = 64;
const BEAM_MAX = 2 * POOL_MAX;

const _c = new THREE.Color();
/** a beam is cut into this many rows along its length and columns across it, a pool into these: each corner lies on the ground under it */
const BEAM_ROWS = 8,
  BEAM_COLS = 4,
  POOL_ROWS = 3,
  POOL_COLS = 4;

export interface CarBeamsDeps {
  scene: THREE.Scene;
  /** for the soft shape of a beam, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  groundAt(x: number, z: number): number;
}

/**
 * A batch of flat strips over the ground drawn as one mesh, `max` of them, each `rows` × `cols` quads with its own corners
 * placed on the ground by `place`, so a strip follows a crest or a side slope instead of being one flat quad that sinks
 * under the road or hangs over the verge. uv is 0 to 1 across (u) and along (v, 0 at the car) the strip; the quads are thin
 * enough that a tapering strip's texture doesn't shear (each triangle is nearly a rectangle, and the bright middle is a column of corners).
 */
export class StripBatch {
  readonly mesh: THREE.Mesh;
  private readonly position: THREE.BufferAttribute;
  private readonly colour: THREE.BufferAttribute;
  private readonly corners: number;
  private readonly quads: number;

  constructor(
    material: THREE.Material,
    name: string,
    max: number,
    private readonly rows: number,
    private readonly cols: number,
  ) {
    this.corners = (rows + 1) * (cols + 1);
    this.quads = rows * cols;
    const uv: number[] = [],
      index: number[] = [];
    for (let i = 0; i < max; i++) {
      const base = i * this.corners;
      for (let r = 0; r <= rows; r++)
        for (let c = 0; c <= cols; c++) {
          uv.push(c / cols, r / rows);
          if (r < rows && c < cols) {
            const a = base + r * (cols + 1) + c,
              d = a + cols + 1;
            index.push(a, d, a + 1, a + 1, d, d + 1);
          }
        }
    }
    const g = new THREE.BufferGeometry();
    this.position = new THREE.BufferAttribute(new Float32Array(max * this.corners * 3), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    this.colour = new THREE.BufferAttribute(new Float32Array(max * this.corners * 3), 3).setUsage(
      THREE.DynamicDrawUsage,
    );
    g.setAttribute('position', this.position);
    g.setAttribute('color', this.colour);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.setDrawRange(0, 0);
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = name;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false; // its corners move every frame; the bounding sphere would always be stale
    this.mesh.renderOrder = 1; // after the opaque ground it lies on
  }

  /**
   * Strip i: starting `start` m along the car's heading (fx, fz) from its middle and `side` m out to its right, running `dir`
   * (+1 ahead, -1 behind) for `length` m, `nearWidth` wide at its start and `farWidth` at its far end, every corner on the ground under it.
   */
  place(
    i: number,
    groundAt: CarBeamsDeps['groundAt'],
    x: number,
    z: number,
    fx: number,
    fz: number,
    start: number,
    side: number,
    dir: number,
    length: number,
    nearWidth: number,
    farWidth: number,
    colour: THREE.Color,
    k: number,
  ) {
    const x0 = x + fx * start - fz * side,
      z0 = z + fz * start + fx * side,
      pos = this.position.array as Float32Array,
      col = this.colour.array as Float32Array;
    let v = i * this.corners * 3;
    for (let r = 0; r <= this.rows; r++) {
      const t = r / this.rows,
        cx = x0 + fx * dir * length * t,
        cz = z0 + fz * dir * length * t,
        width = nearWidth + (farWidth - nearWidth) * t;
      for (let c = 0; c <= this.cols; c++) {
        const across = (c / this.cols - 0.5) * width,
          px = cx - fz * across,
          pz = cz + fx * across;
        pos[v] = px;
        pos[v + 1] = groundAt(px, pz) + BEAM_LIFT_M;
        pos[v + 2] = pz;
        col[v] = colour.r * k;
        col[v + 1] = colour.g * k;
        col[v + 2] = colour.b * k;
        v += 3;
      }
    }
  }

  /** Draws the first `n` strips. */
  finish(n: number) {
    this.mesh.visible = n > 0;
    this.mesh.geometry.setDrawRange(0, n * this.quads * 6);
    if (!n) return;
    const used = n * this.corners * 3;
    uploadFirst(this.position, used);
    uploadFirst(this.colour, used);
  }
}

export class CarBeams {
  /** how many beams and pools (a wreck's four amber cones too) were drawn in the last update: the test hook's `lights.beams` */
  front = 0;
  rear = 0;
  private readonly beams: StripBatch;
  private readonly pools: StripBatch;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly texture: THREE.CanvasTexture;
  private readonly groundAt: CarBeamsDeps['groundAt'];

  constructor({ scene, doc, groundAt }: CarBeamsDeps) {
    this.groundAt = groundAt;
    this.texture = coneTexture(doc, 1.5, 1.2);
    // no fog: a beam fades with its car's distance instead (update), where a fogged additive one would add the fog's pale colour
    this.material = new THREE.MeshBasicMaterial({
      map: this.texture,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -44, // past the crossings and parking paint (-40, world-meshes.ts), so they are lit too
      toneMapped: false,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.beams = new StripBatch(this.material, 'car-beams:front', BEAM_MAX, BEAM_ROWS, BEAM_COLS);
    this.pools = new StripBatch(this.material, 'car-beams:rear', POOL_MAX, POOL_ROWS, POOL_COLS);
    scene.add(this.beams.mesh, this.pools.mesh);
  }

  /** Once a frame: a beam ahead of each car with lit headlights and a pool behind each with lit rear lamps, or a wreck's amber ones, scaled by `dark` (lightLevel's). */
  update(cars: readonly RenderedCar[], dark: number, lampsOf: (c: Car) => LampState, focus: { x: number; z: number }) {
    let f = 0;
    let r = 0;
    if (dark > 0)
      for (const c of cars) {
        if (f > BEAM_MAX - 2 || r >= POOL_MAX) break;
        if (!hasLamps(c.type)) continue;
        const fade = clamp(2 * (1 - Math.hypot(c.x - focus.x, c.z - focus.z) / BEAM_RANGE_M), 0, 1);
        if (fade === 0) continue;
        const s = lampsOf(c);
        const h = drawnHeading(c.mesh); // where and which way the car is drawn, between two of the game's steps (render/smoothing.ts)
        const fx = Math.sin(h);
        const fz = -Math.cos(h);
        const x = c.mesh.position.x;
        const z = c.mesh.position.z;
        const { side: lampSide, front, back } = lampLayout(c.T, _lamps);
        const k = dark * fade;
        if (s.hazard) {
          if (r > POOL_MAX - 4) continue; // no room for all four: the cars after it may still have room for their one
          // a wreck lights nothing else: a small amber cone at each corner, in step with the glow of its indicators
          for (let dir = -1; dir <= 1; dir += 2)
            for (let sgn = -1; sgn <= (lampSide ? 1 : -1); sgn += 2) {
              // along the car's way at that end, turned out from its middle
              const turned = h + (lampSide ? sgn * dir * HAZARD_OUT_RAD : 0); // a lamp in the middle points straight
              this.pools.place(
                r++,
                this.groundAt,
                x + fx * (dir > 0 ? front : back) - fz * lampSide * sgn,
                z + fz * (dir > 0 ? front : back) + fx * lampSide * sgn,
                Math.sin(turned),
                -Math.cos(turned),
                0,
                0,
                dir,
                HAZARD_LENGTH_M,
                HAZARD_NEAR_M,
                HAZARD_FAR_M,
                HAZARD,
                k * s.hazard * POOL_STRENGTH,
              );
            }
          continue;
        }
        if (s.head > 0) {
          for (
            let sgn = -1;
            sgn <= (lampSide ? 1 : -1);
            sgn += 2 // one beam from a lamp in the middle
          )
            this.beams.place(
              f++,
              this.groundAt,
              x,
              z,
              fx,
              fz,
              front,
              lampSide * sgn,
              1,
              BEAM_LENGTH_M,
              BEAM_NEAR_M,
              BEAM_FAR_M,
              headColourOf(c.parts, HEAD),
              k * s.head * BEAM_STRENGTH,
            );
        }
        const rear = s.brake ? BRAKE : s.reverse ? REVERSE : s.rear > 0 ? TAIL : null;
        const width = c.T.widthM + POOL_EXTRA_M;
        if (rear)
          this.pools.place(
            r++,
            this.groundAt,
            x,
            z,
            fx,
            fz,
            back,
            0,
            -1,
            POOL_LENGTH_M,
            width,
            width,
            rear,
            k * POOL_STRENGTH * (rear === TAIL ? tailShareOf(c.parts) : 1),
          );
      }
    this.front = f;
    this.rear = r;
    this.beams.finish(f);
    this.pools.finish(r);
  }

  /** Frees the geometry, the material and the texture. */
  dispose() {
    for (const batch of [this.beams, this.pools]) batch.mesh.geometry.dispose();
    this.material.dispose();
    this.texture.dispose();
  }
}
