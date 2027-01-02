// Pastorn drawn where her rules have her (#719, pastorn.ts): strolling about the churchyard with her legs swinging, and
// her right hand up as she talks to you. Smoothed between the game's steps, as Galne Gunnar is (render/gunnar.ts). Reads
// the sim; never writes it.
import type * as THREE from 'three';
import { PastornPose as ArmPose, pastorn } from '#game/cast/pastorn';
import { type PastornAt, STROLL_MS } from '#game/pastorn';
import { type CastWalker, castWalker } from './cast-mesh';
import { CastStride, type StrideStyle } from './cast-stride';
import { bakeInkEdges } from './ink-edges';
import { type Pose, Smoothing } from './smoothing';
import { INK_CREASE_DEG } from './toon-style';

// her walk (cast-stride.ts): an older woman's shorter step than Gunnar's, full at her stroll
const PASTORN_STRIDE: Readonly<StrideStyle> = {
  strideM: 0.55,
  legSwingRad: 0.3,
  paceMs: STROLL_MS,
  shortestStep: 0.6,
  maxStrideRadS: 6,
};
const FACE_TURN = Math.PI; // the cast faces +z, and a heading of 0 looks along −z

/** What drawing her reads: her rules' state, the scene, the ground and a clock. */
export interface PastornMeshesDeps {
  scene: Pick<THREE.Object3D, 'add'>;
  /** where she is, as her rules have her: a getter, as her rules are made after her mesh */
  pose(): Readonly<PastornAt>;
  /** she is talking to you: her right hand up */
  talking(): boolean;
  groundAt(x: number, z: number): number;
  /** a clock in seconds, for her stride */
  nowS(): number;
}

const _at: Pose = { x: 0, z: 0, h: 0 };

/** Pastorn's two looks, at rest and talking, each with its legs apart to swing: the one she wears shows. */
export class PastornMeshes {
  private readonly g: PastornMeshesDeps;
  private readonly looks: Record<ArmPose, { walker: CastWalker; stride: CastStride }>;
  private readonly smoothing = new Smoothing();
  private remembered: readonly Readonly<PastornAt>[] = [];
  private lastS = -1;

  constructor(g: PastornMeshesDeps) {
    this.g = g;
    const look = (arm: ArmPose) => {
      const walker = castWalker(pastorn(arm));
      // baked now, as Gunnar's are: the toon style would otherwise bake them the first frame she shows
      for (const m of [walker.body, ...walker.legs]) bakeInkEdges(m.geometry, INK_CREASE_DEG);
      g.scene.add(walker.root);
      return { walker, stride: new CastStride(walker, PASTORN_STRIDE) };
    };
    this.looks = { [ArmPose.AT_REST]: look(ArmPose.AT_REST), [ArmPose.TALKING]: look(ArmPose.TALKING) };
  }

  /** Before each of the game's steps, so she is drawn between where it starts and where it leaves her. */
  remember = () => {
    if (!this.remembered.length) this.remembered = [this.g.pose()];
    this.smoothing.remember(this.remembered);
  };

  /** Each frame: `alpha` (0 to 1) of the way through the step after her last. */
  draw = (alpha: number) => {
    const t = this.g.nowS(),
      dt = this.lastS < 0 ? 0 : Math.max(0, t - this.lastS);
    this.lastS = t;
    this.smoothing.between(this.g.pose(), alpha, _at);
    const talking = this.g.talking(),
      shown = this.looks[talking ? ArmPose.TALKING : ArmPose.AT_REST],
      hidden = this.looks[talking ? ArmPose.AT_REST : ArmPose.TALKING];
    hidden.walker.root.visible = false;
    const r = shown.walker.root;
    r.visible = true;
    // lowered as her legs swing, so a foot stays on the ground
    // both strides step, so the look that comes in mid-walk swings as the one that goes did
    const lower = shown.stride.step(_at, dt);
    hidden.stride.step(_at, dt);
    r.position.set(_at.x, this.g.groundAt(_at.x, _at.z) - lower, _at.z);
    r.rotation.y = FACE_TURN - _at.h;
  };
}
