// The RC helicopter's mesh (#703, lab rc): a coaxial toy about 0.4 m long, blue with yellow trim, its two rotors
// turning opposite ways over the cabin and a small tail rotor at the end of the boom, spinning with the collective.
// Reads the helicopter's pose, never writes it; the flight is in sim/rc-heli.ts.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { FULL_TURNS_PER_S, spinStep } from './spin-step';

const BODY = '#2a6fd0',
  TRIM = '#f2c230',
  GLASS = '#1a2430',
  DARK = '#2b2b2b';
/** where the rotors' mast is, in the helicopter's own frame (m): over the cabin */
const LOWER_ROTOR_AT: readonly [x: number, y: number, z: number] = [0, 0.2, -0.02],
  UPPER_ROTOR_AT: readonly [x: number, y: number, z: number] = [0, 0.235, -0.02];
/** where the tail rotor turns: on the right of the fin, at the boom's end */
const TAIL_ROTOR_AT: readonly [x: number, y: number, z: number] = [0.01, 0.135, 0.29];
/**
 * turns a second at full collective, the rotors and the tail rotor alike: a real toy's are faster, but a frame can show
 * no more (./spin-step.ts), and slower they still read as idle, hovering and climbing
 */
const ROTOR_TURNS_FULL = FULL_TURNS_PER_S,
  TAIL_TURNS_FULL = FULL_TURNS_PER_S;
/** m a broken helicopter is lifted, lying on its side, so its cabin rests on the ground rather than in it */
const BROKEN_LIFT_M = 0.07;

/** The helicopter without its rotors, nose towards −z as the cars are, its skids' bottom at y 0. */
const HELI: BoxPart[] = [
  [0.1, 0.11, 0.18, 0, 0.1, -0.03, BODY], // cabin
  [0.09, 0.07, 0.07, 0, 0.09, -0.135, GLASS], // the bubble at the nose
  [0.08, 0.04, 0.1, 0, 0.165, 0.0, BODY], // the hump under the mast
  [0.012, 0.08, 0.012, 0, 0.2, -0.02, DARK], // mast, from the hump up through both rotors
  [0.03, 0.03, 0.22, 0, 0.12, 0.17, BODY], // tail boom
  [0.012, 0.08, 0.05, 0, 0.155, 0.28, TRIM], // fin
  [0.1, 0.01, 0.04, 0, 0.13, 0.25, TRIM], // tailplane
  [0.012, 0.04, 0.012, -0.045, 0.025, -0.07, DARK], // skid legs
  [0.012, 0.04, 0.012, 0.045, 0.025, -0.07, DARK],
  [0.012, 0.04, 0.012, -0.045, 0.025, 0.04, DARK],
  [0.012, 0.04, 0.012, 0.045, 0.025, 0.04, DARK],
  [0.012, 0.012, 0.22, -0.05, 0.006, -0.015, DARK], // skids
  [0.012, 0.012, 0.22, 0.05, 0.006, -0.015, DARK],
  [0.102, 0.02, 0.182, 0, 0.065, -0.03, TRIM], // a yellow stripe round the cabin
];
/** One rotor: two blades across, about its mast. */
const ROTOR: BoxPart[] = [
  [0.46, 0.006, 0.035, 0, 0, 0, DARK],
  [0.025, 0.015, 0.025, 0, 0, 0, TRIM], // hub
];
/** The tail rotor, turning about the boom's side. */
const TAIL_ROTOR: BoxPart[] = [[0.006, 0.08, 0.014, 0, 0, 0, DARK]];

/** Where and how the helicopter is drawn: its skids' bottom at (x, y, z), heading h, pitch and roll as the sim has them. */
export interface HeliDrawn {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
}

export class RcHeliMesh {
  private readonly root = new THREE.Group();
  private readonly lower: THREE.Mesh;
  private readonly upper: THREE.Mesh;
  private readonly tail: THREE.Mesh;
  // each rotor's own angle (rad), kept within a turn
  private lowerAt = 0;
  private upperAt = 0.8;
  private tailAt = 0;

  constructor(scene: THREE.Scene) {
    const body = new THREE.Mesh(boxGeo(HELI), paintMat),
      rotor = boxGeo(ROTOR);
    body.castShadow = true;
    this.lower = new THREE.Mesh(rotor, paintMat);
    this.lower.position.set(...LOWER_ROTOR_AT);
    this.upper = new THREE.Mesh(rotor, paintMat);
    this.upper.position.set(...UPPER_ROTOR_AT);
    this.tail = new THREE.Mesh(boxGeo(TAIL_ROTOR), paintMat);
    this.tail.position.set(...TAIL_ROTOR_AT);
    this.root.add(body, this.lower, this.upper, this.tail);
    this.root.userData[INK_FLAG] = true; // outlined in the toon style, as the cars are
    scene.add(this.root);
  }

  /**
   * Places the helicopter at `at`, its rotors turned on by `dt` s at `spin`, a share of their full turns (the collective).
   * A broken helicopter lies on its side where it fell, its rotors still, their blades along the body.
   */
  update(at: Readonly<HeliDrawn>, spin: number, broken: boolean, dt: number) {
    const r = this.root;
    r.position.set(at.x, at.y + (broken ? BROKEN_LIFT_M : 0), at.z);
    // heading, then pitch, then roll, each about its own axes: right side down is a turn of −z here, as +x is right
    if (broken) r.rotation.set(0.2, -at.h, 1.45, 'YXZ');
    else r.rotation.set(at.pitch, -at.h, -at.roll, 'YXZ');
    if (broken) {
      // along the boom, so the blades don't reach into the ground it lies on
      this.lower.rotation.y = this.upper.rotation.y = Math.PI / 2;
      return;
    }
    // the two rotors turn opposite ways, as a coaxial toy's do, so it doesn't spin under them
    this.lowerAt = spinStep(this.lowerAt, spin * ROTOR_TURNS_FULL, dt);
    this.upperAt = spinStep(this.upperAt, -spin * ROTOR_TURNS_FULL, dt);
    this.tailAt = spinStep(this.tailAt, spin * TAIL_TURNS_FULL, dt);
    this.lower.rotation.y = this.lowerAt;
    this.upper.rotation.y = this.upperAt;
    this.tail.rotation.x = this.tailAt;
  }
}
