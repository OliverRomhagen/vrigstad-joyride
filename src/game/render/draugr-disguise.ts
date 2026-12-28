// Draugr's disguise (?lab=knallen, #2444): a copy of the tree he stands as, with his burgundy scarf round its trunk,
// and the moment it turns back into him. The copy is one instance of the very tree's crown and trunk, sharing the
// world's geometry and materials, so it looks as the tree does, costs no new shader, and is nothing to free but its own
// instance buffers. It leans a little towards where he faces, at the player: one tree too many, slightly wrong.
import * as THREE from 'three';
import { BURGUNDY } from '#game/cast/knallen';
import { type DrawnTree, TREE_SUNK_M } from './drawn-trees';
import { boxGeo, paintMat } from './models';

const FACE_TURN = Math.PI; // as knallen-meshes.ts: a heading of 0 looks along −z, and the parts face +z
const LEAN_RAD = 0.07; // the copy leans this far towards the player, about 4°: wrong once you look for it
// his scarf, the one tell, always at his neck's height up the trunk (m): wrapped round it, its tail hanging down the
// side that faces the player
const SCARF_Y_M = 1.2,
  SCARF_WRAP_H_M = 0.09,
  SCARF_SLACK_M = 0.03, // the wrap stands this far off the bark (m)
  SCARF_TRUNK_TAPER = 0.85, // the trunk's radius at the scarf, of its radius at the foot
  TAIL: [number, number, number] = [0.07, 0.32, 0.025]; // the tail's width, length and thickness (m)
// he stands only as a tree whose crown leaves his scarf in sight: every point of it stands above the scarf by at least
// this much for every metre it reaches out from the trunk (m per m), the steepest a player's camera looks down at it,
// about 3 m up from 15 m off. A birch's crown starts high and narrow; a spruce's starts low and wide, over the scarf
const SCARF_LOOK_SLOPE = 0.15;
// turning back: the tree flinches (squashed down, leaning harder, shuddering), shrinks to nothing on its height as he
// pops up out of it stretched, and he settles into his hunch, all in TURN_BACK_S; with reduced motion, a plain cut,
// with no needles either: they fly and fall by themselves, which is motion too (AGENTS.md, UI and motion)
const TURN_BACK_S = 0.4;
const FLINCH_S = 0.12, // the flinch (s),
  POP_S = 0.15, // when he pops up (s),
  GONE_S = 0.22, // and when the tree is gone (s)
  FLINCH_SQUASH = 0.15, // squashed this share down
  FLINCH_LEAN_RAD = 0.15,
  SHUDDER_RAD = 0.06,
  SHUDDER_RAD_PER_S = 70,
  SPREAD = 1.2, // the tree goes this much wider as it shrinks to nothing on its height
  POP_STRETCH = 0.3, // he pops up this much taller (and thinner), settling back with one overshoot
  POP_THIN = 0.15;
// a puff of needles as the tree goes: flat cards, falling and shrinking away (render only: from a hash of the card's
// number, not the game's rnd)
const NEEDLES = 7,
  NEEDLE_S = 0.5,
  NEEDLE_GREEN = '#3d6b3f',
  NEEDLE_UP_MS = 2.2,
  NEEDLE_OUT_MS = 2.6,
  GRAVITY_MS2 = 9.8;

const _m = new THREE.Matrix4(),
  _p = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _s = new THREE.Vector3(),
  _c = new THREE.Color();

const _up = new THREE.Vector3(),
  scarfShownBy = new WeakMap<DrawnTree, boolean>(); // each tree's answer, worked out once: trees keep their size

/** Whether a copy of `tree` would show his scarf, the one tell, to a player who looks: no point of its crown comes down
 *  over the line the steepest camera looks in under it along (`SCARF_LOOK_SLOPE`). The crown leans as the copy does,
 *  the world tree's own tilt and LEAN_RAD towards the player together, which brings its near edge down. He hides only
 *  as such a tree. */
export function showsScarf(tree: DrawnTree): boolean {
  let shows = scarfShownBy.get(tree);
  if (shows !== undefined) return shows;
  tree.crown.getMatrixAt(tree.slot, _m);
  _m.decompose(_p, _q, _s);
  const pos = tree.crown.geometry.getAttribute('position'),
    tilt = LEAN_RAD + Math.acos(Math.min(1, _up.set(0, 1, 0).applyQuaternion(_q).y)),
    cos = Math.cos(tilt),
    sin = Math.sin(tilt),
    out = Math.max(_s.x, _s.z),
    scarfTop = SCARF_Y_M + SCARF_WRAP_H_M / 2;
  shows = true;
  for (let k = 0; k < pos.count && shows; k++) {
    const y = pos.getY(k) * _s.y,
      r = Math.hypot(pos.getX(k), pos.getZ(k)) * out;
    // the point as low as the lean brings it, on the side leaning down, less the scarf's top, against the camera's line
    shows = y * cos - r * sin - TREE_SUNK_M - scarfTop >= SCARF_LOOK_SLOPE * r;
  }
  scarfShownBy.set(tree, shows);
  return shows;
}

