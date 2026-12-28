// What the game's own collide stops a car at that the shared Rapier world doesn't hold: the tree trunks (TreeTrunks, a
// barrier on the buildings) and Skroten's gate. The player's car is a dynamic body in that world (rapier-drive.ts), which
// never asks collide, so the standing trunks near it and the gate's leaf are kept there as fixed colliders that only its
// chassis meets (DRIVEN_OBSTACLE_GROUPS): everything else still stops at them through collide. A trunk a car snaps goes
// at once (snapped), before the world's step that would have the car meet it. Pure: no three.js, no DOM.
import type * as RAPIER from '@dimforge/rapier3d-compat';
import type { TreeTrunks } from '#world/tree-trunks';
import { DRIVEN_OBSTACLE_GROUPS, type Rapier } from './physics-world';

/** the standing trunks this near the car are in the world (m): past what it travels before they are looked for again */
const NEAR_M = 16;
/** and they are looked for again once the car is this far from where they last were (m) */
const LOOK_EVERY_M = 4;
/** a trunk's collider stands this high above the ground, and reaches this far into it, so a car tipped up still meets it (m) */
const TRUNK_UP_M = 3,
  TRUNK_DOWN_M = 0.5;
/**
 * a trunk reaching this far into the chassis's box when it would join is left out until the car is clear of it (m): a
 * parked car can stand over a street tree, as the cars are parked before the trunks are made, and a trunk made inside
 * the chassis would throw it out at the first step. A car resting against a trunk, as Rapier leaves one it stopped at,
 * reaches into it less: that trunk joins, and stays a wall
 */
const OVERLAP_DEPTH_M = 0.05;
/** the gate's leaf, the same: from under the ground to over a car's roof (m) */
const LEAF_UP_M = 2,
  LEAF_DOWN_M = 0.5;

/** A box standing on the ground: its middle (m), half its size along its own x and z (m), and its turn about y (rad). */
export interface FlatBox {
  x: number;
  z: number;
  hx: number;
  hz: number;
  rotationY: number;
}

/** The driven car's chassis seen from above: its heading (rad, forward is (sin h, −cos h) as in cars.ts) and half its width and length (m). */
export interface ChassisFootprint {
  h: number;
  halfW: number;
  halfL: number;
}

export interface DrivenObstacleDeps {
  /** the ground at (x, z), which the trunks and the leaf stand on */
  heightAt(x: number, z: number): number;
  /** the trees' trunks, null until they are made */
  readonly trunks?: Pick<TreeTrunks, 'trunks' | 'standingNear' | 'isStanding'> | null;
  /** Skroten's gate: its leaf as a box written into `out`, false while it is open */
  readonly gate?: { leafBox(out: FlatBox): boolean } | null;
}

export class DrivenObstacles {
  private readonly R: Rapier;
  private readonly world: RAPIER.World;
  private readonly deps: DrivenObstacleDeps;
  private readonly colliderByTrunk = new Map<number, RAPIER.Collider>();
  private readonly near: number[] = [];
  private readonly wanted = new Set<number>();
  /** the trunks near the car that stood inside its chassis when they would have joined, to join once it is clear of them */
  private readonly inside = new Set<number>();
  private lookedX = Number.NaN; // where the trunks were last looked for
  private lookedZ = Number.NaN;
  private leaf: RAPIER.Collider | null = null;
  private readonly leafBox: FlatBox = { x: 0, z: 0, hx: 0, hz: 0, rotationY: 0 };
  private readonly written: FlatBox = { x: 0, z: 0, hx: Number.NaN, hz: 0, rotationY: 0 }; // the leaf as last placed
  private readonly at = { x: 0, y: 0, z: 0 };
  private readonly turn = { x: 0, y: 0, z: 0, w: 1 };
  private readonly half = { x: 0, y: 0, z: 0 };

  constructor(R: Rapier, world: RAPIER.World, deps: DrivenObstacleDeps) {
    this.R = R;
    this.world = world;
    this.deps = deps;
  }

  /**
   * Keeps the trunks round (x, z), the driven car, and the gate's leaf as it is now: before the world steps. With the
   * chassis's `footprint`, a trunk inside it stays out until the car has moved off it.
   */
  follow(x: number, z: number, footprint?: ChassisFootprint) {
    this.followTrunks(x, z, footprint);
    this.followLeaf();
  }

  /** Trunk i was snapped: its collider goes now, so the car that snapped it drives on through. */
  snapped(i: number) {
    const col = this.colliderByTrunk.get(i);
    if (!col) return;
    this.world.removeCollider(col, true);
    this.colliderByTrunk.delete(i);
  }

