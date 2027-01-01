// Draws the paddock's horses (src/game/sim/horses.ts) and the paddock itself (sim/paddock.ts): each horse's body with its
// neck and head on a pivot that grazes, dozes, looks up and nods, a tail that swishes and four legs that walk (trot and
// gallop too, under a rider), as Bulten's are (yard-dog-mesh.ts), and a blob shadow; and the gärdsgård round the
// paddock, built by the fields' own fence code, its tube gate and its bathtub trough. Reads the herd; never writes it.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import {
  HORSE_NECK_AT,
  HORSE_SEAT,
  HORSE_TAIL_AT,
  horseBodyParts,
  horseLegs,
  horseNeckParts,
  horseTailParts,
} from '#game/cast/horse';
import { type Horse, HorseState } from '#game/sim/horses';
import { PADDOCK_GATE, PADDOCK_TROUGH, paddockFenceLines } from '#game/sim/paddock';
import { PlotBoundaries } from '#world/mesh/plot-boundaries';
import { BoundaryKind, type BoundaryRun, HEIGHT_M } from '#world/plot-boundaries';
import type { CatMeshMaker } from './cat-meshes';
import { type Gaits, type LegSwing, legSwing, ramp, swingFourLegs, TAU } from './four-legged-gait';
import { bakeInkEdges } from './ink-edges';
import type { Person } from './models';
import { HIP_M } from './player-pose';
import { type Pose, Smoothing } from './smoothing';
import { INK_CREASE_DEG } from './toon-style';
import { WORN_FLAG } from './worn-items';

const CAST_BEFORE_RIDE = 'castBeforeRide'; // userData: a worn mesh that cast its own shadow before you got on

// a horse's gaits: a four-beat walk, a stride and a half a second under a rider (3 m/s), a two-beat trot with its diagonal
// legs together and a bounding gallop, which it breaks into only under a rider (sim/horse-ride.ts): over two strides a
// second at its 16 m/s, as a real gallop. It changes between them at speeds between the ridden gaits' 3, 7 and 16 m/s
const GAITS: Gaits = {
  walk: { strideM: 2, legs: [0.25, 0.75, 0, 0.5], swing: 0.3, bobM: 0.02, bobsPerStride: 2 },
  trot: { strideM: 3.2, legs: [0, 0.5, 0.5, 0], swing: 0.45, bobM: 0.05, bobsPerStride: 2 },
  gallop: { strideM: 7, legs: [0.5, 0.6, 0, 0.1], swing: 0.6, bobM: 0.08, bobsPerStride: 1 },
  speeds: { trotFromMs: 4.5, gallopFromMs: 10, blendMs: 0.8 },
};
const SPEED_EASE = 4, // its legs catch up with its speed at this rate (per s): only the drawing eases, not where it is
  MOVING_FROM_MS = 0.25; // below this speed its legs ease to standing (m/s)
// the neck's pitch at the shoulder for each state (rad, + lifts the head): grazing it reaches the grass, dozing it hangs
// half way, walking it is carried low and forward, and at the fence it is up, looking at you
const NECK_RAD: Record<HorseState, number> = {
  [HorseState.GRAZE]: -1.35,
  [HorseState.DOZE]: -0.4,
  [HorseState.WALK]: -0.15,
  [HorseState.COME]: -0.05,
  [HorseState.WATCH]: 0.2,
  [HorseState.RIDDEN]: -0.05, // carried up and forward, as it goes where you steer it
};
const NECK_EASE = 1.8, // the neck moves to its pitch at this rate (per s)
  GRAZE_SWAY_RAD = 0.12, // grazing, it moves its head from tuft to tuft, this far either side
  GRAZE_SWAY_HZ = 0.25;
const NOD_RAD = 0.18, // a pet's nod: this far, this often
  NOD_HZ = 1.5;
const TAIL_HANG_RAD = 0.12, // the tail hangs a little away from the rump
  SWISH_RAD = 0.25, // and swishes at the flies, this far either side
  SWISH_HZ = 0.35;
const DOZE_HOOF_RAD = 0.25; // dozing, it rests one hind hoof, cocked forward
const POSE_EASE = 2; // the grazing sway and the cocked hoof come and go at this rate (per s), not in one frame
const BLOB_Y_M = 0.06, // a blob shadow's height above what it lies on (render/models.ts)
  BLOB_W_M = 0.9,
  BLOB_L_M = 2.2;