const hash = (k: number) => {
  const v = Math.sin(k * 12.9898 + 4.1414) * 43758.5453;
  return v - Math.floor(v);
};

/** What the disguise draws from. */
export interface DisguiseDeps {
  scene: THREE.Scene;
  /** every tree drawn, by the same index as the trees' triples the rules pick from (world-meshes.ts's addTrees) */
  trees: readonly DrawnTree[];
  groundAt(x: number, z: number): number;
  /** whether the player asked for less motion: turning back is then a cut */
  calmMotion: { readonly matches: boolean };
}

/** The tree Draugr stands as, and its turning back into him. */
export class DraugrDisguise {
  private readonly g: DisguiseDeps;
  private readonly root = new THREE.Group(); // at his spot, turned to face where he faces and leant
  private readonly tree = new THREE.Group(); // the copy's crown and trunk, flinched and squashed as it goes
  private readonly copies = new Map<THREE.InstancedMesh, THREE.InstancedMesh>(); // one copy per world mesh copied
  private readonly scarf: THREE.Mesh; // the wrap, scaled to the trunk,
  private readonly tail: THREE.Mesh; // and its tail
  private readonly needles: THREE.Mesh[] = [];
  private shown = -1; // the tree index drawn, −1 for none
  private goneS = -1; // s since he turned back, while the turning plays; −1 when it doesn't

  constructor(g: DisguiseDeps) {
    this.g = g;
    this.scarf = new THREE.Mesh(boxGeo([[1, SCARF_WRAP_H_M, 1, 0, 0, 0, BURGUNDY]]), paintMat);
    this.tail = new THREE.Mesh(boxGeo([[...TAIL, 0, -TAIL[1] / 2, 0, BURGUNDY]]), paintMat);
    for (const m of [this.scarf, this.tail]) m.castShadow = true;
    this.tree.add(this.scarf, this.tail); // squashed and shrunk with the tree as it goes
    this.root.add(this.tree);
    this.root.rotation.order = 'YXZ'; // turned first, then leant towards the player
    this.root.visible = false;
    const needle = boxGeo([[0.09, 0.012, 0.03, 0, 0, 0, NEEDLE_GREEN]]);
    for (let i = 0; i < NEEDLES; i++) {
      const n = new THREE.Mesh(needle, paintMat);
      n.visible = false;
      this.needles.push(n);
      g.scene.add(n);
    }
    g.scene.add(this.root);
  }

  /** Whether he shows as himself this frame: not while he's a tree, nor in the turning back until he pops up. */
  get himself(): boolean {
    return this.shown < 0 && (this.goneS < 0 || this.goneS >= POP_S || this.g.calmMotion.matches);
  }

  /** How tall and how thin he's drawn as he pops up out of the tree and settles (1, 1 when he's simply himself). */
  popScale(out: { y: number; xz: number }) {
    out.y = out.xz = 1;
    if (this.goneS < POP_S || this.g.calmMotion.matches) return;
    const u = Math.min(1, (this.goneS - POP_S) / (TURN_BACK_S - POP_S)),
      // from stretched, past rest once, and back: a damped bounce
      k = (1 - u) * Math.cos(u * Math.PI * 1.5);
    out.y = 1 + POP_STRETCH * k;
    out.xz = 1 - POP_THIN * k;
  }

  /** Each frame: `disguise` the tree he stands as (−1 for none), at (x, z) facing `h`, and `dt` since the last (s).
   *  `bolt` when he bolts out of it, walked at: the one change a player is meant to see, so only then does the tree
   *  turn back into him. Any other way it goes (he creeps off unseen, or sunrise takes him to the camp) is a cut, as
   *  someone who turns round just then must never see a tree move. */
  draw(disguise: number, x: number, z: number, h: number, dt: number, bolt = false) {
    if (disguise !== this.shown) {
      if (this.shown >= 0 && disguise < 0 && bolt) this.turnBack();
      else this.stopTurning();
      if (disguise >= 0) this.copy(disguise, x, z, h);
      this.shown = disguise;
    }
    if (this.shown >= 0) {
      this.root.visible = true;
      this.tree.scale.set(1, 1, 1);
      this.tree.rotation.y = 0;
      this.root.rotation.x = LEAN_RAD;
      return;
    }
    if (this.goneS < 0) {
      this.root.visible = false;
      return;
    }
    this.goneS += dt;
    this.turning();
  }

