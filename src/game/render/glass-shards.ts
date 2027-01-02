// A pane's shards (#3057): when a bus shelter's glass breaks, it bursts into small flat bits that fly off the way what
// broke it was going and fall. Most lie a while and shrink away; LASTING_PER_PANE of them, bigger pieces, stay where
// they landed until the pane is mended, and go as it comes back. Drawing only: which pane is broken is the sim's
// (sim/breakables.ts), and the shards touch nothing. One InstancedMesh of SHARDS_MAX fixed slots for every shard in the
// village: a shard keeps its slot from its burst until it goes, so one lying for good is written once when it lands and
// costs nothing after; a free slot draws nothing.
import * as THREE from 'three';
import type { Pane, PaneBreak } from '#game/sim/glass-panes';
import { makeRnd } from '#world/random';

/** shards a pane bursts into, and of them those that lie until the pane is mended */
export const SHARDS_PER_PANE = 20;
export const LASTING_PER_PANE = 8;
/**
 * the slots: every pane of the village's three shelters broken, five each, with its lasting shards down (120), and room over that for
 * several bursts in the air at once. A burst that finds too few free takes the lasting shards of the pane that broke
 * longest ago (as build mode's shelters add up); one with still none left for a shard leaves that shard out
 */
const SHARDS_MAX = 256;
/** a shard's size (m): a triangle this long at most, toughened glass's little cubes drawn as flakes */
const SHARD_M = { MIN: 0.03, MAX: 0.08 } as const;
/**
 * a lasting shard's size (m): the pieces still lying about, big enough to read from the car or a few steps away (a
 * piece of toughened glass that held together), where a fading one's flakes would be lost on the ground
 */
const LASTING_M = { MIN: 0.08, MAX: 0.15 } as const;
/** how fast a shard falls (m/s²), and how far up it is thrown at most (m/s) */
const FALL_MS2 = 9.81;
const UP_MS = 2;
/** of what broke it's speed, the share a shard flies on with, at most, and the scatter it adds every way (m/s) */
const CARRY_SHARE = 0.5;
const SCATTER_MS = 1.5;
/** a lasting shard flies with this share of that: it stays on the ground round where the pane stood */
const LASTING_FLY_K = 0.35;
/** a fading shard lies this long on the ground (s, at random between the two), then shrinks to nothing over SHRINK_S */
const LIE_S = { MIN: 6, MAX: 10 } as const;
const SHRINK_S = 1;
/** a shard spins this fast in the air at most (rad/s) */
const SPIN_RAD_S = 14;
/** a shard lies this far above the ground (m): the ribbons of road and paving are drawn pulled towards the camera
 * (road-ribbons.ts), and would hide one lying a centimetre over them from a few metres away */
const LIE_UP_M = 0.04;
/**
 * and is drawn pulled a little towards the camera, for the ground's own pull: no more, as it is opaque and writes its
 * depth, and a pull as large as the road paint's (-40 units, world-meshes.ts) drew it over a tyre, a sill or the
 * bench's feet from 30 m. Its height over the ground does the rest
 */
const SHARD_OFFSET = { FACTOR: -2, UNITS: -8 } as const;
/** a shard lies tipped this much at most each way (rad), not dead flat, so some catch the sun while others don't */
const LIE_TILT_RAD = 0.25;
/** the glass's colour (sRGB): near white with a cool tint, lighter than the pane, as its broken edges catch the light,
 * so it reads on asphalt and grass alike; and a little of its own light, so it still reads in the shelter's shade */
const SHARD_COLOUR = 0xeef6fa;
const SHARD_GLOW = 0x2a3438;

/** a pane this far from where it stood when it broke (m) has been moved, with its shelter: its shards don't follow */
const MOVED_M = 0.01;

/** What a slot holds. */
const Slot = { FREE: 0, FLYING: 1, FADING: 2, LASTING: 3 } as const;

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const NO_SIZE = new THREE.Matrix4().makeScale(0, 0, 0);

