// The crews' members (?lab=crews, #704), drawn where their rules put them (sim/crews.ts's memberAt): standing in an arc
// behind their car's boot at their spot, walking to its doors as they set off and from them once they're back, and not
// drawn while the car cruises, behind its dark glass. Each is a cast walker (render/cast-mesh.ts) whose legs step as
// they move (cast-stride.ts).
import type * as THREE from 'three';
import type { CrewOut } from '#game/crews-lab';
import { memberAt, membersOut, type Pose } from '#game/sim/crews';
import { type CastWalker, castWalker } from './cast-mesh';
import { CastStride, type StrideStyle } from './cast-stride';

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
}

interface Drawn {
  readonly crew: CrewOut;
  readonly i: number;
  readonly walker: CastWalker;
  readonly stride: CastStride;
}

const _at: Pose = { x: 0, z: 0, h: 0 };

export class CrewMembers {
  private readonly drawn: Drawn[] = [];
  private readonly g: CrewMembersDeps;

  constructor(g: CrewMembersDeps) {
    this.g = g;
    for (const crew of g.crews)
      crew.def.members.forEach((person, i) => {
        const walker = castWalker(person);
        walker.root.visible = false;
        g.scene.add(walker.root);
        this.drawn.push({ crew, i, walker, stride: new CastStride(walker, CREW_STRIDE) });
      });
  }

  /** Places every member for this frame, `dt` s after the last. */
  draw = (dt: number) => {
    for (const { crew, i, walker, stride } of this.drawn) {
      const { state, def, car } = crew,
        root = walker.root;
      root.visible = car !== null && membersOut(state);
      if (!root.visible) continue;
      memberAt(state, def, car ?? state.spot, i, _at);
      const lower = stride.step(_at, dt);
      root.position.set(_at.x, this.g.groundAt(_at.x, _at.z) - lower, _at.z);
      root.rotation.y = FACE_TURN - _at.h;
    }
  };
}