  // the copy of tree `i` at (x, z), its scarf round the trunk on the side facing `h`
  private copy(i: number, x: number, z: number, h: number) {
    const drawn = this.g.trees[i];
    for (const c of this.copies.values()) c.visible = false;
    for (const src of [drawn.crown, drawn.trunk]) {
      let c = this.copies.get(src);
      if (!c) {
        c = new THREE.InstancedMesh(src.geometry, src.material, 1);
        c.castShadow = src.castShadow;
        c.receiveShadow = src.receiveShadow;
        this.copies.set(src, c);
        this.tree.add(c);
      }
      src.getMatrixAt(drawn.slot, _m);
      _m.decompose(_p, _q, _s);
      // its own turn and size, sunk as the world's trees are, about the root's foot; the world turn left out, as the
      // root turns it to face the player
      c.setMatrixAt(0, _m.compose(_p.set(0, -TREE_SUNK_M, 0), _q, _s));
      if (src.instanceColor) {
        src.getColorAt(drawn.slot, _c);
        c.setColorAt(0, _c);
      }
      c.instanceMatrix.needsUpdate = true;
      if (c.instanceColor) c.instanceColor.needsUpdate = true;
      c.computeBoundingSphere();
      c.visible = true;
    }
    const r = drawn.trunkR * SCARF_TRUNK_TAPER + SCARF_SLACK_M;
    this.scarf.scale.set(2 * r, 1, 2 * r);
    this.scarf.position.set(0, SCARF_Y_M, 0);
    this.tail.position.set(r * 0.4, SCARF_Y_M - SCARF_WRAP_H_M / 2, r + TAIL[2] / 2);
    this.root.position.set(x, this.g.groundAt(x, z), z);
    this.root.rotation.y = FACE_TURN - h;
  }

  private turnBack() {
    this.goneS = this.g.calmMotion.matches ? -1 : 0;
    if (this.goneS < 0) this.root.visible = false;
  }

  // no turning back, or none any more: a new tree, or a cut, takes the needles of one still playing with it
  private stopTurning() {
    this.goneS = -1;
    for (const n of this.needles) n.visible = false;
  }

  // the turning back, this frame: the flinch, the tree shrinking away, the needles falling
  private turning() {
    const t = this.goneS;
    if (t >= POP_S + NEEDLE_S) {
      // the last needle gone, and he long settled: done
      this.stopTurning();
      this.root.visible = false;
      return;
    }
    this.root.visible = t < GONE_S;
    if (t < FLINCH_S) {
      const u = t / FLINCH_S;
      this.tree.scale.set(1, 1 - FLINCH_SQUASH * u, 1);
      this.root.rotation.x = LEAN_RAD + (FLINCH_LEAN_RAD - LEAN_RAD) * u;
      this.tree.rotation.y = Math.sin(t * SHUDDER_RAD_PER_S) * SHUDDER_RAD;
    } else if (t < GONE_S) {
      const u = (t - FLINCH_S) / (GONE_S - FLINCH_S),
        w = 1 + (SPREAD - 1) * u;
      this.tree.scale.set(w, (1 - FLINCH_SQUASH) * (1 - u), w);
    }
    const nt = t - POP_S; // the needles, from when he pops up
    for (let k = 0; k < NEEDLES; k++) {
      const n = this.needles[k];
      n.visible = nt >= 0 && nt < NEEDLE_S;
      if (!n.visible) continue;
      const a = hash(k) * Math.PI * 2,
        out = NEEDLE_OUT_MS * (0.5 + hash(k + 9)),
        y0 = 1.4 + hash(k + 17) * 1.6,
        left = 1 - nt / NEEDLE_S;
      n.position.set(
        this.root.position.x + Math.sin(a) * out * nt,
        this.root.position.y + y0 + NEEDLE_UP_MS * nt - (GRAVITY_MS2 * nt * nt) / 2,
        this.root.position.z - Math.cos(a) * out * nt,
      );
      n.rotation.set(nt * 9 + k, a, nt * 7);
      n.scale.setScalar(Math.max(0.01, left));
    }
  }
}
