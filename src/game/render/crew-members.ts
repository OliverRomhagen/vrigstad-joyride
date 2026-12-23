// The crews' members (?lab=crews, #704), drawn where their rules put them (sim/crews.ts's memberAt): standing in an arc
// behind their car's boot at their spot, walking to its doors as they set off and from them once they're back, and not
// drawn while the car cruises, behind its dark glass. Each is a cast walker (render/cast-mesh.ts) whose legs step as
// they move (cast-stride.ts). Drawn between the game's steps, as Knallen is (smoothing.ts), so their walks don't jump.
// A crew's gunner on its bass cannon (#2136) stands on the load bed behind the box's handlebar instead, legs still,
// turning with the turret as it is drawn, and drawn while the car cruises too.
import * as THREE from 'three';
import type { Car } from '#game/cars';
import type { CrewOut } from '#game/crews-lab';
import { memberAt, membersOut } from '#game/sim/crews';
import { bassBoxGunnerSpot } from './car-parts/bass-box';
import { type CastWalker, castWalker } from './cast-mesh';
import { CastStride, type StrideStyle } from './cast-stride';
import { type Pose, Smoothing } from './smoothing';

const FACE_TURN = Math.PI; // the cast faces +z, and a heading of 0 looks along −z
/** a member's amble to and from the car's doors */
const CREW_STRIDE: Readonly<StrideStyle> = {
  strideM: 0.7,
  legSwingRad: 0.35,
  paceMs: 1.4,
  shortestStep: 0.6,
  maxStrideRadS: 7,
};

export interface CrewMembersDeps {
  scene: THREE.Object3D;
  crews: readonly CrewOut[];
  groundAt(x: number, z: number): number;
  /** the game's drawn clock (s), for how far their legs step between frames */
  now(): number;
  /** whether a crew's gunner stands on its car's load bed (CrewsLab.rides) */
  rides(crew: CrewOut): boolean;
  /** how far a car's turret is drawn turned this frame (rad, as its `turretYaw`: BassBoxes.yawOf) */
  yawOf(car: Car): number;
  /** a car's model, once it has one */
  meshOf(car: Car): THREE.Object3D | undefined;
}

interface Drawn {
  readonly crew: CrewOut;
  readonly i: number;
  readonly walker: CastWalker;
  readonly stride: CastStride;
  /** where the rules put them as of the last step */
  readonly pose: Pose;
}

const _at: Pose = { x: 0, z: 0, h: 0 };
/** where a gunner on the bed is told they stand, every frame the same: their legs ease to standing, however the car moves */
const STILL = { x: Number.NaN, z: Number.NaN } as const; // no place: never a step from, or to, where they stood
const _scale = new THREE.Vector3();

export class CrewMembers {
  private readonly drawn: Drawn[] = [];
  private readonly poses: Pose[] = [];
  private readonly smoothing = new Smoothing();
  private readonly g: CrewMembersDeps;
  /** shown all on the first frame, wherever they are, so their ink is baked into the shared material while the page
   * loads rather than on the frame they first come into view (as knallen-meshes.ts does) */
  private drawnOnce = false;
  private lastS = -1;

  constructor(g: CrewMembersDeps) {
    this.g = g;
    for (const crew of g.crews)
      crew.def.members.forEach((person, i) => {
        const walker = castWalker(person);
        walker.root.visible = false;
        g.scene.add(walker.root);
        const pose = { x: crew.state.spot.x, z: crew.state.spot.z, h: 0 };
        this.poses.push(pose);
        this.drawn.push({ crew, i, walker, stride: new CastStride(walker, CREW_STRIDE), pose });
      });
  }

  /** Before each of the game's steps, so they are drawn between where a step starts and where it leaves them. */
  remember = () => this.smoothing.remember(this.poses);

  /** After each step: where the rules put each member now. */
  place = () => {
    for (const { crew, i, pose } of this.drawn) memberAt(crew.state, crew.def, crew.car ?? crew.state.spot, i, pose);
  };

  /** Each frame: `alpha` (0 to 1) of the way through the step after their last. */
  draw = (alpha: number) => {
    const t = this.g.now(),
      dt = this.lastS < 0 ? 0 : Math.max(0, t - this.lastS),
      all = !this.drawnOnce;
    this.lastS = t;
    this.drawnOnce = true;
    for (const { crew, i, walker, stride, pose } of this.drawn) {
      const root = walker.root;
      if (i === crew.def.gunner && this.standOnBed(crew, root)) {
        stride.step(STILL, dt);
        continue;
      }
      root.visible = all || (crew.car !== null && membersOut(crew.state));
      if (!root.visible) continue;
      this.smoothing.between(pose, alpha, _at);
      const lower = stride.step(_at, dt);
      root.position.set(_at.x, this.g.groundAt(_at.x, _at.z) - lower, _at.z);
      root.rotation.set(0, FACE_TURN - _at.h, 0);
    }
  };

  // the gunner, on the bed: on the spot behind the handlebar, as the car's model now stands, the frame's cars placed
  // already; whether they were put there
  private standOnBed(crew: CrewOut, root: THREE.Object3D): boolean {
    const mesh = crew.car && this.g.rides(crew) ? this.g.meshOf(crew.car) : undefined,
      spot = mesh ? bassBoxGunnerSpot(mesh) : null;
    if (!spot || !crew.car) return false;
    // the spot's parent is the turret: turned as drawn this frame here too, whichever frame update (bass-box-beat.ts's)
    // runs first
    if (spot.parent) spot.parent.rotation.y = this.g.yawOf(crew.car);
    spot.updateWorldMatrix(true, false);
    spot.matrixWorld.decompose(root.position, root.quaternion, _scale);
    root.visible = true;
    return true;
  }
}
