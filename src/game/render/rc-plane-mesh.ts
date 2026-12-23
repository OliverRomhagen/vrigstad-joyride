// The RC plane's mesh (#703, lab rc): a high-wing trainer 1.2 m across, white with a yellow wing, its propeller spinning
// with the motor, and a gegga gun under the wing on each mount its build has one on; what other players' guns did to it,
// splats of paint and, worn, soot and a loose flap; and the cross ahead of it where its guns aim, which flashes in the
// ammo's colour on a hit. Reads the plane's pose, never writes it; the flight is in sim/rc-plane.ts, the guns in
// sim/toy-guns.ts, the hits in sim/toy-hits.ts.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import type { ToyPlaneMesh } from '#game/net/remote-toys';
import { AMMOS, AmmoId } from '#game/sim/ammo';
import { RC_PLANE } from '#game/sim/rc-plane';
import { MUZZLE_AT } from '#game/sim/toy-guns';
import { type MountedGun, ToySlot } from '#game/sim/toy-parts';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';
import { FULL_TURNS_PER_S, spinStep } from './spin-step';

const WHITE = '#f2f2f0',
  WING = '#f2c230',
  TRIM = '#d8262c',
  DARK = '#2b2b2b',
  TYRE = '#1c1c1c';
const _inView = new THREE.Vector3(); // the aim cross's place in the camera's frame
/** where the propeller turns, in the plane's own frame (m): at the nose, on the fuselage's line */
const PROP_AT: readonly [x: number, y: number, z: number] = [0, 0.2, -0.44];
/** turns a second at full throttle: as fast as a frame can show it turning forwards (./spin-step.ts) */
const PROP_TURNS_FULL = FULL_TURNS_PER_S;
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
/** m a gun's barrel reaches back from its muzzle */
const BARREL_M = 0.15;
/** A gun on the mount whose muzzle is at (x, y, z): a dark barrel, and a hopper of gegga hanging under it. */
const gunAt = ([x, y, z]: readonly [number, number, number]): BoxPart[] => [
  [0.022, 0.022, BARREL_M, x, y, z + BARREL_M / 2, DARK],
  [0.034, 0.03, 0.05, x, y - 0.024, z + BARREL_M * 0.65, '#ff3b6b'], // gegga's pink
];
/**
 * Where the paint's splats go, in the order they show as the paint builds up: one more at every share of 1 / their
 * count. Flat squares just over the wing, the fuselage's sides and the tail, a little bigger than a gun's 54 cm splat
 * would leave on a toy this size, so they read at a distance.
 */
const SPLATS_AT: readonly (readonly [w: number, h: number, d: number, x: number, y: number, z: number])[] = [
  [0.14, 0.006, 0.1, 0.3, 0.303, -0.1],
  [0.012, 0.07, 0.12, -0.05, 0.2, 0.02],
  [0.12, 0.006, 0.09, -0.36, 0.303, -0.15],
  [0.012, 0.07, 0.1, 0.05, 0.2, -0.12],
  [0.1, 0.006, 0.06, 0.12, 0.23, 0.46],
  [0.11, 0.006, 0.1, -0.12, 0.303, -0.06],
];
/** The splat at `i` in `ammo`'s colours, which go round the splats one after another. */
const splatOf = (ammo: AmmoId, i: number): BoxPart => {
  const { colours } = AMMOS.find(a => a.id === ammo) ?? AMMOS[0],
    [w, h, d, x, y, z] = SPLATS_AT[i];
  return [w, h, d, x, y, z, colours[i % colours.length]];
};
/**
 * the wear past which it shows soot, and a loose flap; and the soot's marks, by the cowling, down the fuselage and on
 * the tail boom, each a little wider than what it sits on, so it shows
 */
