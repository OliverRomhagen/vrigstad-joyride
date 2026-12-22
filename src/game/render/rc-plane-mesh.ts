// The RC plane's mesh (#703, lab rc): a high-wing trainer 1.2 m across, white with a yellow wing, its propeller spinning
// with the motor. Reads the plane's pose, never writes it; the flight is in sim/rc-plane.ts.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import type { ToyPlaneMesh } from '#game/net/remote-toys';
import { RC_PLANE } from '#game/sim/rc-plane';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';

const WHITE = '#f2f2f0',
  WING = '#f2c230',
  TRIM = '#d8262c',
  DARK = '#2b2b2b',
  TYRE = '#1c1c1c';
/** where the propeller turns, in the plane's own frame (m): at the nose, on the fuselage's line */
const PROP_AT: readonly [x: number, y: number, z: number] = [0, 0.2, -0.44];
/** turns a second at full throttle */
const PROP_TURNS_FULL = 28;
/** m a broken plane is lifted, tipped on its side, so its lower wing tip rests on the ground rather than in it */
const BROKEN_LIFT_M = 0.45;

/** The trainer, nose towards −z as the cars are, its wheels' bottom at y 0. */
const PLANE: BoxPart[] = [
  [0.09, 0.1, 0.62, 0, 0.2, -0.04, WHITE], // fuselage
  [0.07, 0.07, 0.24, 0, 0.21, 0.37, WHITE], // its tail boom, narrower
  [0.1, 0.1, 0.08, 0, 0.2, -0.39, TRIM], // cowling
  [0.07, 0.05, 0.12, 0, 0.27, -0.16, '#1a2430'], // canopy
  [1.2, 0.02, 0.2, 0, 0.29, -0.12, WING], // wing
  [0.1, 0.021, 0.2, -0.55, 0.29, -0.12, TRIM], // wing tips
  [0.1, 0.021, 0.2, 0.55, 0.29, -0.12, TRIM],
  [0.012, 0.05, 0.012, -0.05, 0.25, -0.12, DARK], // wing struts
  [0.012, 0.05, 0.012, 0.05, 0.25, -0.12, DARK],
  [0.42, 0.015, 0.12, 0, 0.22, 0.45, WING], // tailplane
  [0.015, 0.16, 0.13, 0, 0.31, 0.45, TRIM], // fin
  [0.012, 0.15, 0.012, -0.08, 0.08, -0.2, DARK], // main gear legs
  [0.012, 0.15, 0.012, 0.08, 0.08, -0.2, DARK],
  [0.03, 0.08, 0.08, -0.09, 0.04, -0.2, TYRE], // main wheels
  [0.03, 0.08, 0.08, 0.09, 0.04, -0.2, TYRE],
  [0.01, 0.12, 0.01, 0, 0.1, 0.5, DARK], // tail wheel's leg, down to the ground
  [0.02, 0.04, 0.04, 0, 0.02, 0.5, TYRE], // tail wheel
];
const PROP: BoxPart[] = [
  [0.26, 0.025, 0.012, 0, 0, 0, DARK],
  [0.03, 0.03, 0.03, 0, 0, -0.01, WHITE], // spinner
];

/** Where and how the plane is drawn: its wheels' bottom at (x, y, z), heading h, pitch and roll as the sim has them. */
export interface PlaneDrawn {
  x: number;
  y: number;
  z: number;
  h: number;
  pitch: number;
  roll: number;
}

export class RcPlaneMesh implements ToyPlaneMesh {
  private readonly scene: THREE.Scene;
  private readonly root = new THREE.Group();
  private readonly body: THREE.Mesh;
  private readonly prop: THREE.Mesh;
  private spin = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const body = new THREE.Mesh(boxGeo(PLANE), paintMat);
    this.body = body;
    body.castShadow = true;
    this.prop = new THREE.Mesh(boxGeo(PROP), paintMat);
    this.prop.position.set(...PROP_AT);
    this.root.add(body, this.prop);
    this.root.userData[INK_FLAG] = true; // outlined in the toon style, as the cars are
    scene.add(this.root);
  }

  /**
   * Places the plane at `at`, its propeller turned on by `dt` s at `spin`, a share of its full turns (the throttle, or a
   * little of it as the air turns it in a glide). A broken plane lies on its side, nose down, where it fell.
   */
  update(at: Readonly<PlaneDrawn>, spin: number, broken: boolean, dt: number) {
    const r = this.root;
    // the sim holds the plane GEAR_M over the ground on its wheels; lying broken on a wing tip, its middle is higher
    r.position.set(at.x, at.y - RC_PLANE.GEAR_M + (broken ? BROKEN_LIFT_M : 0), at.z);
    // heading, then pitch, then roll, each about the plane's own axes: right wing down is a turn of −z here, as +x is right
    if (broken) r.rotation.set(-0.5, -at.h, 1.3, 'YXZ');
    else r.rotation.set(at.pitch, -at.h, -at.roll, 'YXZ');
    if (!broken) this.spin += PROP_TURNS_FULL * spin * Math.PI * 2 * dt;
    this.prop.rotation.z = this.spin;
  }

  /** Takes the plane out of the scene, and frees its geometry: another player's, who left (net/remote-toys.ts). */
  remove() {
    this.scene.remove(this.root);
    this.body.geometry.dispose();
    this.prop.geometry.dispose();
  }
}