  private followTrunks(x: number, z: number, footprint?: ChassisFootprint) {
    const trunks = this.deps.trunks;
    if (!trunks) return;
    // the ones the car stood on join once it is clear of them, every step, as they are within reach of it
    for (const i of this.inside)
      if (!trunks.isStanding(i)) this.inside.delete(i);
      else if (!overlaps(trunks.trunks[i]!, x, z, footprint)) {
        this.inside.delete(i);
        this.addTrunk(i);
      }
    if (Math.hypot(x - this.lookedX, z - this.lookedZ) < LOOK_EVERY_M) return;
    this.lookedX = x;
    this.lookedZ = z;
    const { wanted } = this;
    wanted.clear();
    for (const i of trunks.standingNear(x, z, NEAR_M, this.near)) {
      wanted.add(i);
      if (this.colliderByTrunk.has(i) || this.inside.has(i)) continue;
      if (overlaps(trunks.trunks[i]!, x, z, footprint)) this.inside.add(i);
      else this.addTrunk(i);
    }
    for (const [i, col] of this.colliderByTrunk) {
      if (wanted.has(i)) continue;
      this.world.removeCollider(col, false);
      this.colliderByTrunk.delete(i);
    }
    for (const i of this.inside) if (!wanted.has(i)) this.inside.delete(i);
  }

  private addTrunk(i: number) {
    const t = this.deps.trunks!.trunks[i]!,
      halfH = (TRUNK_UP_M + TRUNK_DOWN_M) / 2,
      y = this.deps.heightAt(t.x, t.z) + TRUNK_UP_M - halfH;
    this.colliderByTrunk.set(
      i,
      this.world.createCollider(
        this.R.ColliderDesc.cylinder(halfH, t.r).setTranslation(t.x, y, t.z).setCollisionGroups(DRIVEN_OBSTACLE_GROUPS),
      ),
    );
  }

  /**
   * Takes every trunk and the leaf out of the world: the car they stood for left it (RapierDrive.release), and the next
   * follow brings back what is near the car then.
   */
  clear() {
    for (const col of this.colliderByTrunk.values()) this.world.removeCollider(col, false);
    this.colliderByTrunk.clear();
    this.inside.clear();
    this.lookedX = this.lookedZ = Number.NaN;
    if (this.leaf) this.world.removeCollider(this.leaf, false);
    this.leaf = null;
  }

  private followLeaf() {
    const gate = this.deps.gate;
    if (!gate) return;
    const box = this.leafBox;
    if (!gate.leafBox(box)) {
      if (this.leaf?.isEnabled()) this.leaf.setEnabled(false);
      return;
    }
    const halfH = (LEAF_UP_M + LEAF_DOWN_M) / 2,
      { at, turn, half, written } = this;
    if (!this.leaf) {
      this.leaf = this.world.createCollider(
        this.R.ColliderDesc.cuboid(box.hx, halfH, box.hz).setCollisionGroups(DRIVEN_OBSTACLE_GROUPS),
      );
      written.hx = Number.NaN; // placed below
    }
    const leaf = this.leaf;
    if (!leaf.isEnabled()) leaf.setEnabled(true);
    // shut, the leaf stands still: written only when it has moved, not every step
    if (
      written.x === box.x &&
      written.z === box.z &&
      written.hx === box.hx &&
      written.hz === box.hz &&
      written.rotationY === box.rotationY
    )
      return;
    Object.assign(written, box);
    half.x = box.hx;
    half.y = halfH;
    half.z = box.hz;
    leaf.setHalfExtents(half);
    at.x = box.x;
    at.y = this.deps.heightAt(box.x, box.z) + LEAF_UP_M - halfH;
    at.z = box.z;
    leaf.setTranslation(at);
    turn.y = Math.sin(box.rotationY / 2);
    turn.w = Math.cos(box.rotationY / 2);
    leaf.setRotation(turn);
  }
}

/** Whether trunk `t` reaches more than OVERLAP_DEPTH_M into the chassis's box at (x, z): never without a footprint. */
function overlaps(t: { x: number; z: number; r: number }, x: number, z: number, footprint?: ChassisFootprint) {
  if (!footprint) return false;
  const fx = Math.sin(footprint.h),
    fz = -Math.cos(footprint.h),
    dx = t.x - x,
    dz = t.z - z,
    along = dx * fx + dz * fz,
    side = dx * -fz + dz * fx,
    outL = Math.max(0, Math.abs(along) - footprint.halfL),
    outW = Math.max(0, Math.abs(side) - footprint.halfW);
  return Math.hypot(outL, outW) < t.r - OVERLAP_DEPTH_M;
}