const SOOT_FROM = 0.5;
const SOOT: BoxPart[] = [
  [0.104, 0.06, 0.05, 0, 0.2, -0.33, '#1a1714'],
  [0.095, 0.04, 0.12, 0, 0.18, -0.2, '#24201c'],
  [0.075, 0.05, 0.1, 0, 0.21, 0.33, '#2e2924'],
];
/** the right aileron, hinged at the wing's trailing edge: shot loose, it flaps */
const FLAP_AT: readonly [x: number, y: number, z: number] = [0.38, 0.29, -0.02];
const FLAP: BoxPart[] = [[0.22, 0.012, 0.05, 0, 0, 0.025, WING]];
/** how fast the loose flap shakes (rad/s of its swing) and how far at full wear (rad) */
const FLAP_RAD_S = 24,
  FLAP_SWING_RAD = 0.5;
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
  private readonly guns: Record<MountedGun['slot'], THREE.Mesh>;
  // the splats and the soot, a mesh each, as many shown as the paint and the wear call for: a mesh hidden costs nothing
  // to draw, and the outline pass leaves it out, as it can't a part of one mesh's geometry left out of its draw range
  private readonly paint: THREE.Mesh[];
  private readonly soot: THREE.Mesh[];
  private readonly flap: THREE.Mesh;
  private paintAmmo: AmmoId | null = null; // the ammo the splats are coloured for
  private wear = 0;
  private spin = 0; // the propeller's angle (rad), kept within a turn
  private flapT = 0;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    const body = new THREE.Mesh(boxGeo(PLANE), paintMat);
    this.body = body;
    body.castShadow = true;
    this.prop = new THREE.Mesh(boxGeo(PROP), paintMat);
    this.prop.position.set(...PROP_AT);
    const gun = (slot: MountedGun['slot']) => {
      const m = new THREE.Mesh(boxGeo(gunAt(MUZZLE_AT[slot])), paintMat);
      m.visible = false;
      return m;
    };
    this.guns = { [ToySlot.LEFT_MOUNT]: gun(ToySlot.LEFT_MOUNT), [ToySlot.RIGHT_MOUNT]: gun(ToySlot.RIGHT_MOUNT) };
    const hidden = (geometry: THREE.BufferGeometry) => {
      const m = new THREE.Mesh(geometry, paintMat);
      m.visible = false;
      return m;
    };
    this.paint = SPLATS_AT.map(() => hidden(new THREE.BufferGeometry()));
    this.soot = SOOT.map(box => hidden(boxGeo([box])));
    this.flap = new THREE.Mesh(boxGeo(FLAP), paintMat);
    this.flap.position.set(...FLAP_AT);
    this.flap.visible = false;
    this.root.add(body, this.prop, this.guns[ToySlot.LEFT_MOUNT], this.guns[ToySlot.RIGHT_MOUNT]);
    this.root.add(...this.paint, ...this.soot, this.flap);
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
    if (!broken) this.spin = spinStep(this.spin, PROP_TURNS_FULL * spin, dt);
    this.prop.rotation.z = this.spin;
    if (this.flap.visible) {
      this.flapT += dt;
      const k = Math.min(1, (this.wear - SOOT_FROM) / (1 - SOOT_FROM));
      this.flap.rotation.x = broken ? FLAP_SWING_RAD : Math.sin(this.flapT * FLAP_RAD_S) * FLAP_SWING_RAD * k;
    }
  }

  /**
   * Shows what shots did to it: a splat more of paint at every step of its share, in `paintAmmo`'s colours, and worn
   * past SOOT_FROM, soot by its nose and down its side and a loose flap, more soot the more it is worn.
   */
  mark(wear: number, paint: number, paintAmmo: AmmoId | null) {
    this.wear = wear;
    if (paintAmmo !== null && paintAmmo !== this.paintAmmo) {
      this.paint.forEach((m, i) => {
        m.geometry.dispose();
        m.geometry = boxGeo([splatOf(paintAmmo, i)]);
      });
      this.paintAmmo = paintAmmo;
    }
    const splatsShown = paintAmmo === null ? 0 : Math.ceil(paint * SPLATS_AT.length - 1e-6),
      sootShown = wear > SOOT_FROM ? Math.ceil(((wear - SOOT_FROM) / (1 - SOOT_FROM)) * SOOT.length - 1e-6) : 0;
    this.paint.forEach((m, i) => {
      m.visible = i < splatsShown;
    });
    this.soot.forEach((m, i) => {
      m.visible = i < sootShown;
    });
    this.flap.visible = sootShown > 0;
    if (!this.flap.visible) this.flap.rotation.x = 0;
  }

  /** Shows a gun on each mount `guns` has one on, and none on the others. */
  arm(guns: readonly MountedGun[]) {
    for (const [slot, mesh] of Object.entries(this.guns)) mesh.visible = guns.some(g => g.slot === slot);
  }

  /** Takes the plane out of the scene, and frees its geometry: another player's, who left (net/remote-toys.ts). */
  remove() {
    this.scene.remove(this.root);
    this.body.geometry.dispose();
    this.prop.geometry.dispose();
    for (const m of [...this.paint, ...this.soot, this.flap]) m.geometry.dispose();
    for (const mesh of Object.values(this.guns)) mesh.geometry.dispose();
  }
}

/**
 * The aim's cross in screen pixels, at whatever distance it is drawn: px across, how thick its bars, and the dark rim
 * around them. Its geometry is built in pixels, and scaled each frame to what a pixel is where it stands
 */
