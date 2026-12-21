// Draws Knallen, Dragen and Draugr (?lab=knallen, src/game/knallen-lab.ts): the drafted three (cast/knallen.ts) as one
// inked mesh each, put where the round and the night put them, drawn between the game's steps as the moose are. Dragen by
// day and Draugr by night are never out together: the one turns into the other at the camp.
import type * as THREE from 'three';
import { DRAGEN, DRAUGR, KnallenCastId, knallen } from '#game/cast/knallen';
import { type Draugr, DraugrState, KnallenActivity, type RoundPose } from '#game/knallen-round';
import { castMesh } from './cast-mesh';
import { type Pose, Smoothing } from './smoothing';

const FACE_TURN = Math.PI; // the cast faces +z, and a heading of 0 looks along −z
const BOB_M = 0.04, // how far each step lifts them (m)
  STRIDE_M = 0.7; // a step's length (m): two bobs a stride

/** What drawing the three needs. */
export interface KnallenMeshDeps {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  pose: Readonly<RoundPose>;
  draugr: Readonly<Draugr>;
}

const _at: Pose = { x: 0, z: 0, h: 0 };

/** The three meshes, made once. */
export class KnallenMeshes {
  private readonly g: KnallenMeshDeps;
  private readonly smoothing = new Smoothing();
  private readonly meshes: Record<KnallenCastId, THREE.Mesh>;

  constructor(g: KnallenMeshDeps) {
    this.g = g;
    this.meshes = {
      [KnallenCastId.KNALLEN]: castMesh(knallen()),
      [KnallenCastId.DRAGEN]: castMesh(DRAGEN),
      [KnallenCastId.DRAUGR]: castMesh(DRAUGR),
    };
    for (const [id, m] of Object.entries(this.meshes)) {
      m.name = id;
      g.scene.add(m);
    }
  }

  /** Before each of the game's steps, so they are drawn between where a step starts and where it leaves them. */
  remember = () => {
    const { pose, draugr } = this.g;
    this.smoothing.remember([pose, pose.dragen, draugr]);
  };

  /** Each frame: `alpha` (0 to 1) of the way through the step after their last. */
  draw = (alpha: number) => {
    const { pose, draugr } = this.g,
      walking = pose.activity === KnallenActivity.WALK;
    this.place(KnallenCastId.KNALLEN, pose, alpha, walking ? pose.walked : 0);
    this.place(KnallenCastId.DRAGEN, pose.dragen, alpha, walking ? pose.walked : 0);
    this.meshes[KnallenCastId.DRAGEN].visible = !pose.night;
    const out = draugr.state !== DraugrState.AWAY;
    this.meshes[KnallenCastId.DRAUGR].visible = out;
    if (out) this.place(KnallenCastId.DRAUGR, draugr, alpha, draugr.speed > 0 ? draugr.walked : 0);
  };

  // mesh `id` where `p` is drawn this frame, bobbing with each step while `walked` runs on
  private place(id: KnallenCastId, p: Readonly<Pose>, alpha: number, walked: number) {
    const m = this.meshes[id];
    this.smoothing.between(p, alpha, _at);
    const bob = walked ? Math.abs(Math.sin((walked / STRIDE_M) * Math.PI)) * BOB_M : 0;
    m.position.set(_at.x, this.g.groundAt(_at.x, _at.z) + bob, _at.z);
    m.rotation.y = FACE_TURN - _at.h;
  }
}
