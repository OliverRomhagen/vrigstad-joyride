// An RC toy drawn from its parts (#2079, lab rc): each part a piece of its own, bolted on at its chassis's fitting point
// for its slot (sim/toy-fits.ts), with one galvanised clamp wherever a part meets the body and each part in its own paint,
// so a part taken from another toy looks borrowed. The plane, the helicopter and the RC car's motor hold one of these.
// What turns (a propeller, a rotor) turns here, with the motor's power. Reads the build, never writes it.
import * as THREE from 'three';
import type { BoxPart } from '#game/box-part';
import { type Fit, FitDrive, type FitSlot, type FitStand, fitOf } from '#game/sim/toy-fits';
import { sameParts, type ToyBuild, ToySlot } from '#game/sim/toy-parts';
import { bakeInkEdges } from './ink-edges';
import { boxGeo, cached, paintMat } from './models';
import { FULL_TURNS_PER_S, spinStep } from './spin-step';
import { INK_CREASE_DEG } from './toon-style';

/** The axis a piece turns about, in its part's own frame. */
export const SpinAxis = { X: 'x', Y: 'y', Z: 'z' } as const;
type SpinAxis = (typeof SpinAxis)[keyof typeof SpinAxis];

/** A piece of a part that turns with the motor: its boxes about its own axis, at `at` in the part's frame. */
interface SpinLook {
  readonly pieces: readonly BoxPart[];
  readonly at: readonly [x: number, y: number, z: number];
  readonly axis: SpinAxis;
  /** 1 or −1: the way it turns; a coaxial rotor's two turn opposite ways */
  readonly dir: 1 | -1;
  /** rad it starts turned, so two blades over each other don't start as one */
  readonly startRad?: number;
  /** m from its axis to its blades' tips: a guard round it is this far out and a little more */
  readonly reachM: number;
}

/**
 * What a part looks like, in its own frame: a chassis in the toy's frame (nose towards −z, its wheels' or skids' bottom
 * at y 0); any other part from its fitting point, facing −z, where a motor pulls (a fit that pushes or lifts turns it).
 */
interface PartLook {
  readonly pieces: readonly BoxPart[];
  readonly spins?: readonly SpinLook[];
}

/** the one clamp every part is bolted on with: galvanised steel, the same on every toy */
const CLAMP = '#8a8f93';
const DARK = '#2b2b2b',
  TYRE = '#1c1c1c',
  GLASS = '#1a2430',
  YELLOW = '#f2c230',
  RED = '#d8262c',
  TAPE = '#1c1c1c';
const TRAINER = '#e4ddcb', // off-white, as a kit's plastic
  GLIDER = '#8fa9bf', // a dusty blue under bare canvas
  CANVAS = '#cfc6ae', // unpainted doped canvas
  HELI = '#2a6fd0';
/** a can a part turns at its front sits this far back, behind its clamp, so the clamp is what meets the body */
const CLAMP_D = 0.015;