const _at: Pose = { x: 0, z: 0, h: 0 };

// the tube gate, galvanised: three rails and four uprights across the gap, between two wooden posts (m, from its middle)
const GALV = '#a9afb2',
  POST = '#6b5a45';
function gateParts(widthM: number): BoxPart[] {
  const parts: BoxPart[] = [];
  for (const y of [0.35, 0.75, 1.1]) parts.push([widthM - 0.2, 0.05, 0.05, 0, y, 0, GALV]);
  for (let i = 0; i < 4; i++)
    parts.push([0.05, 0.8, 0.05, -widthM / 2 + 0.1 + (i * (widthM - 0.2)) / 3, 0.725, 0, GALV]);
  for (const s of [-1, 1]) parts.push([0.16, 1.6, 0.16, (s * widthM) / 2, 0.6, 0, POST]); // sunk 20 cm
  return parts;
}
// the trough, an old bathtub on its feet, full of water, along z (m, from its middle on the ground)
const ENAMEL = '#e7e3da',
  WATER = '#5f7682',
  FOOT = '#8a7e6c';
function troughParts(): BoxPart[] {
  const w = 0.72,
    l = 1.6,
    h = 0.48,
    t = 0.05,
    y0 = 0.1;
  return [
    [w, t, l, 0, y0 + t / 2, 0, ENAMEL], // the bottom
    [t, h, l, (w - t) / 2, y0 + h / 2, 0, ENAMEL],
    [t, h, l, -(w - t) / 2, y0 + h / 2, 0, ENAMEL],
    [w - 2 * t, h, t, 0, y0 + h / 2, (l - t) / 2, ENAMEL],
    [w - 2 * t, h, t, 0, y0 + h / 2, -(l - t) / 2, ENAMEL],
    [w - 2 * t, 0.02, l - 2 * t, 0, y0 + h - 0.08, 0, WATER],
    ...[-1, 1].flatMap(sx =>
      [-1, 1].map((sz): BoxPart => [0.08, y0, 0.08, (sx * w) / 3, y0 / 2, (sz * l) / 2.6, FOOT]),
    ),
  ];
}

/** What drawing the horses and their paddock needs: the shared box geometry, paint and blob, and the herd. */
export interface HorseMeshesDeps extends CatMeshMaker {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  horses: readonly Horse[];
  now(): number; // the game's time as drawn (s), for the grazing, the tail and the nod
  /** you, when you ride one: your body, seated on it here each frame, after the loop has drawn the rest of the frame's you */
  rider: {
    readonly person: Person;
    /** sets your arms and legs astride it, leaning forward by `gallop` (0 to 1); gives how far you lean (render/player-pose.ts) */
    pose(gallop: number): { readonly lean: number };
  };
}

/** One horse as drawn: its parts, and how its legs think it moves. */
interface Drawn {
  mesh: THREE.Mesh;
  neck: THREE.Object3D;
  tail: THREE.Object3D;
  legs: THREE.Mesh[]; // front left, front right, hind left, hind right
  shadow: THREE.Object3D;
  neckRad: number;
  sway: number; // how much of the grazing sway it has (0 to 1)
  cock: number; // how far its hind hoof is cocked (0 to 1), dozing
  speed: number; // how fast its legs think it goes (m/s), easing after its speed
  swing: LegSwing; // where in its stride it is, and what its steps do to its body this frame
  seed: number; // so the herd's tails and grazing heads don't move in step
}

// a geometry with its ink edges baked now, as the cats' are, not when it first shows, which would rebuild the shared
// paint's shader mid-play (toon-style.ts)
function inked(geo: THREE.BufferGeometry) {
  bakeInkEdges(geo, INK_CREASE_DEG);
  return geo;
}

/** The horses and the paddock: builds the paddock once, and places each horse every frame. */
export class HorseMeshes {
  private readonly g: HorseMeshesDeps;
  private readonly drawn: Drawn[];
  private readonly smoothing = new Smoothing();
  private lastS = 0;
  private seated = false; // whether your body sat on a horse last frame, so its shadow comes back once you are off