export class GlassShards {
  private readonly mesh: THREE.InstancedMesh;
  private readonly rnd = makeRnd(3057); // own stream: the shards don't shift the world's rolls
  // each slot's shard, by slot: where it is, its speed and spin while it flies, its size, and its time on the ground
  private readonly state = new Uint8Array(SHARDS_MAX);
  private readonly pos = new Float32Array(SHARDS_MAX * 3);
  private readonly vel = new Float32Array(SHARDS_MAX * 3);
  private readonly turn = new Float32Array(SHARDS_MAX * 3);
  private readonly spin = new Float32Array(SHARDS_MAX * 2);
  private readonly sizeM = new Float32Array(SHARDS_MAX);
  private readonly lyingS = new Float32Array(SHARDS_MAX); // -1 while it flies
  private readonly lieS = new Float32Array(SHARDS_MAX);
  /** whether a flying shard lasts once it lands */
  private readonly lasts = new Uint8Array(SHARDS_MAX);
  /** the slots that change each step, flying or fading, the first `movingN` of them */
  private readonly moving = new Int16Array(SHARDS_MAX);
  private movingN = 0;
  /** the free slots, the first `freeN` of them */
  private readonly free = new Int16Array(SHARDS_MAX);
  private freeN = SHARDS_MAX;
  /**
   * each broken pane's lasting shards, by the pane's id, until it is mended, and where the pane stood as built when it
   * broke (m): in the order the panes broke, the longest ago first
   */
  private readonly lastingByPane = new Map<string, { slots: number[]; x: number; z: number }>();
  private hasBurst = false; // until the first burst, the warm-up shard stays drawn: update leaves it alone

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
        emissive: new THREE.Color(SHARD_GLOW).convertSRGBToLinear(),
        side: THREE.DoubleSide,
        polygonOffset: true,
        polygonOffsetFactor: SHARD_OFFSET.FACTOR,
        polygonOffsetUnits: SHARD_OFFSET.UNITS,
      }),
      SHARDS_MAX,
    );
    this.mesh.name = 'glass-shards';
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (let i = 0; i < SHARDS_MAX; i++) {
      this.mesh.setMatrixAt(i, NO_SIZE);
      this.free[i] = SHARDS_MAX - 1 - i; // slot 0 taken first
    }
    // one shard of no size drawn from the start until the first burst, so that burst doesn't wait for its material to
    // compile: a draw call of nothing until then
    this.mesh.count = 1;
    scene.add(this.mesh);
  }

  /**
   * Bursts `pane` into its shards, from all over it where it broke (`at`: on a knocked-over shelter, where it lay),
   * flying off along the way what broke it went; LASTING_PER_PANE of them stay down until `mend(pane.id)`.
   */
  burst(pane: Pane, at: Readonly<PaneBreak>) {
    const { rnd, pos, vel, turn, spin } = this,
      carry = at.speedMs * CARRY_SHARE;
    // too few slots free: the lasting shards of the panes that broke longest ago go, so this one's burst isn't left out
    for (const oldest of this.lastingByPane.keys()) {
      if (this.freeN >= SHARDS_PER_PANE) break;
      if (oldest !== pane.id) this.mend(oldest);
    }
    let lasting = this.lastingByPane.get(pane.id);
    for (let n = 0; n < SHARDS_PER_PANE && this.freeN > 0; n++) {
      const i = this.free[--this.freeN],
        lasts = n < LASTING_PER_PANE,
        fly = lasts ? LASTING_FLY_K : 1,
        // somewhere on the pane, in its own frame, turned into the world's as panesOf turns it
        lx = (rnd() * 2 - 1) * pane.hx,
        lz = (rnd() * 2 - 1) * pane.hz,
        k = rnd();
      pos[i * 3] = at.x + lx * pane.cos + lz * pane.sin;
      pos[i * 3 + 1] = at.y + (rnd() * 2 - 1) * pane.hy;
      pos[i * 3 + 2] = at.z - lx * pane.sin + lz * pane.cos;
      vel[i * 3] = (at.dx * carry * k + (rnd() * 2 - 1) * SCATTER_MS) * fly;
      vel[i * 3 + 1] = rnd() * UP_MS * fly;
      vel[i * 3 + 2] = (at.dz * carry * k + (rnd() * 2 - 1) * SCATTER_MS) * fly;
      turn[i * 3] = rnd() * Math.PI * 2;
      turn[i * 3 + 1] = rnd() * Math.PI * 2;
      turn[i * 3 + 2] = rnd() * Math.PI * 2;
      spin[i * 2] = (rnd() * 2 - 1) * SPIN_RAD_S;
      spin[i * 2 + 1] = (rnd() * 2 - 1) * SPIN_RAD_S;
      const size = lasts ? LASTING_M : SHARD_M;
      this.sizeM[i] = size.MIN + rnd() * (size.MAX - size.MIN);
      this.lyingS[i] = -1;
      this.lieS[i] = LIE_S.MIN + rnd() * (LIE_S.MAX - LIE_S.MIN);
      this.lasts[i] = lasts ? 1 : 0;
      this.state[i] = Slot.FLYING;
      this.moving[this.movingN++] = i;
      if (lasts) {
        if (!lasting) {
          lasting = { slots: [], x: pane.x, z: pane.z };
          this.lastingByPane.set(pane.id, lasting);
        }
        lasting.slots.push(i);
      }
    }
    if (!this.hasBurst) {
      this.hasBurst = true;
      this.mesh.count = SHARDS_MAX;
    }
  }

  /** Pane `paneId` is mended: its lasting shards go, wherever they are, in the air or on the ground. */
  mend(paneId: string) {
    const lasting = this.lastingByPane.get(paneId);
    if (!lasting) return;
    this.lastingByPane.delete(paneId);
    for (const i of lasting.slots) {
      if (this.state[i] === Slot.FLYING) this.stopMoving(i);
      this.release(i);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  /**
   * As the furniture is drawn again (build mode): the lasting shards stay only of the panes of `panes` that `isBroken`
   * says still lie broken and that stand where they stood when they broke. A pane drawn whole, gone, or moved with its
   * shelter takes its shards with it, which would otherwise lie where the shelter was.
   */
  keepOnly(panes: readonly Pane[], isBroken: (paneId: string) => boolean) {
    for (const [paneId, lasting] of [...this.lastingByPane]) {
      const p = panes.find(q => q.id === paneId);
      if (!p || !isBroken(paneId) || Math.hypot(p.x - lasting.x, p.z - lasting.z) > MOVED_M) this.mend(paneId);
    }
  }

  /** How many shards lie or fly for pane `paneId` until it is mended. */
  lastingOf(paneId: string) {
    return this.lastingByPane.get(paneId)?.slots.length ?? 0;
  }

  /**
   * Each step, `dt` long (s): the shards in the air fly and fall, the fading ones on the ground lie, then shrink away.
   * A lasting one that has landed isn't looked at again.
   */
  update(dt: number) {
    if (!this.hasBurst || !this.movingN || dt <= 0) return;
    const { pos, vel, turn, spin } = this;
    for (let n = this.movingN - 1; n >= 0; n--) {
      const i = this.moving[n];
      let k = 1;
      if (this.state[i] === Slot.FLYING) {
        vel[i * 3 + 1] -= FALL_MS2 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        turn[i * 3] += spin[i * 2] * dt;
        turn[i * 3 + 2] += spin[i * 2 + 1] * dt;
        const ground = this.groundAt(pos[i * 3], pos[i * 3 + 2]) + LIE_UP_M; // only while it flies
        if (pos[i * 3 + 1] <= ground) {
          pos[i * 3 + 1] = ground;
          // on the ground, tipped a little at random
          turn[i * 3] = (this.rnd() * 2 - 1) * LIE_TILT_RAD;
          turn[i * 3 + 2] = (this.rnd() * 2 - 1) * LIE_TILT_RAD;
          this.lyingS[i] = 0;
          if (this.lasts[i]) {
            this.state[i] = Slot.LASTING;
            this.place(i, 1);
            this.moving[n] = this.moving[--this.movingN]; // written once, where it lies, until the pane is mended
            continue;
          }
          this.state[i] = Slot.FADING;
        }
      } else {
        this.lyingS[i] += dt;
        const lyingS = this.lyingS[i];
        if (lyingS < this.lieS[i]) continue; // lying still: its matrix stands
        k = 1 - (lyingS - this.lieS[i]) / SHRINK_S;
        if (k <= 0) {
          this.moving[n] = this.moving[--this.movingN];
          this.release(i);
          continue;
        }
      }
      this.place(i, k);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }

  // slot i's matrix, where its shard is, `k` of its size
  private place(i: number, k: number) {
    const { pos, turn } = this;
    _q.setFromEuler(_e.set(turn[i * 3], turn[i * 3 + 1], turn[i * 3 + 2]));
    this.mesh.setMatrixAt(
      i,
      _m.compose(_p.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]), _q, _s.setScalar(this.sizeM[i] * k)),
    );
  }

  // slot i draws nothing, and is free for the next burst
  private release(i: number) {
    this.state[i] = Slot.FREE;
    this.mesh.setMatrixAt(i, NO_SIZE);
    this.free[this.freeN++] = i;
  }

  // takes slot i out of the moving ones
  private stopMoving(i: number) {
    for (let n = 0; n < this.movingN; n++)
      if (this.moving[n] === i) {
        this.moving[n] = this.moving[--this.movingN];
        return;
      }
  }
}
