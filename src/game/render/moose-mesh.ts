// Draws the moose around the player (src/game/moose.ts): one mesh of the drafted älg (cast/moose.ts) and a blob shadow for each, on the ground,
// drawn between the game's last two steps as the cats and the yard dog are. Reads the moose; never writes them.
import * as THREE from 'three';
import { MOOSE_PARTS } from '#game/cast/moose';
import type { Moose } from '#game/moose';
import type { CatMeshMaker } from './cat-meshes';
import { type Pose, Smoothing } from './smoothing';

const BOB_M = 0.07; // how far a walking or fleeing moose bobs up with each step (m)
const BLOB_Y_M = 0.06; // a blob shadow's height above what it lies on (render/models.ts)
const NOSE_TURN = Math.PI;
// the blob under the four hooves (cast/moose.ts: they stand from z -1.26 to 0.25), not under the middle of the body (m)
const BLOB_W_M = 0.8,
  BLOB_L_M = 1.8,
  BLOB_Z_M = -0.5; // the cast draws the nose along +z, and a heading of 0 looks along -z

/** What drawing the moose needs: the shared box geometry, paint and blob, and the herd to draw. */
export interface MooseMeshDeps extends CatMeshMaker {
  scene: THREE.Scene;
  groundAt(x: number, z: number): number;
  herd: { readonly moose: readonly Moose[] };
}

/** One moose's mesh, and its blob shadow. */
interface Drawn {
  mesh: THREE.Mesh;
  shadow: THREE.Object3D; // its blob, a child of the mesh, held on the ground as it bobs
}

const _at: Pose = { x: 0, z: 0, h: 0 };

/** Keeps a mesh for each moose in the herd, and puts it where its moose is. */
export class MooseMesh {
  private readonly g: MooseMeshDeps;
  private readonly drawn = new Map<Moose, Drawn>();
  private readonly smoothing = new Smoothing();

  constructor(g: MooseMeshDeps) {
    this.g = g;
  }

  /** Before each of the game's steps, so each moose is drawn between where the step starts and where it leaves it. */
  remember = () => this.smoothing.remember(this.g.herd.moose);

  /** Each frame: `alpha` (0 to 1) of the way through the step after each moose's last. */
  draw = (alpha: number) => {
    const { groundAt, herd } = this.g,
      { drawn } = this,
      { moose } = herd;
    for (const [m, d] of drawn)
      if (!moose.includes(m)) {
        d.mesh.removeFromParent(); // despawned: the geometry is shared in geoCache, so only the mesh goes
        drawn.delete(m);
      }
    for (const m of moose) {
      let d = drawn.get(m);
      if (!d) {
        d = this.makeMesh(m);
        drawn.set(m, d);
      }
      this.smoothing.between(m, alpha, _at);
      const { mesh, shadow } = d;
      const bob = m.speed ? Math.abs(Math.sin(m.phase)) * BOB_M : 0;
      mesh.position.set(_at.x, groundAt(_at.x, _at.z) + bob, _at.z);
      mesh.rotation.set(0, NOSE_TURN - _at.h, 0);
      shadow.position.y = BLOB_Y_M - bob / m.size; // in the mesh's scaled space: held on the ground as it bobs
    }
  };

  private makeMesh(m: Moose): Drawn {
    const g = this.g;
    g.geoCache.moose ||= g.boxGeo(MOOSE_PARTS);
    // no real shadow, as the cats: the blob grounds it
    const mesh = new THREE.Mesh(g.geoCache.moose, g.paintMat);
    mesh.rotation.order = 'YXZ';
    mesh.scale.setScalar(m.size);
    const shadow = g.blob(mesh, BLOB_W_M, BLOB_L_M);
    shadow.position.z = BLOB_Z_M; // a child of the mesh, so it turns with it
    g.scene.add(mesh);
    return { mesh, shadow };
  }
}