  constructor(g: HorseMeshesDeps) {
    this.g = g;
    this.drawn = g.horses.map((k, i) => this.makeHorse(k, i));
    this.smoothing.remember(g.horses);
    this.buildPaddock();
  }

  /** Before each of the game's steps, so each horse is drawn between where the step starts and where it leaves it. */
  remember = () => this.smoothing.remember(this.g.horses);

  /** Each frame: `alpha` (0 to 1) of the way through the step after each horse's last. */
  draw = (alpha: number) => {
    const { groundAt, horses, now } = this.g,
      t = now(),
      dt = Math.max(0, t - this.lastS);
    this.lastS = t;
    const ease = Math.min(1, dt * POSE_EASE);
    let seated = false;
    for (let i = 0; i < horses.length; i++) {
      const k = horses[i]!,
        d = this.drawn[i]!;
      this.smoothing.between(k, alpha, _at);
      const lift = this.step(d, k.v, dt);
      d.mesh.position.set(_at.x, groundAt(_at.x, _at.z) + lift, _at.z);
      d.mesh.rotation.set(0, -_at.h, 0);
      d.shadow.position.y = BLOB_Y_M - lift;
      d.neckRad += (NECK_RAD[k.state] - d.neckRad) * Math.min(1, dt * NECK_EASE);
      d.sway += ((k.state === HorseState.GRAZE ? 1 : 0) - d.sway) * ease;
      d.cock += ((k.state === HorseState.DOZE ? 1 : 0) - d.cock) * ease;
      const sway = Math.sin((t + d.seed) * TAU * GRAZE_SWAY_HZ) * GRAZE_SWAY_RAD * d.sway,
        nod = k.petS > 0 ? Math.sin(k.petS * TAU * NOD_HZ) * NOD_RAD : 0;
      d.neck.rotation.set(d.neckRad + nod, sway, 0);
      d.tail.rotation.set(-TAIL_HANG_RAD, 0, Math.sin((t + d.seed * 2) * TAU * SWISH_HZ) * SWISH_RAD);
      d.legs[3]!.rotation.x += DOZE_HOOF_RAD * d.cock;
      if (k.state === HorseState.RIDDEN) {
        this.seat(_at, groundAt(_at.x, _at.z) + lift, d.swing.mix.gallop);
        seated = true;
      }
    }
    // off the horse, your own shadow again; nothing else of yours needs putting back, as the loop poses you each frame
    if (this.seated && !seated) {
      const m = this.g.rider.person;
      m.blob.visible = true;
      castShadows(m, true);
    }
    this.seated = seated;
  };

  // your body in the saddle of the horse drawn at `at`, its back `y` m up, leaning into a gallop by `gallop` (0 to 1)
  private seat(at: Pose, y: number, gallop: number) {
    const { person: m, pose } = this.g.rider,
      { lean } = pose(gallop),
      s = Math.sin(at.h),
      c = Math.cos(at.h);
    // your hips, hipM up your body from its feet, sit on the seat, HORSE_SEAT.z along the horse's own z from its middle;
    // the body leans about its feet, so they move back under the hips by as much as the lean takes the hips forward
    const hipM = HIP_M * m.scale.y,
      lx = HORSE_SEAT.z - hipM * Math.sin(lean), // your feet, along the horse's own z (its nose is −z) from its middle
      ly = y + HORSE_SEAT.y - hipM * Math.cos(lean);
    m.position.set(at.x - lx * s, ly, at.z + lx * c);
    m.rotation.set(lean, -at.h, 0, 'YXZ');
    m.blob.visible = false; // the horse's covers you
    // and your sun shadow, which would lie person-shaped metres off a horse that has only its blob (a real one on each
    // horse costs about 3 draw calls in the shadow pass)
    castShadows(m, false);
  }

  // swings its legs through its gaits for moving at `ms` (m/s), `dt` s after the last frame; gives how far its steps lift
  // it (m), lowered at a walk so a hoof stays on the ground. Backing, its legs walk backwards: the stride goes by the sign
  private step(d: Drawn, ms: number, dt: number) {
    d.speed += (ms - d.speed) * Math.min(1, dt * SPEED_EASE);
    const { bob, drop } = swingFourLegs(
      GAITS,
      d.legs,
      d.speed,
      ramp(Math.abs(d.speed), 0, MOVING_FROM_MS),
      dt,
      d.swing,
    );
    return bob - drop;
  }

