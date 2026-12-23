// EPA-lillebror's tracks (#1538, ?character=lillebror): neon-green prints of his sneakers' soles left on the ground behind a
// burst, left and right, that glow a moment and shrink away, up the face of a wall he runs up (#1541), and a quick ring of the same green kicked up where a burst
// starts. The green is the EPA gang's, the stripe on his soles. One instanced mesh for every print. With less motion
// asked for, the ring doesn't spread: it only fades, as the prints do.
import * as THREE from 'three';
import { col } from '#world/three-legacy';

/** the EPA gang's neon green, the stripe on his soles: EPA_GREEN in the people drafts */
export const NEON = '#3fd14a';
const PRINTS_MAX = 64, // a full burst lays about 36; the oldest go first
  PRINT_W_M = 0.13,
  PRINT_L_M = 0.27, // his soles, a little bigger than drawn, so they read from the chase camera
  PRINT_S = 2.5, // how long a print glows: long enough to look back at the line he ran
  PRINT_FADE = 0.4, // the share of its time at the end it shrinks away in
  PRINT_STEP_M = 0.55, // a print this far after the last, at a burst's pace
  FEET_APART_M = 0.1; // each print this far to its side of his line
const KICK_S = 0.3,
  KICK_M = 1.6,
  KICK_OPACITY = 0.6;
const LIFT_M = 0.03; // above the ground, so the prints don't flicker in it

/** What the tracks draw into. */
export interface SneakerTracksDeps {
  scene: THREE.Scene;
  /** prefers-reduced-motion: reduce */
  calmMotion: { readonly matches: boolean };
}

interface Print {
  x: number;
  y: number;
  z: number;
  h: number;
  ageS: number;
  /** on a wall's face, toe up, rather than on the ground: the way into the wall */
  onWall: boolean;
  nx: number;
  nz: number;
}

const _m = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _p = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _up = new THREE.Vector3(0, 1, 0),
  _out = new THREE.Vector3(),
  _along = new THREE.Vector3(),
  _basis = new THREE.Matrix4();

/** His prints and the kick at a burst's start. */
export class SneakerTracks {
  private readonly prints: Print[] = Array.from({ length: PRINTS_MAX }, () => ({
    x: 0,
    y: 0,
    z: 0,
    h: 0,
    ageS: PRINT_S,
    onWall: false,
    nx: 0,
    nz: 0,
  }));
  private next = 0;
  private live = 0;
  private readonly mesh: THREE.InstancedMesh;
  private readonly kick: THREE.Mesh;
  private kickS = 0;
  private side = 1;
  private sinceM = 0;
  private readonly last = { x: 0, z: 0, laid: false };
  private wallY = -Infinity; // how high the last print up a wall was

