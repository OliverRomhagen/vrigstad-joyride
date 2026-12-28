// The RC plane's mesh (#703, lab rc): drawn from its build's parts (./toy-parts-mesh.ts), the trainer's or the glider's
// body with its motor at the nose and a gegga gun under the wing on each mount its build has one on; what other
// players' guns did to it, splats of paint and, worn, soot and a loose flap, on whichever body it has; and the cross
// ahead of it where its guns aim, which flashes in the ammo's colour on a hit. Reads the plane's pose, never writes it;
// the flight is in sim/rc-plane.ts, the guns in sim/toy-guns.ts, the hits in sim/toy-hits.ts.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import type { ToyPlaneMesh } from '#game/net/remote-toys';
import { AMMOS, AmmoId } from '#game/sim/ammo';
import { RC_PLANE } from '#game/sim/rc-plane';
import { DEFAULT_BUILDS, type ToyBuild, ToySlot } from '#game/sim/toy-parts';
import { bakeInkEdges } from './ink-edges';
import { INK_FLAG } from './ink-flag';
import { boxGeo, cached, paintMat } from './models';
import { INK_CREASE_DEG } from './toon-style';
import { ToyParts } from './toy-parts-mesh';

const DARK = '#2b2b2b';
const _inView = new THREE.Vector3(); // the aim cross's place in the camera's frame

/** A splat's box: its size and its middle, in the plane's own frame (m). */
type SplatAt = readonly [w: number, h: number, d: number, x: number, y: number, z: number];

/**
 * Where a body shows what shots did to it. `splats`: where the paint's splats go, in the order they show as the paint
 * builds up, one more at every share of 1 / their count: flat squares just over the wing, the fuselage's sides and the
 * tail, a little bigger than a gun's 54 cm splat would leave on a toy this size, so they read at a distance. `soot`: its
 * marks by the nose, down the fuselage and on the tail boom, each a little wider than what it sits on. `flapAt`: the
 * right aileron's hinge at the wing's trailing edge, which shot loose flaps, and `flap` the aileron itself.
 * `brokenLiftM`: m it is lifted broken, tipped on its side, so its lower wing tip rests on the ground rather than in it.
 */
interface BodyMarks {
  readonly splats: readonly SplatAt[];
  readonly soot: readonly BoxPart[];
  readonly flapAt: readonly [x: number, y: number, z: number];
  readonly flap: BoxPart;
  readonly brokenLiftM: number;
}

/** Each flying chassis's marks, by its part id (./toy-parts-mesh.ts's PART_LOOKS draws the bodies they go on). */
export const MARKS: Readonly<Record<string, BodyMarks>> = {
  trainer: {
    splats: [
      [0.14, 0.006, 0.1, 0.3, 0.303, -0.1],
      [0.012, 0.07, 0.12, -0.05, 0.2, 0.02],
      [0.12, 0.006, 0.09, -0.36, 0.303, -0.15],
      [0.012, 0.07, 0.1, 0.05, 0.2, -0.12],
      [0.1, 0.006, 0.06, 0.12, 0.23, 0.46],
      [0.11, 0.006, 0.1, -0.12, 0.303, -0.06],
    ],
    soot: [
      [0.104, 0.06, 0.05, 0, 0.2, -0.33, '#1a1714'],
      [0.095, 0.04, 0.12, 0, 0.18, -0.2, '#24201c'],
      [0.075, 0.05, 0.1, 0, 0.21, 0.33, '#2e2924'],
    ],
    flapAt: [0.38, 0.29, -0.02],
    flap: [0.22, 0.012, 0.05, 0, 0, 0.025, '#f2c230'],
    brokenLiftM: 0.45,
  },
  // low on its skid, under a longer, thinner wing, so its marks sit lower and it lies higher on a longer wing tip
  glider: {
    splats: [
      [0.14, 0.006, 0.1, 0.35, 0.109, -0.07],
      [0.012, 0.05, 0.12, -0.036, 0.055, 0.0],
      [0.12, 0.006, 0.09, -0.42, 0.109, -0.1],
      [0.012, 0.05, 0.1, 0.036, 0.055, -0.15],
      [0.1, 0.006, 0.06, 0.1, 0.095, 0.52],
      [0.11, 0.006, 0.1, -0.15, 0.109, -0.06],
    ],
    soot: [
      [0.08, 0.05, 0.05, 0, 0.055, -0.34, '#1a1714'],
      [0.075, 0.04, 0.12, 0, 0.045, -0.2, '#24201c'],
      [0.05, 0.045, 0.1, 0, 0.06, 0.33, '#2e2924'],
    ],
    flapAt: [0.45, 0.0985, -0.015],
    flap: [0.22, 0.01, 0.04, 0, 0, 0.02, '#cfc6ae'],
    brokenLiftM: 0.72,
  },
};
/** the most splats and soot marks any body has: a mesh each, those a body has fewer of hidden */
const MOST_SPLATS = Math.max(...Object.values(MARKS).map(m => m.splats.length)),
  MOST_SOOT = Math.max(...Object.values(MARKS).map(m => m.soot.length));