  private geo(key: string, parts: () => BoxPart[]) {
    const { g } = this;
    g.geoCache[key] ||= inked(g.boxGeo(parts()));
    return g.geoCache[key];
  }

  private makeHorse(k: Horse, i: number): Drawn {
    const { g } = this,
      c = k.coat,
      mesh = new THREE.Mesh(
        this.geo(`horse-${c}`, () => horseBodyParts(c)),
        g.paintMat,
      );
    mesh.rotation.order = 'YXZ';
    const neck = new THREE.Object3D();
    neck.position.set(0, HORSE_NECK_AT.y, HORSE_NECK_AT.z);
    neck.add(
      new THREE.Mesh(
        this.geo(`horse-${c}-neck`, () => horseNeckParts(c)),
        g.paintMat,
      ),
    );
    mesh.add(neck);
    const tail = new THREE.Object3D();
    tail.position.set(0, HORSE_TAIL_AT.y, HORSE_TAIL_AT.z);
    tail.add(
      new THREE.Mesh(
        this.geo(`horse-${c}-tail`, () => horseTailParts(c)),
        g.paintMat,
      ),
    );
    mesh.add(tail);
    const legs = horseLegs(c).map(({ boxes, hip }, j) => {
      const leg = new THREE.Mesh(
        this.geo(`horse-${c}-${j < 2 ? 'front' : 'hind'}-leg`, () => boxes),
        g.paintMat,
      );
      leg.position.set(hip.x, hip.y, hip.z);
      mesh.add(leg);
      return leg;
    });
    const shadow = g.blob(mesh, BLOB_W_M, BLOB_L_M); // no real shadow, as the cats and the moose: the blob grounds it
    g.scene.add(mesh);
    return {
      mesh,
      neck,
      tail,
      legs,
      shadow,
      neckRad: NECK_RAD[k.state],
      sway: 1,
      cock: 0,
      speed: 0,
      swing: legSwing(),
      seed: i * 1.7,
    };
  }

  // the gärdsgård, one run a side from the fields' own fence code, the gate and the trough: built once, never moved
  private buildPaddock() {
    const { g } = this,
      runs: BoundaryRun[] = paddockFenceLines().map((p, i) => ({
        kind: BoundaryKind.ROUNDPOLE,
        p,
        heightM: HEIGHT_M[BoundaryKind.ROUNDPOLE],
        variant: 0,
        key: 'paddock-' + i,
        inward: 1,
      }));
    g.scene.add(...new PlotBoundaries(runs, { groundAt: g.groundAt }).meshes);
    const { x0, x1, z } = PADDOCK_GATE,
      gx = (x0 + x1) / 2,
      gate = new THREE.Mesh(inked(g.boxGeo(gateParts(x1 - x0))), g.paintMat);
    gate.position.set(gx, g.groundAt(gx, z), z);
    gate.castShadow = true;
    g.scene.add(gate);
    const trough = new THREE.Mesh(inked(g.boxGeo(troughParts())), g.paintMat),
      { x: tx, z: tz, h } = PADDOCK_TROUGH;
    trough.position.set(tx, g.groundAt(tx, tz), tz);
    trough.rotation.y = -h;
    trough.castShadow = true;
    g.scene.add(trough);
  }
}

// whether your body casts the sun's shadow: it does on foot and in a car (render/models.ts makes you the one person that does)
// What you wear and cast a shadow of its own (the rocket, worn-items.ts) is switched off with you and back on after; the
// rest leave theirs to the blob, and stay as they are. Only as you get on or off, not each frame in the saddle.
function castShadows(m: Person, on: boolean) {
  if (m.body.castShadow === on) return;
  m.body.castShadow = on;
  m.traverse(o => {
    if (!o.userData[WORN_FLAG]) return;
    if (!on && o.castShadow) {
      o.castShadow = false;
      o.userData[CAST_BEFORE_RIDE] = true;
    } else if (on && o.userData[CAST_BEFORE_RIDE]) {
      o.castShadow = true;
      delete o.userData[CAST_BEFORE_RIDE];
    }
  });
  for (const leg of m.legs) leg.castShadow = on;
  for (const arm of m.arms ?? []) arm.castShadow = on;
  for (const forearm of m.forearms ?? []) forearm.castShadow = on;
}