/** Each part's look, by its part id. The buggy has none: the RC car's own body is its chassis (render/models.ts). */
export const PART_LOOKS: Readonly<Record<string, PartLook>> = {
  // the high-wing trainer: its body, wing, tail and gear; the motor brings its own cowling to the nose
  trainer: {
    pieces: [
      [0.09, 0.1, 0.62, 0, 0.2, -0.04, TRAINER], // fuselage
      [0.07, 0.07, 0.24, 0, 0.21, 0.37, TRAINER], // its tail boom, narrower
      [0.07, 0.05, 0.116, 0, 0.27, -0.16, GLASS], // canopy, its front 2 mm short of the wing's leading edge
      [1.2, 0.02, 0.2, 0, 0.29, -0.12, YELLOW], // wing
      [0.102, 0.025, 0.204, -0.551, 0.29, -0.12, RED], // wing tips, 2 mm past the wing's ends, edges and faces
      [0.102, 0.025, 0.204, 0.551, 0.29, -0.12, RED],
      [0.012, 0.05, 0.012, -0.05, 0.25, -0.12, DARK], // wing struts
      [0.012, 0.05, 0.012, 0.05, 0.25, -0.12, DARK],
      [0.42, 0.015, 0.12, 0, 0.22, 0.45, YELLOW], // tailplane
      [0.015, 0.16, 0.13, 0, 0.31, 0.45, RED], // fin
      [0.012, 0.15, 0.012, -0.08, 0.08, -0.2, DARK], // main gear legs
      [0.012, 0.15, 0.012, 0.08, 0.08, -0.2, DARK],
      [0.03, 0.08, 0.08, -0.09, 0.04, -0.2, TYRE], // main wheels
      [0.03, 0.08, 0.08, 0.09, 0.04, -0.2, TYRE],
      [0.01, 0.12, 0.01, 0, 0.1, 0.5, DARK], // tail wheel's leg, down to the ground
      [0.02, 0.04, 0.04, 0, 0.02, 0.5, TYRE], // tail wheel
    ],
  },
  // the glider: a slim body low on a belly skid, under a long canvas wing taped black at the tips, and a longer tail
  glider: {
    pieces: [
      [0.02, 0.02, 0.3, 0, 0.01, -0.08, DARK], // belly skid
      [0.07, 0.07, 0.56, 0, 0.055, -0.08, GLIDER], // fuselage
      [0.05, 0.025, 0.12, 0, 0.0975, -0.24, GLASS], // canopy, low enough for the racing propeller's blades
      [0.04, 0.04, 0.36, 0, 0.06, 0.38, GLIDER], // tail boom
      [1.7, 0.015, 0.13, 0, 0.0985, -0.08, CANVAS], // wing, on the fuselage's top
      [0.082, 0.019, 0.134, -0.811, 0.0985, -0.08, TAPE], // tape at the tips, 2 mm past the wing all round
      [0.082, 0.019, 0.134, 0.811, 0.0985, -0.08, TAPE],
      [0.36, 0.012, 0.09, 0, 0.086, 0.52, CANVAS], // tailplane
      [0.012, 0.13, 0.1, 0, 0.15, 0.52, CANVAS], // fin
      [0.016, 0.034, 0.104, 0, 0.2, 0.52, TAPE], // tape at its top, 2 mm past the fin
    ],
  },
  // the coaxial helicopter's body, skids and tail; its tail rotor turns with the collective
  heli: {
    pieces: [
      [0.1, 0.11, 0.18, 0, 0.1, -0.03, HELI], // cabin
      [0.09, 0.07, 0.07, 0, 0.09, -0.135, GLASS], // the bubble at the nose
      [0.08, 0.04, 0.1, 0, 0.165, 0.0, HELI], // the hump the rotor's mast is clamped on
      [0.03, 0.03, 0.22, 0, 0.12, 0.17, HELI], // tail boom
      [0.012, 0.08, 0.05, 0, 0.155, 0.28, YELLOW], // fin
      [0.1, 0.01, 0.04, 0, 0.132, 0.25, YELLOW], // tailplane, 2 mm over the boom's top
      [0.012, 0.04, 0.012, -0.045, 0.025, -0.07, DARK], // skid legs
      [0.012, 0.04, 0.012, 0.045, 0.025, -0.07, DARK],
      [0.012, 0.04, 0.012, -0.045, 0.025, 0.04, DARK],
      [0.012, 0.04, 0.012, 0.045, 0.025, 0.04, DARK],
      [0.012, 0.012, 0.22, -0.05, 0.006, -0.015, DARK], // skids
      [0.012, 0.012, 0.22, 0.05, 0.006, -0.015, DARK],
      [0.104, 0.02, 0.184, 0, 0.065, -0.03, YELLOW], // a yellow stripe round the cabin, 2 mm proud of it
      [0.27, 0.012, 0.045, 0, 0.098, -0.05, DARK], // the stub wing across the cabin, the pylons under its ends
    ],
    spins: [
      // on the right of the fin, at the boom's end
      {
        pieces: [[0.006, 0.08, 0.014, 0, 0, 0, DARK]],
        at: [0.01, 0.135, 0.29],
        axis: SpinAxis.X,
        dir: 1,
        reachM: 0.04,
      },
    ],
  },
  // a motor can in the trainer's yellow, so on another toy it reads as borrowed from it, behind a two-blade propeller
  // and a pale spinner
  propeller: {
    pieces: [
      [0.077, 0.077, CLAMP_D, 0, 0, -CLAMP_D / 2, CLAMP],
      [0.07, 0.07, 0.06, 0, 0, -CLAMP_D - 0.03, YELLOW],
    ],
    spins: [
      {
        pieces: [
          [0.26, 0.025, 0.012, 0, 0, 0, DARK],
          [0.03, 0.03, 0.03, 0, 0, -0.01, '#dcdcd6'], // spinner
        ],
        at: [0, 0, -0.09],
        axis: SpinAxis.Z,
        dir: 1,
        reachM: 0.13,
      },
    ],
  },
  // a bigger, scuffed red can, longer blades with orange tips (turning, an orange ring) and a brass spinner
  'racing-propeller': {
    pieces: [
      [0.11, 0.11, CLAMP_D, 0, 0, -CLAMP_D / 2, CLAMP],
      [0.1, 0.1, 0.1, 0, 0, -CLAMP_D - 0.05, '#b8322a'],
      [0.104, 0.03, 0.05, 0, 0.03, -CLAMP_D - 0.06, '#7e2420'], // a scuff, worn dark, 2 mm proud of the can
    ],
    spins: [
      {
        pieces: [
          [0.24, 0.025, 0.012, 0, 0, 0, DARK],
          [0.04, 0.026, 0.013, -0.14, 0, 0, '#ff7a1a'], // orange tips
          [0.04, 0.026, 0.013, 0.14, 0, 0, '#ff7a1a'],
          [0.035, 0.035, 0.035, 0, 0, -0.014, '#b8902e'], // brass spinner, its back 2.5 mm inside the blades' so the two don't flicker
        ],
        at: [0, 0, -0.13],
        axis: SpinAxis.Z,
        dir: 1,
        reachM: 0.16,
      },
    ],
  },
  // a small silver can on its side, strapped down by its middle, its dark end cap to the back
  'can-motor': {
    pieces: [
      [0.05, 0.05, 0.07, 0, 0, 0, '#c9ccd0'],
      [0.04, 0.04, 0.008, 0, 0, 0.039, DARK],
      [0.056, 0.056, CLAMP_D, 0, 0, 0, CLAMP],
    ],
  },
  // the mast up from a collar on the hump, and two rotors on it turning opposite ways
  rotor: {
    pieces: [
      [0.03, 0.03, CLAMP_D, 0, 0, -CLAMP_D / 2, CLAMP],
      [0.012, 0.012, 0.06, 0, 0, -0.03, DARK], // mast
    ],
    spins: [
      {
        pieces: [
          [0.46, 0.035, 0.006, 0, 0, 0, DARK],
          [0.025, 0.025, 0.015, 0, 0, 0, YELLOW], // hub
        ],
        at: [0, 0, -0.015],
        axis: SpinAxis.Z,
        dir: 1,
        reachM: 0.23,
      },
      {
        pieces: [
          [0.46, 0.035, 0.006, 0, 0, 0, DARK],
          [0.025, 0.025, 0.015, 0, 0, 0, YELLOW],
        ],
        at: [0, 0, -0.05],
        axis: SpinAxis.Z,
        dir: -1,
        startRad: 0.8,
        reachM: 0.23,
      },
    ],
  },
  // a tube of rockets from its mouth back, its red nose cones showing, and the clamp up to the stub wing over it
  'rocket-pod': {
    pieces: [
      [0.032, 0.032, 0.11, 0, 0, 0.055, DARK],
      [0.026, 0.026, 0.006, 0, 0, 0.001, '#d8342c'], // the rockets' noses in the mouth, 2 mm proud of it
      [0.02, 0.028 - 0.016 + CLAMP_D, 0.03, 0, 0.016 + (0.028 - 0.016 + CLAMP_D) / 2 - 0.001, 0.05, CLAMP],
    ],
  },
  // a fatter, shorter pod in gegga's pink with a dark seeker's eye at its nose, so homing reads apart from straight
  'homing-pod': {
    pieces: [
      [0.036, 0.036, 0.09, 0, 0, 0.045, '#ff3b6b'],
      [0.022, 0.022, 0.012, 0, 0, -0.004, DARK], // the seeker
      [0.02, 0.028 - 0.018 + CLAMP_D, 0.03, 0, 0.018 + (0.028 - 0.018 + CLAMP_D) / 2 - 0.001, 0.045, CLAMP],
    ],
  },
  // a barrel from the muzzle back, a hopper of gegga under it, and the clamp up to the wing over it
  'gegga-gun': {
    pieces: [
      [0.022, 0.022, 0.15, 0, 0, 0.075, DARK],
      [0.034, 0.03, 0.05, 0, -0.024, 0.0975, '#ff3b6b'], // gegga's pink
      [0.03, CLAMP_D, 0.035, 0, 0.011 + CLAMP_D / 2, 0.07, CLAMP],
    ],
  },
};