  constructor(private readonly g: SneakerTracksDeps) {
    // a print's outline: flat, lying on the ground along +z, its toe rounded
    const shape = new THREE.Shape();
    const w = PRINT_W_M / 2,
      l = PRINT_L_M / 2;
    shape.moveTo(-w, -l);
    shape.lineTo(w, -l);
    shape.lineTo(w, l * 0.4);
    shape.quadraticCurveTo(w, l, 0, l);
    shape.quadraticCurveTo(-w, l, -w, l * 0.4);
    shape.closePath();
    const sole = new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2);
    // out of the tone mapping and the fog, so the neon stays as bright as the stripe it comes from
    const glow = (opacity: number) =>
      new THREE.MeshBasicMaterial({
        color: col(NEON),
        transparent: true,
        opacity,
        depthWrite: false,
        fog: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      });
    this.mesh = new THREE.InstancedMesh(sole, glow(0.85), PRINTS_MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false; // drawn only while a burst is near the camera: not worth a bounding sphere a frame
    this.mesh.renderOrder = 1;
    this.mesh.count = 0;
    g.scene.add(this.mesh);
    this.kick = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2), glow(KICK_OPACITY));
    this.kick.visible = false;
    this.kick.renderOrder = 1;
    g.scene.add(this.kick);
  }

  /** A burst starts at (x, y, z), his feet: the kick. */
  start(x: number, y: number, z: number) {
    this.kick.position.set(x, y + LIFT_M, z);
    this.kick.scale.setScalar(this.g.calmMotion.matches ? KICK_M : 0.2);
    this.kickS = KICK_S;
    this.kick.visible = true;
    this.last.laid = false;
  }

  /** He ran on to (x, y, z) heading `h` (rad, 0 north) in a burst: a print every so far, left and right. */
  run(x: number, y: number, z: number, h: number) {
    if (!this.last.laid) {
      this.last.x = x;
      this.last.z = z;
      this.last.laid = true;
      this.sinceM = PRINT_STEP_M; // the first print at once
    }
    this.sinceM += Math.hypot(x - this.last.x, z - this.last.z);
    this.last.x = x;
    this.last.z = z;
    if (this.sinceM < PRINT_STEP_M) return;
    this.sinceM = 0;
    this.side = -this.side;
    const p = this.nextPrint();
    // to his side of the line he runs: his right is (cos h, sin h) with x east and z south
    p.x = x + Math.cos(h) * FEET_APART_M * this.side;
    p.z = z + Math.sin(h) * FEET_APART_M * this.side;
    p.y = y + LIFT_M;
    p.h = h;
    p.onWall = false;
    this.wallY = -Infinity;
  }

  /** He ran up a wall to (x, y, z) on its face, the way into it (nx, nz): a print every so far up, left and right. */
  wall(x: number, y: number, z: number, nx: number, nz: number) {
    if (y - this.wallY < PRINT_STEP_M) return;
    this.wallY = y;
    this.side = -this.side;
    const p = this.nextPrint();
    // to his side along the wall: (nz, -nx) is the way along it
    p.x = x + nz * FEET_APART_M * this.side;
    p.z = z - nx * FEET_APART_M * this.side;
    p.y = y + PRINT_L_M / 2;
    p.nx = nx;
    p.nz = nz;
    p.onWall = true;
  }

  private nextPrint() {
    const p = this.prints[this.next];
    this.next = (this.next + 1) % PRINTS_MAX;
    p.ageS = 0;
    return p;
  }

  /** Ages the prints and the kick by `dt` seconds. */
  update(dt: number) {
    if (this.kick.visible) {
      this.kickS -= dt;
      const t = 1 - Math.max(0, this.kickS) / KICK_S;
      if (!this.g.calmMotion.matches) this.kick.scale.setScalar(0.2 + (KICK_M - 0.2) * (1 - (1 - t) ** 2));
      (this.kick.material as THREE.MeshBasicMaterial).opacity = KICK_OPACITY * (1 - t);
      if (this.kickS <= 0) this.kick.visible = false;
    }
    let n = 0;
    for (const p of this.prints) {
      if (p.ageS >= PRINT_S) continue;
      p.ageS += dt;
      const left = 1 - p.ageS / PRINT_S,
        k = left >= PRINT_FADE ? 1 : Math.max(0, left / PRINT_FADE);
      if (k <= 0) continue;
      if (p.onWall) {
        // the sole's face out of the wall, its toe up: as drawn, x across the sole, y out of its face, z to the toe
        _out.set(-p.nx, 0, -p.nz);
        _along.set(p.nz, 0, -p.nx);
        _q.setFromRotationMatrix(_basis.makeBasis(_along, _out, _up));
      } else _q.setFromAxisAngle(_up, Math.PI - p.h); // its toe (+z as drawn) the way he ran: heading 0 is north, -z
      _m.compose(_p.set(p.x, p.y, p.z), _q, _s.set(k, 1, k));
      this.mesh.setMatrixAt(n++, _m);
    }
    if (n === 0 && this.live === 0) return;
    this.live = n;
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
