// A pane's shards (#3057): when a bus shelter's glass breaks, it bursts into small flat bits that fly off the way what
// broke it was going, fall, lie on the ground a while and shrink away. Drawing only: which pane is broken is the sim's
// (sim/breakables.ts), and the shards touch nothing. One InstancedMesh for every shard in the village, the oldest slot
// taken again when it is full, as the shot's droplets are (shot-fx.ts); none out, it isn't drawn.
import * as THREE from 'three';
import { makeRnd } from '#world/random';
import type { Pane, PaneBreak } from '../sim/glass-panes';

/** shards a pane bursts into, and the most out at once: a few panes' worth */
const SHARDS_PER_PANE = 20;
const SHARDS_MAX = 160;
/** a shard's size (m): a triangle this long at most, toughened glass's little cubes drawn as flakes */
const SHARD_M = { MIN: 0.03, MAX: 0.08 } as const;
/** how fast a shard falls (m/s²), and how far up it is thrown at most (m/s) */
const FALL_MS2 = 9.81;
const UP_MS = 2;
/** of what broke it's speed, the share a shard flies on with, at most, and the scatter it adds every way (m/s) */
const CARRY_SHARE = 0.5;
const SCATTER_MS = 1.5;
/** a shard lies this long on the ground (s, at random between the two), then shrinks to nothing over SHRINK_S */
const LIE_S = { MIN: 6, MAX: 10 } as const;
const SHRINK_S = 1;
/** a shard spins this fast in the air at most (rad/s) */
const SPIN_RAD_S = 14;
/** a shard lies this far above the ground (m), so it doesn't flicker into it */
const LIE_UP_M = 0.01;
/** the glass's colour (sRGB): a little lighter than the pane, as its broken edges catch the light */
const SHARD_COLOUR = 0xcfe0e4;

/** One shard: where it is, its speed and spin while it flies, and its time on the ground once it lies. */
interface Shard {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** its turn, and its spin while it flies (rad, rad/s) */
  rx: number;
  ry: number;
  rz: number;
  wx: number;
  wz: number;
  sizeM: number;
  /** lying: the time (s) since it landed; -1 while it flies */
  lyingS: number;
  /** how long it lies before it shrinks (s) */
  lieS: number;
}

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

export class GlassShards {
  private readonly mesh: THREE.InstancedMesh;
  private readonly shards: Shard[] = [];
  private next = 0; // the slot the next shard takes once they're all out
  private hasBurst = false; // until the first burst, the warm-up shard stays drawn: update leaves it alone
  private readonly rnd = makeRnd(3057); // own stream: the shards don't shift the world's rolls

  constructor(
    scene: THREE.Scene,
    /** the ground's height at (x, z), where a shard comes to lie */
    private readonly groundAt: (x: number, z: number) => number,
  ) {
    const g = new THREE.BufferGeometry();
    // one flat triangle in its own x–z plane, about its middle: it lies flat once it lands
    g.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, -0.4, 0.5, 0, -0.2, -0.1, 0, 0.6], 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
    this.mesh = new THREE.InstancedMesh(
      g,
      new THREE.MeshLambertMaterial({
        color: new THREE.Color(SHARD_COLOUR).convertSRGBToLinear(),
        side: THREE.DoubleSide,
      }),
      SHARDS_MAX,
    );
    this.mesh.name = 'glass-shards';
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    // one shard of no size drawn from the start until the first burst, so that burst doesn't wait for its material to
    // compile: a draw call of nothing until then
    this.mesh.setMatrixAt(0, _m.makeScale(0, 0, 0));
    this.mesh.count = 1;
    scene.add(this.mesh);
  }

  /** Bursts `pane` into its shards, from all over it, flying off along the way what broke it went. */
  burst(pane: Pane, at: Readonly<PaneBreak>) {
    const { rnd } = this,
      carry = at.speedMs * CARRY_SHARE;
    for (let n = 0; n < SHARDS_PER_PANE; n++) {
      let s: Shard;
      if (this.shards.length < SHARDS_MAX) {
        s = {} as Shard;
        this.shards.push(s);
      } else {
        s = this.shards[this.next];
        this.next = (this.next + 1) % SHARDS_MAX;
      }
      // somewhere on the pane, in its own frame, turned into the world's as panesOf turns it
      const lx = (rnd() * 2 - 1) * pane.hx,
        lz = (rnd() * 2 - 1) * pane.hz,
        k = rnd();
      s.x = at.x + lx * pane.cos + lz * pane.sin; // from where it broke: on a knocked-over shelter, where it lies
      s.y = at.y + (rnd() * 2 - 1) * pane.hy;
      s.z = at.z - lx * pane.sin + lz * pane.cos;
      s.vx = at.dx * carry * k + (rnd() * 2 - 1) * SCATTER_MS;
      s.vz = at.dz * carry * k + (rnd() * 2 - 1) * SCATTER_MS;
      s.vy = rnd() * UP_MS;
      s.rx = rnd() * Math.PI * 2;
      s.ry = rnd() * Math.PI * 2;
      s.rz = rnd() * Math.PI * 2;
      s.wx = (rnd() * 2 - 1) * SPIN_RAD_S;
      s.wz = (rnd() * 2 - 1) * SPIN_RAD_S;
      s.sizeM = SHARD_M.MIN + rnd() * (SHARD_M.MAX - SHARD_M.MIN);
      s.lyingS = -1;
      s.lieS = LIE_S.MIN + rnd() * (LIE_S.MAX - LIE_S.MIN);
    }
    this.hasBurst = true;
    this.mesh.visible = true;
  }

  /** Each frame, `dt` long (s): the shards in the air fly and fall, those on the ground lie, then shrink away. */
  update(dt: number) {
    if (!this.hasBurst || !this.mesh.visible || dt <= 0) return;
    let n = 0;
    for (let i = this.shards.length - 1; i >= 0; i--) {
      const s = this.shards[i];
      let k = 1;
      if (s.lyingS < 0) {
        s.vy -= FALL_MS2 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
        s.rx += s.wx * dt;
        s.rz += s.wz * dt;
        const ground = this.groundAt(s.x, s.z) + LIE_UP_M; // only while it flies
        if (s.y <= ground) {
          s.y = ground;
          s.rx = s.rz = 0; // flat on the ground
          s.lyingS = 0;
        }
      } else {
        s.lyingS += dt;
        k = 1 - (s.lyingS - s.lieS) / SHRINK_S;
        if (k <= 0) {
          // gone: its slot goes to the last one, which has been drawn already this frame
          this.shards[i] = this.shards[this.shards.length - 1];
          this.shards.pop();
          if (this.next >= this.shards.length) this.next = 0;
          continue;
        }
        k = Math.min(1, k);
      }
      _q.setFromEuler(_e.set(s.rx, s.ry, s.rz));
      this.mesh.setMatrixAt(n++, _m.compose(_p.set(s.x, s.y, s.z), _q, _s.setScalar(s.sizeM * k)));
    }
    this.mesh.count = n;
    this.mesh.visible = n > 0;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
