// The cars' lamps light the road at night (#979): a soft warm beam on the road ahead of each lit headlamp, two cones that
// start at the lamps and overlap in the middle of the road, and a pool behind the car, red for the tail and brake lights, white reversing. Drawn like decals on the ground, not
// lights in the scene: two InstancedMeshes (front, rear), additive, no shader cost, and nothing drawn by day. They
// light the road only; the houses and trees ahead catching the player's own lamps is #980.
import * as THREE from 'three';
import { hasLamps, type LampState } from '#game/car-lamps';
import type { Car } from '#game/cars';
import { clamp } from '#world/math';
import { BRAKE, HEAD, REVERSE, TAIL } from './car-glow';
import type { RenderedCar } from './car-meshes';
import { drawnHeading } from './smoothing';

/** one headlamp's beam on the road: its length and its width at the lamp and at its far end (m); the two overlap, so the pair widens like a pyramid */
const BEAM_LENGTH_M = 22,
  BEAM_NEAR_M = 0.8,
  BEAM_FAR_M = 11;
/** a headlamp sits this far in from the car's side (m), as the glow's does */
const LAMP_IN_M = 0.3;
/** the pool behind a car: its length (m), and how much wider than the car it is */
const POOL_LENGTH_M = 4.5,
  POOL_EXTRA_M = 1;
/** cars further than this from the camera's focus (m) light no road; a beam fades out towards this, as the fog would fade it */
const BEAM_RANGE_M = 150;
/** how much a full beam and a full pool add to the road: low, so the asphalt stays asphalt */
const BEAM_STRENGTH = 0.6,
  POOL_STRENGTH = 0.45;
/** beams and pools lie this far over the ground (m), and are drawn in front of the roads by the polygon offset */
const BEAM_LIFT_M = 0.05;
/** at most this many pools, and twice as many beams, preallocated: four lamps a car in the glow's budget, so 64 cars */
const POOL_MAX = 64;
const BEAM_MAX = 2 * POOL_MAX;

const _x = new THREE.Vector3(),
  _y = new THREE.Vector3(0, 1, 0),
  _z = new THREE.Vector3(),
  _m = new THREE.Matrix4(),
  _c = new THREE.Color();

export interface CarBeamsDeps {
  scene: THREE.Scene;
  /** for the soft shape of a beam, drawn once on a canvas */
  doc: Pick<Document, 'createElement'>;
  groundAt(x: number, z: number): number;
}

/** A beam's soft shape, bright at the car and fading out along it and towards its sides, drawn once on a canvas. The caller disposes it. */
function beamTexture(doc: Pick<Document, 'createElement'>) {
  const cv = doc.createElement('canvas');
  cv.width = cv.height = 64;
  const x = cv.getContext('2d');
  if (x) {
    const img = x.createImageData(64, 64);
    for (let j = 0; j < 64; j++)
      for (let i = 0; i < 64; i++) {
        const along = 1 - j / 63, // v = 0 at the car
          across = 1 - Math.abs((i / 63) * 2 - 1);
        const a = along ** 1.5 * across ** 1.2 * 255;
        img.data.set([255, 255, 255, a], (j * 64 + i) * 4);
      }
    x.putImageData(img, 0, 0);
  }
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false; // v runs from the car, as the geometry's does
  return t;
}

/** how many rows a beam's quad is cut into along its length */
const QUAD_ROWS = 16;

/**
 * A flat strip over the ground, 0 to 1 long (+z) and `nearWidth` to 1 wide at its far end (x), uv 0 at the car. Cut into
 * rows: a tapering quad of two triangles interpolates uv affinely per triangle, which slides the texture's bright middle
 * out to the outer edges as two straight streaks; in thin rows each triangle is nearly a rectangle, so the middle stays in the middle.
 */