/** m apart a stand's two posts are, either side of the middle, and how thick they and a guard's bars are */
const POST_X_M = 0.03;
export const BAR_M = 0.012;
/** m a guard reaches past a propeller's tips */
export const GUARD_GAP_M = 0.02;

/**
 * m a stand holds its part's axis over the fit: the fit's own height, or higher where the blades, and a guard's gap round
 * them and its bar's thickness, would reach down past the body's surface under it (the racing propeller on the buggy's wing).
 */
function standHeightM(spin: SpinLook, stand: FitStand) {
  const belowAxisM = spin.reachM + (stand.guarded ? GUARD_GAP_M + BAR_M / 2 : 0); // a guard's bottom bar's underside
  return Math.max(stand.heightM, belowAxisM - stand.footM);
}

/**
 * A stand for `look` at a fit: two posts from the body up to its axis, clamped where they meet the body, under the middle
 * of its can, and a square guard round its blades when the fit is guarded, held to the posts.
 */
function standPieces(look: PartLook, stand: FitStand): BoxPart[] {
  const spin = look.spins?.find(s => s.axis === SpinAxis.Z);
  if (!spin) return [];
  const zs = look.pieces.map(p => p[5]),
    postZ = (Math.min(...zs) + Math.max(...zs)) / 2,
    tall = standHeightM(spin, stand) + stand.footM,
    pieces: BoxPart[] = [
      [BAR_M, tall, BAR_M, -POST_X_M, -tall / 2, postZ, DARK],
      [BAR_M, tall, BAR_M, POST_X_M, -tall / 2, postZ, DARK],
      [POST_X_M * 2 + 0.02, CLAMP_D, 0.03, 0, -tall + CLAMP_D / 2, postZ, CLAMP],
    ];
  if (!stand.guarded) return pieces;
  const s = (spin.reachM + GUARD_GAP_M) * 2,
    z = spin.at[2];
  pieces.push(
    [s + BAR_M, BAR_M, BAR_M, 0, s / 2, z, CLAMP],
    [s + BAR_M, BAR_M, BAR_M, 0, -s / 2, z, CLAMP],
    [BAR_M, s, BAR_M, -s / 2, 0, z, CLAMP],
    [BAR_M, s, BAR_M, s / 2, 0, z, CLAMP],
    // the guard's bottom bar held to the posts
    [BAR_M, BAR_M, Math.abs(z - postZ), -POST_X_M, -s / 2, (z + postZ) / 2, CLAMP],
    [BAR_M, BAR_M, Math.abs(z - postZ), POST_X_M, -s / 2, (z + postZ) / 2, CLAMP],
  );
  return pieces;
}

