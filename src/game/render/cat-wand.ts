// The cat wand (#1892), while you play with your cat (cat-wand.ts): a stick from your right hand to where the game holds
// its tip, the string hanging from that (#1904), and the feather on its end. Rendering only: reads the wand, writes no
// rules.
import * as THREE from 'three';
import { underDeck, type WandGround } from '#game/cat-wand';
import type { Rope } from '#game/sim/rope';
import { INK_FLAG } from './ink-flag';
import { boxGeo, paintMat } from './models';

const HAND_Y = -0.66, // the hand, from the shoulder along the arm (the arm's own units, as player-pose.ts's finger)
  STRING_M = 0.02, // how thick the string is drawn: thicker than a real one, to be seen from the camera
  FEATHER_Y_M = 0.04, // the feather's middle above the string's end, so it lies on the ground rather than in it
  FEATHER_TURN_M = 0.02; // the string's last stretch has to go this far sideways to turn the feather round: hanging straight down, its way is noise

const _hand = new THREE.Vector3(),
  _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _s = new THREE.Vector3(),
  _m = new THREE.Matrix4(),
  ALONG = new THREE.Vector3(0, 0, 1);

/** The wand's meshes, in the scene: the stick, the string and the feather. */
export class CatWandMeshes {
  private readonly stick: THREE.Mesh;
  private readonly string: THREE.InstancedMesh;
  private readonly feather: THREE.Mesh;
  private points = new Float32Array(0); // the string's points as drawn, between two steps (m, world)
  private featherYaw = 0;

  /** `hand` is the right arm: the stick starts in its hand. */
  constructor(
    scene: THREE.Scene,
    private readonly hand: THREE.Object3D,
    stringPoints: number,
  ) {
    // a metre along +z, stretched from the hand to the tip each frame
    this.stick = new THREE.Mesh(
      boxGeo([
        [0.045, 0.045, 1, 0, 0, 0.5, '#8a5a2b'],
        [0.07, 0.07, 0.1, 0, 0, 0.03, '#d8442e'], // the grip
      ]),
      paintMat,
    );
    // a box a metre long for each of the string's segments, laid from point to point each frame: one draw call for all
    this.string = new THREE.InstancedMesh(
      boxGeo([[STRING_M, STRING_M, 1, 0, 0, 0.5, '#2b2620']]),
      paintMat,
      stringPoints - 1,
    );
    this.string.frustumCulled = false; // its bounds move with it every frame: it is small and on screen when out
    this.string.instanceMatrix.setUsage(THREE.DynamicDrawUsage); // laid again every frame
    this.feather = new THREE.Mesh(
      boxGeo([
        // a toy's size, not a real feather's: it has to read at the camera's distance
        [0.09, 0.09, 0.09, 0, 0, 0, '#f2c230'], // the knot
        [0.08, 0.05, 0.3, -0.03, 0.02, 0.17, '#e8506a'], // two feathers, splayed
        [0.08, 0.05, 0.26, 0.06, 0.02, 0.15, '#4fa3d9'],
      ]),
      paintMat,
    );
    // inked in the toon style, as the hand holding it is: in the scene, not under the arm, it doesn't inherit the flag
    this.stick.userData[INK_FLAG] = this.feather.userData[INK_FLAG] = true;
    this.stick.visible = this.string.visible = this.feather.visible = false;
    scene.add(this.stick, this.string, this.feather);
  }

  /**
   * Each frame: the string `alpha` of the way from where its points were a step ago to where they are now, as the
   * player and the cats are drawn between steps. The rules give its heights over the ground under you, taken as flat:
   * the tip, held up, is drawn over your feet as drawn (`feetY`, sunk as you wade), and what lies on the ground over the
   * ground under it (`world`; in the water, sunk as you are, and under a bridge's deck, at your feet: `standY` is the
   * ground you stand on), with the string between going from one to the other as it comes down. Then the stick from
   * your hand to its first point, and the feather on its last; or the wand put away when `w` is null.
   */
  draw(
    w: { readonly rope: Rope } | null,
    alpha: number,
    world: WandGround & { inWater(x: number, z: number): boolean },
    standY: number,
    feetY: number,
  ) {
    const { stick, string, feather } = this;
    stick.visible = string.visible = feather.visible = w !== null;
    if (!w) return;
    const { n, at, was } = w.rope;
    if (this.points.length !== n * 3) this.points = new Float32Array(n * 3);
    const p = this.points,
      sink = standY - feetY, // how deep you wade (m)
      tipUp = Math.max(was[1] + (at[1] - was[1]) * alpha, 1e-3);
    for (let i = 0; i < n * 3; i += 3) {
      const x = was[i] + (at[i] - was[i]) * alpha,
        z = was[i + 2] + (at[i + 2] - was[i + 2]) * alpha,
        up = was[i + 1] + (at[i + 1] - was[i + 1]) * alpha,
        lies = underDeck(world, x, z, standY) ? feetY : world.groundAt(x, z) - (world.inWater(x, z) ? sink : 0),
        held = Math.min(1, Math.max(0, up / tipUp)); // 1 at the tip, 0 on the ground
      p[i] = x;
      p[i + 1] = lies + (feetY - lies) * held + up;
      p[i + 2] = z;
    }
    const e = (n - 1) * 3;
    feather.position.set(p[e], p[e + 1] + FEATHER_Y_M, p[e + 2]);
    // on along the string's last stretch: trailing behind as it is dragged, hanging down as it dangles
    const sx = p[e] - p[e - 3],
      sy = p[e + 1] - p[e - 2],
      sz = p[e + 2] - p[e - 1],
      across = Math.hypot(sx, sz);
    if (across > FEATHER_TURN_M) this.featherYaw = Math.atan2(sx, sz);
    feather.rotation.set(Math.atan2(-sy, across), this.featherYaw, 0, 'YXZ');
    this.hand.updateWorldMatrix(true, false);
    this.hand.localToWorld(_hand.set(0, HAND_Y, 0));
    lay(stick, _hand, _a.fromArray(p, 0));
    for (let i = 0; i < n - 1; i++) {
      _a.fromArray(p, i * 3);
      _b.fromArray(p, i * 3 + 3);
      string.setMatrixAt(i, along(_a, _b));
    }
    string.instanceMatrix.needsUpdate = true;
  }
}

// a metre-long box along +z, from `a` to `b`, as a matrix
function along(a: THREE.Vector3, b: THREE.Vector3) {
  const d = _s.subVectors(b, a),
    len = d.length();
  _q.setFromUnitVectors(ALONG, len > 1e-6 ? d.divideScalar(len) : ALONG);
  return _m.compose(a, _q, _s.set(1, 1, Math.max(len, 1e-3))); // never flat: a flat box has no normals to light
}

function lay(mesh: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
  along(a, b).decompose(mesh.position, mesh.quaternion, mesh.scale);
}