function quad(nearWidth: number) {
  const pos: number[] = [],
    uv: number[] = [],
    index: number[] = [];
  for (let r = 0; r <= QUAD_ROWS; r++) {
    const t = r / QUAD_ROWS,
      half = (nearWidth + (1 - nearWidth) * t) / 2;
    pos.push(-half, 0, t, half, 0, t);
    uv.push(0, t, 1, t);
    if (r > 0) {
      const i = 2 * (r - 1);
      index.push(i, i + 1, i + 3, i, i + 3, i + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  return g;
}

export class CarBeams {
  /** how many beams and pools were drawn in the last update: the test hook's `lights.beams` */
  front = 0;
  rear = 0;
  private readonly beams: THREE.InstancedMesh;
  private readonly pools: THREE.InstancedMesh;
  private readonly material: THREE.MeshBasicMaterial;
  private readonly groundAt: CarBeamsDeps['groundAt'];

  constructor({ scene, doc, groundAt }: CarBeamsDeps) {
    this.groundAt = groundAt;
    // no fog: a beam fades with its car's distance instead (update), where a fogged additive one would add the fog's pale colour
    this.material = new THREE.MeshBasicMaterial({
      map: beamTexture(doc),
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
    this.beams = this.instanced(quad(BEAM_NEAR_M / BEAM_FAR_M), 'car-beams:front', BEAM_MAX);
    this.pools = this.instanced(quad(1), 'car-beams:rear', POOL_MAX);
    scene.add(this.beams, this.pools);
  }

  private instanced(geometry: THREE.BufferGeometry, name: string, max: number) {
    const mesh = new THREE.InstancedMesh(geometry, this.material, max);
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.setColorAt(0, _c.setRGB(0, 0, 0)); // allocates instanceColor
    mesh.instanceColor?.setUsage(THREE.DynamicDrawUsage);
    mesh.name = name;
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false; // its instances move every frame; the bounding sphere would always be stale
    mesh.renderOrder = 1; // after the opaque ground it lies on
    return mesh;
  }

  /** Once a frame: a beam ahead of each car with lit headlights and a pool behind each with lit rear lamps, scaled by `dark` (lightLevel's). */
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
        if (s.hazard) continue; // a wreck lights nothing; its blinking is the glow's
        const h = drawnHeading(c.mesh); // where and which way the car is drawn, between two of the game's steps (render/smoothing.ts)
        const fx = Math.sin(h);
        const fz = -Math.cos(h);
        const x = c.mesh.position.x;
        const z = c.mesh.position.z;
        const half = c.T.lengthM / 2;
        const k = dark * fade;
        if (s.head > 0) {
          const side = Math.max(0.2, c.T.widthM / 2 - LAMP_IN_M);
          for (let sgn = -1; sgn <= 1; sgn += 2)
            this.place(
              this.beams,
              f++,
              x,
              z,
              fx,
              fz,
              half,
              side * sgn,
              1,
              BEAM_LENGTH_M,
              BEAM_FAR_M,
              HEAD,
              k * s.head * BEAM_STRENGTH,
            );
        }
        const rear = s.brake ? BRAKE : s.reverse ? REVERSE : s.rear > 0 ? TAIL : null;
        if (rear)
          this.place(
            this.pools,
            r++,
            x,
            z,
            fx,
            fz,
            -half,
            0,
            -1,
            POOL_LENGTH_M,
            c.T.widthM + POOL_EXTRA_M,
            rear,
            k * POOL_STRENGTH,
          );
      }
    this.front = f;
    this.rear = r;
    this.finish(this.beams, f);
    this.finish(this.pools, r);
  }

  private finish(mesh: THREE.InstancedMesh, n: number) {
    mesh.count = n;
    mesh.visible = n > 0;
    if (!n) return;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  /**
   * Instance i: a quad starting `start` m along the car's heading (fx, fz) from its middle and `side` m out to its right, running `dir` (+1 ahead, -1
   * behind) for `length` m, `width` wide at its far end. It lies on the ground at both ends, so it climbs a slope with the road.
   */
  private place(
    mesh: THREE.InstancedMesh,
    i: number,
    x: number,
    z: number,
    fx: number,
    fz: number,
    start: number,
    side: number,
    dir: number,
    length: number,
    width: number,
    colour: THREE.Color,
    k: number,
  ) {
    const x0 = x + fx * start - fz * side;
    const z0 = z + fz * start + fx * side;
    const y0 = this.groundAt(x0, z0) + BEAM_LIFT_M;
    const y1 = this.groundAt(x0 + fx * dir * length, z0 + fz * dir * length) + BEAM_LIFT_M;
    _x.set(-fz * width, 0, fx * width);
    _z.set(fx * dir * length, y1 - y0, fz * dir * length);
    _m.makeBasis(_x, _y, _z).setPosition(x0, y0, z0);
    mesh.setMatrixAt(i, _m);
    mesh.setColorAt(i, _c.setRGB(colour.r * k, colour.g * k, colour.b * k));
  }
}