/**
 * Geometry built once for the page's life, its ink baked at once: a part put on mid-game shows with its ink from its
 * first frame, where the toon style would bake it only once drawn.
 */
const inkedGeo = (key: string, pieces: () => readonly BoxPart[]) =>
  cached(key, () => {
    const g = boxGeo([...pieces()]);
    bakeInkEdges(g, INK_CREASE_DEG);
    return g;
  });

/** A piece that turns, as drawn: its mesh, how it turns, and its angle now (rad), kept within a turn. */
type Spinning = { mesh: THREE.Mesh; axis: SpinAxis; dir: 1 | -1; angle: number };

/** One slot's group on the toy, and what is in it: the chassis's and the part's ids it was drawn for. */
type Slot = { group: THREE.Group; drawn: string | null; spins: Spinning[] };

const NO_SPINS: Spinning[] = [];

/** Turns and places a slot's group as its fit says: at its point, a pusher turned round, a lifter turned up. */
function placeAt(group: THREE.Group, fit: Fit, look: PartLook) {
  const pusher = look.spins?.find(s => s.axis === SpinAxis.Z),
    raised = fit.stand && pusher ? standHeightM(pusher, fit.stand) : 0;
  group.position.set(fit.at[0], fit.at[1] + raised, fit.at[2]);
  group.rotation.set(fit.drive === FitDrive.LIFT ? Math.PI / 2 : 0, fit.drive === FitDrive.PUSH ? Math.PI : 0, 0);
}

/**
 * A toy's parts as drawn: a group for each slot under `holder` (the plane's or the helicopter's root, or the RC car's
 * sprung body), which `build` fills with the parts' pieces at their fits, and the pieces that turn. A part changed
 * clears its slot and puts the new one's meshes in: the geometry and paint are shared and kept, and each old mesh's
 * own dispose event frees what the renderer holds for it.
 */
