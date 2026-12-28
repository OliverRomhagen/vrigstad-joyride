// Galne Gunnar drawn where his rules have him (#2677, gillet-host.ts): at his spot in the range's pavilion, walking home
// to the club's cottage at closing with his legs swinging, and stepping in through its door, which render/range-grounds.ts
// swings. Smoothed between the game's steps, as Plåt-Pelle is (render/skroten.ts). Reads the sim; never writes it.
import type * as THREE from 'three';
import { gunnar } from '#game/cast/gunnar';
import { GILLET_WALK_MS } from '#game/gillet-host';
import type { Doorway } from '#game/home-walk';
import { castWalker } from './cast-mesh';
import { CastStride, type StrideStyle } from './cast-stride';
import { bakeInkEdges } from './ink-edges';
import { type Pose, Smoothing } from './smoothing';
import { INK_CREASE_DEG } from './toon-style';

// his walk (cast-stride.ts): a tall man's longer step than Pelle's, full at his pace
const GUNNAR_STRIDE: Readonly<StrideStyle> = {
  strideM: 0.7,
  legSwingRad: 0.35,
  paceMs: GILLET_WALK_MS,
  shortestStep: 0.6,
  maxStrideRadS: 7,
};
const FACE_TURN = Math.PI, // the cast faces +z, and a heading of 0 looks along −z
  THROUGH_M = 1.1; // he steps this far in from his spot outside the cottage's door, through the wall and out of sight

/** What drawing him reads: his rules' state, the scene, what he stands on, and a clock. */
export interface GunnarMeshesDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  /** where he is, as his rules have him: a getter, as his rules are made after his mesh */
  host(): Readonly<Pose & { indoors: number }>;
  /** the cottage's door, which he steps in through */
  doorway: Doorway;
  /** what he stands on: the ground, the pavilion's floor, the cottage's step (m) */
  standAt(x: number, z: number): number;
  /** a clock in seconds, for his stride */
  nowS(): number;
}

/** Galne Gunnar's mesh, his legs apart to swing. */
export class GunnarMeshes {
  private readonly g: GunnarMeshesDeps;
  private readonly root: THREE.Group;
  private readonly stride: CastStride;
  private readonly smoothing = new Smoothing();
  private readonly doorIn: { x: number; z: number }; // the way into the cottage through its door (a unit vector)
  private remembered: readonly Pose[] = []; // him, as the one thing smoothing remembers: read at the first step
  private lastS = -1;

  constructor(g: GunnarMeshesDeps) {
    this.g = g;
    const walker = castWalker(gunnar());
    // baked now, as Lillebror's are: the toon style would otherwise bake them the first frame he shows
    for (const m of [walker.body, ...walker.legs]) bakeInkEdges(m.geometry, INK_CREASE_DEG);
    this.root = walker.root;
    this.stride = new CastStride(walker, GUNNAR_STRIDE);
    g.scene.add(this.root);
    const { out, look } = g.doorway,
      d = Math.hypot(look.x - out.x, look.z - out.z);
    this.doorIn = { x: (look.x - out.x) / d, z: (look.z - out.z) / d };
  }

  /** Before each of the game's steps, so he is drawn between where it starts and where it leaves him. */
  remember = () => {
    if (!this.remembered.length) this.remembered = [this.g.host()];
    this.smoothing.remember(this.remembered);
  };

  /** Each frame: `alpha` (0 to 1) of the way through the step after his last. */
  draw = (alpha: number) => {
    const o = this.g.host(),
      t = this.g.nowS(),
      dt = this.lastS < 0 ? 0 : Math.max(0, t - this.lastS);
    this.lastS = t;
    this.smoothing.between(o, alpha, _at);
    // in the door: stepping through it, in from his spot outside, at a walk
    const x = _at.x + this.doorIn.x * o.indoors * THROUGH_M,
      z = _at.z + this.doorIn.z * o.indoors * THROUGH_M,
      r = this.root;
    r.visible = o.indoors < 1;
    if (!r.visible) return;
    _stepAt.x = x;
    _stepAt.z = z;
    // lowered as his legs swing, so a foot stays on the ground
    r.position.set(x, this.g.standAt(x, z) - this.stride.step(_stepAt, dt), z);
    r.rotation.y = FACE_TURN - _at.h;
  };
}

const _at: Pose = { x: 0, z: 0, h: 0 }; // where he is drawn this frame
const _stepAt = { x: 0, z: 0 }; // where he steps this frame: there, or in the cottage's door