/** the marks of a body there are none for: the trainer's */
const marksOf = (chassis: string | undefined) => (chassis !== undefined && MARKS[chassis]) || MARKS.trainer;

/** A mark's geometry, built once for the page's life with its ink baked, as the parts' are (./toy-parts-mesh.ts). */
const markGeo = (key: string, box: BoxPart) =>
  cached(key, () => {
    const g = boxGeo([box]);
    bakeInkEdges(g, INK_CREASE_DEG);
    return g;
  });
/** The splat at `i` on the body `chassis`, in `ammo`'s colours, which go round the splats one after another. */
const splatGeo = (chassis: string, marks: BodyMarks, ammo: AmmoId, i: number) => {
  const { colours } = AMMOS.find(a => a.id === ammo) ?? AMMOS[0],
    [w, h, d, x, y, z] = marks.splats[i];
  return markGeo(`rc-splat:${chassis}:${ammo}:${i}`, [w, h, d, x, y, z, colours[i % colours.length]]);
};
/** the wear past which it shows soot, and a loose flap */
const SOOT_FROM = 0.5;
/** how fast the loose flap shakes (rad/s of its swing) and how far at full wear (rad) */
const FLAP_RAD_S = 24,
  FLAP_SWING_RAD = 0.5;
const NO_GEO = new THREE.BufferGeometry(); // a mark's until its body is known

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
  private readonly parts: ToyParts;
  // the splats and the soot, a mesh each, as many shown as the paint and the wear call for: a mesh hidden costs nothing
  // to draw, and the outline pass leaves it out, as it can't a part of one mesh's geometry left out of its draw range
  private readonly paint: THREE.Mesh[];
  private readonly soot: THREE.Mesh[];
  private readonly flap: THREE.Mesh;
  private chassis = ''; // the body the marks are drawn for
  private marks: BodyMarks = MARKS.trainer;
  private paintAmmo: AmmoId | null = null; // the ammo the splats are coloured for
  private wear = 0;
  private flapT = 0;

  /** In `scene`, built as `build` until build() puts another on: the stand's plane by default. */
  constructor(scene: THREE.Scene, build: ToyBuild = DEFAULT_BUILDS.RC_PLANE) {
    this.scene = scene;
    this.parts = new ToyParts(this.root);
    const hidden = () => {
      const m = new THREE.Mesh(NO_GEO, paintMat);
      m.visible = false;
      return m;
    };
    this.paint = Array.from({ length: MOST_SPLATS }, hidden);
    this.soot = Array.from({ length: MOST_SOOT }, hidden);
    this.flap = hidden();
    this.root.add(...this.paint, ...this.soot, this.flap);
    this.root.userData[INK_FLAG] = true; // outlined in the toon style, as the cars are
    this.build(build);
    scene.add(this.root);
  }

  /**
   * Places the plane at `at`, its propeller turned on by `dt` s at `spin`, a share of its full turns (the throttle, or a
   * little of it as the air turns it in a glide). A broken plane lies on its side, nose down, where it fell.
   */
  update(at: Readonly<PlaneDrawn>, spin: number, broken: boolean, dt: number) {
    const r = this.root;
    // the sim holds the plane GEAR_M over the ground on its wheels; lying broken on a wing tip, its middle is higher
    r.position.set(at.x, at.y - RC_PLANE.GEAR_M + (broken ? this.marks.brokenLiftM : 0), at.z);
    // heading, then pitch, then roll, each about the plane's own axes: right wing down is a turn of −z here, as +x is right
    if (broken) r.rotation.set(-0.5, -at.h, 1.3, 'YXZ');
    else r.rotation.set(at.pitch, -at.h, -at.roll, 'YXZ');
    if (!broken) this.parts.update(spin, dt);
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
      this.paintAmmo = paintAmmo;
      this.colourSplats();
    }
    const { splats, soot } = this.marks,
      splatsShown = paintAmmo === null ? 0 : Math.ceil(paint * splats.length - 1e-6),
      sootShown = wear > SOOT_FROM ? Math.ceil(((wear - SOOT_FROM) / (1 - SOOT_FROM)) * soot.length - 1e-6) : 0;
    // plain loops: this runs every frame, and a forEach's arrow would be made each time
    for (let i = 0; i < this.paint.length; i++) this.paint[i].visible = i < splatsShown;
    for (let i = 0; i < this.soot.length; i++) this.soot[i].visible = i < sootShown;
    this.flap.visible = sootShown > 0;
    if (!this.flap.visible) this.flap.rotation.x = 0;
  }

  private colourSplats() {
    const ammo = this.paintAmmo;
    if (ammo === null) return;
    const { chassis, marks } = this;
    this.paint.forEach((m, i) => {
      m.geometry = i < marks.splats.length ? splatGeo(chassis, marks, ammo, i) : NO_GEO;
    });
  }

  /** Draws the plane as `build` is built: its body, its motor and a gun on each mount that has one. */
  build(build: ToyBuild) {
    this.parts.build(build);
    const chassis = build[ToySlot.CHASSIS] ?? '';
    if (chassis === this.chassis) return;
    this.chassis = chassis;
    this.marks = marksOf(chassis);
    const { soot, flap, flapAt } = this.marks;
    this.soot.forEach((m, i) => {
      m.geometry = i < soot.length ? markGeo(`rc-soot:${chassis}:${i}`, soot[i]) : NO_GEO;
    });
    this.flap.geometry = markGeo(`rc-flap:${chassis}`, flap);
    this.flap.position.set(...flapAt);
    this.colourSplats();
  }

  /**
   * Takes the plane out of the scene: another player's, who left (net/remote-toys.ts). Its geometry is shared, and kept,
   * so each object's own dispose event is what frees the renderer's objects for it.
   */
  remove() {
    this.scene.remove(this.root);
    this.root.traverse(o => o.dispose());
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
 * Where the mouse aims (RcLab.aimTarget), in screen pixels as the cross is: a square open at its corners, its sides'
 * middles, so the cross reads inside it when it has caught up, and paler than it, as it is where the plane is going,
 * not where its guns point
 */
const TARGET_PX = 30,
  TARGET_SIDE_PX = 12,
  TARGET_THICK_PX = 2,
  TARGET_OPACITY = 0.7;
const targetSides = (long: number, thick: number, colour: string): BoxPart[] => {
  const off = TARGET_PX / 2;
  return [
    [long, thick, 0.1, 0, off, 0, colour],
    [long, thick, 0.1, 0, -off, 0, colour],
    [thick, long, 0.1, off, 0, 0, colour],
    [thick, long, 0.1, -off, 0, 0, colour],
  ];
};
/** the aim cross's place in the draw order: drawn over everything else, as it tests no depth */
export const CROSS_RENDER_ORDER = 10;
/** the mouse's aim square's: under the cross, so the cross reads on top as it comes into it */
export const TARGET_RENDER_ORDER = CROSS_RENDER_ORDER - 1;
// the cross, turned as the plane is
const CROSS_LOOK = { parts: CROSS, opacity: 0.8, renderOrder: CROSS_RENDER_ORDER, facesCamera: false };
const TARGET: BoxPart[] = [
  ...targetSides(TARGET_SIDE_PX + CROSS_RIM_PX * 2, TARGET_THICK_PX + CROSS_RIM_PX * 2, DARK),
  ...targetSides(TARGET_SIDE_PX, TARGET_THICK_PX, '#f4f4ec'),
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
  private readonly facesCamera: boolean;

  /**
   * In `scene`, as seen by `camera` on a view `heightPx` CSS pixels tall, which the cross keeps its size on. `look`
   * gives another mark its shape in pixels, its opacity, its place in the draw order (the higher drawn over the lower:
   * two marks over everything would otherwise swap as their depths do) and whether it faces the camera rather than
   * turning with the pose it is given.
   */
  constructor(
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    heightPx: () => number,
    look: { parts: BoxPart[]; opacity: number; renderOrder: number; facesCamera: boolean } = CROSS_LOOK,
  ) {
    this.facesCamera = look.facesCamera;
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
      opacity: look.opacity,
      fog: false,
      toneMapped: false,
    });
    this.material = material;
    this.mesh = new THREE.Mesh(boxGeo(look.parts), material);
    this.mesh.renderOrder = look.renderOrder;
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
    if (this.facesCamera) m.quaternion.copy(this.camera.quaternion);
    else m.rotation.set(turn.pitch, -turn.h, -turn.roll, 'YXZ');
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

/**
 * Where the mouse aims the plane or the helicopter you fly with it (RcLab.aimTarget): the cross's open square, which the
 * cross comes into as the toy turns after the mouse, so you see at once where you pointed it.
 */
export class RcAimTarget extends RcAimCross {
  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, heightPx: () => number) {
    super(scene, camera, heightPx, {
      parts: TARGET,
      opacity: TARGET_OPACITY,
      renderOrder: TARGET_RENDER_ORDER,
      facesCamera: true,
    });
  }
}