export class ToyParts {
  private readonly slots: Record<ToySlot, Slot>;
  private readonly slotList: readonly Slot[]; // the slots in a list, made once: the frame's loops make none
  private built: ToyBuild | null = null;
  private readonly chassisShadow: boolean;

  /** Under `holder`; the chassis casts a shadow when `chassisShadow`, as a body does, and the parts never. */
  constructor(holder: THREE.Object3D, chassisShadow = true) {
    this.chassisShadow = chassisShadow;
    const slot = (): Slot => {
      const group = new THREE.Group();
      holder.add(group);
      return { group, drawn: null, spins: NO_SPINS };
    };
    this.slots = {
      [ToySlot.CHASSIS]: slot(),
      [ToySlot.MOTOR]: slot(),
      [ToySlot.LEFT_MOUNT]: slot(),
      [ToySlot.RIGHT_MOUNT]: slot(),
      [ToySlot.LEFT_PYLON]: slot(),
      [ToySlot.RIGHT_PYLON]: slot(),
    };
    this.slotList = Object.values(this.slots);
  }

  /** Draws `build`'s parts, each slot again only when its part or the chassis it fits on changed. */
  build(build: ToyBuild) {
    if (this.built && (build === this.built || sameParts(build, this.built))) return;
    this.built = build;
    const chassis = build[ToySlot.CHASSIS];
    for (const slot of Object.values(ToySlot)) {
      const id = build[slot],
        drawn = id === undefined ? null : `${chassis}|${id}`;
      if (drawn === this.slots[slot].drawn) continue;
      this.fill(slot, chassis, id);
      this.slots[slot].drawn = drawn;
    }
  }

  private fill(slot: ToySlot, chassis: string | undefined, id: string | undefined) {
    const s = this.slots[slot],
      look = id === undefined ? undefined : PART_LOOKS[id],
      fit = slot === ToySlot.CHASSIS ? null : fitOf(chassis, slot as FitSlot);
    // the renderer's objects for a mesh listen on its shared geometry and paint, so only its own dispose event frees them
    for (const o of s.group.children) o.dispose();
    s.group.clear();
    s.spins = NO_SPINS;
    if (!id || !look || (slot !== ToySlot.CHASSIS && !fit)) return;
    if (fit) placeAt(s.group, fit, look);
    // a stand never moves on its can, so it is in the part's own geometry: one draw call for the two
    const stand = fit?.stand ? standPieces(look, fit.stand) : [];
    const body = new THREE.Mesh(
      stand.length
        ? inkedGeo(`toy-part:${id}:stood-on:${chassis}`, () => [...look.pieces, ...stand])
        : inkedGeo(`toy-part:${id}`, () => look.pieces),
      paintMat,
    );
    body.castShadow = slot === ToySlot.CHASSIS && this.chassisShadow;
    s.group.add(body);
    s.spins = (look.spins ?? []).map((spin, i) => {
      const mesh = new THREE.Mesh(
        inkedGeo(`toy-part:${id}:spin${i}`, () => spin.pieces),
        paintMat,
      );
      mesh.position.set(...spin.at);
      mesh.rotation[spin.axis] = spin.startRad ?? 0;
      s.group.add(mesh);
      return { mesh, axis: spin.axis, dir: spin.dir, angle: spin.startRad ?? 0 };
    });
  }

  /** Turns what turns on by `dt` s at `share` of its full turns (the throttle, or what the air gives it). */
  update(share: number, dt: number) {
    for (const s of this.slotList)
      for (const p of s.spins) {
        p.angle = spinStep(p.angle, share * FULL_TURNS_PER_S * p.dir, dt);
        p.mesh.rotation[p.axis] = p.angle;
      }
  }

  /** Holds every piece that turns at `angle` (rad): a broken helicopter's blades along its body. */
  rest(angle: number) {
    for (const s of this.slotList)
      for (const p of s.spins) {
        p.angle = angle;
        p.mesh.rotation[p.axis] = angle;
      }
  }

  /** For tests: the meshes in each slot, where it is fitted, and how many of its meshes turn. */
  // fallow-ignore-next-line unused-class-member
  get drawn() {
    return Object.fromEntries(
      Object.entries(this.slots).map(([slot, s]) => [
        slot,
        { meshes: s.group.children as THREE.Mesh[], spins: s.spins.length, at: s.group.position },
      ]),
    ) as Record<ToySlot, { meshes: THREE.Mesh[]; spins: number; at: THREE.Vector3 }>;
  }
}