const CROSS_PX = 24,
  CROSS_THICK_PX = 3,
  CROSS_RIM_PX = 1.5;
// pale on a dark rim, so it reads against the sky and the grass alike. Drawn in this order, over each other: the rim first
const CROSS: BoxPart[] = [
  [CROSS_PX + CROSS_RIM_PX * 2, CROSS_THICK_PX + CROSS_RIM_PX * 2, 0.1, 0, 0, 0, DARK],
  [CROSS_THICK_PX + CROSS_RIM_PX * 2, CROSS_PX + CROSS_RIM_PX * 2, 0.1, 0, 0, 0, DARK],
  [CROSS_PX, CROSS_THICK_PX, 0.1, 0, 0, 0, '#f4f4ec'],
  [CROSS_THICK_PX, CROSS_PX, 0.1, 0, 0, 0, '#f4f4ec'],
];

/**
 * The cross ahead of the plane you fly where its guns' shots meet (RcLab.aimMark): flat across the plane's line, as
 * its pose turns it, and drawn over what is in front of it, as a sight is.
 */
/** s the cross flashes in the ammo's colour on a hit, and how much bigger it is then */
const TICK_S = 0.15,
  TICK_GROW = 1.4;
/**
 * the flash's colour for an ammo whose own first colour wouldn't flash: pang marks in soot, which on the cross would read
 * as it going dark, so its hit flashes hot orange, as a muzzle's fire. The others flash in their first colour
 */
const TICK_COLOUR: Readonly<Partial<Record<AmmoId, string>>> = { [AmmoId.PANG]: '#ff9a3c' };
const _white = new THREE.Color(); // white: the cross as its geometry colours it

export class RcAimCross {
  private readonly mesh: THREE.Mesh;
  private readonly material: THREE.MeshBasicMaterial;
  private tickS = 0; // s the hit's flash still shows
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly heightPx: () => number;

  /** In `scene`, as seen by `camera` on a view `heightPx` CSS pixels tall, which the cross keeps its size on. */
  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, heightPx: () => number) {
    this.scene = scene;
    this.camera = camera;
    this.heightPx = heightPx;
    // unlit and over everything: a sight, not a thing in the world; no fog, which would fade it into the sky, and no
    // tone mapping, as the other unlit markers have none, so its white stays white
    const material = new THREE.MeshBasicMaterial({
      vertexColors: true,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      opacity: 0.8,
      fog: false,
      toneMapped: false,
    });
    this.material = material;
    this.mesh = new THREE.Mesh(boxGeo(CROSS), material);
    this.mesh.renderOrder = 10;
    this.mesh.visible = false;
    scene.add(this.mesh);
  }

  /**
   * Puts the cross at `at`, turned as the plane is (`turn`, its pose), the same few pixels across however far it is, or
   * hides it when `at` is null.
   */
  update(at: Readonly<{ x: number; y: number; z: number }> | null, turn: Readonly<PlaneDrawn>, dt = 0) {
    const m = this.mesh;
    if (this.tickS > 0) {
      this.tickS -= dt;
      if (this.tickS <= 0) this.material.color.copy(_white);
    }
    m.visible = !!at;
    if (!at) return;
    m.position.set(at.x, at.y, at.z);
    m.rotation.set(turn.pitch, -turn.h, -turn.roll, 'YXZ');
    // what one pixel of the view's height is, in m, at the cross's depth along the view: its straight-line distance
    // would draw it 1/cos too big off the view's middle
    const { camera } = this,
      tall = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / camera.zoom,
      depth = -_inView.copy(m.position).applyMatrix4(camera.matrixWorldInverse).z;
    const grow = this.tickS > 0 ? TICK_GROW : 1;
    m.scale.setScalar((depth * tall * grow) / Math.max(1, this.heightPx()));
  }

  /** A shot of yours hit another player's plane: the cross flashes in the colour of `ammo` (TICK_COLOUR) for TICK_S. */
  tick(ammo: AmmoId) {
    const { colours } = AMMOS.find(a => a.id === ammo) ?? AMMOS[0];
    this.material.color.set(TICK_COLOUR[ammo] ?? colours[0]).convertSRGBToLinear(); // as the cross's own colours are, in its geometry
    this.tickS = TICK_S;
  }

  /**
   * Takes the cross out of the scene, and frees its geometry and material. Nothing takes the lab down yet, so only its
   * test calls it; it is here so whatever does first (the lab switched off while you play) has it.
   */
  // fallow-ignore-next-line unused-class-member
  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }
}
