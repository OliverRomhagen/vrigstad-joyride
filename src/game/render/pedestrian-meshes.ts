// Draws the pedestrians between the game's last two steps (#49), as the cars and the cats are: the crowd's rules
// (src/game/pedestrians.ts) move each person once a step, 60 times a second, and on a faster screen a person drawn
// where their last step left them would stand still for a frame and then jump. It owns each person's model: makes it
// when they turn up in the crowd and drops it when they leave, or, with an instanced crowd, makes one only for whoever
// needs it. Reads the crowd; never writes it.
import type * as THREE from 'three';
import type { Look } from '#game/appearance-colours';
import type { Npc } from '#game/pedestrians';
import type { CrowdPose, InstancedCrowd } from './instanced-crowd';
import { BodyPartName } from './person-body';
import type { Pose } from './smoothing';

/** how far a walker's legs swing forward and back from straight, at the top of each stride (rad) */
const LEG_SWING_RAD = 0.6;

const _at: Pose = { x: 0, z: 0, h: 0 };
const _lying: LyingPose = { x: 0, y: 0, z: 0, h: 0, tilt: 0, roll: 0 };
const _idle: IdlePose = { dh: 0, dy: 0 };
// a person's pose for the instanced crowd, reused for each: their legs swing by `swing`, opposite ways, and their arms
// are raised by `arms`, both together
let _swing = 0,
  _arms = 0;
const _crowdPose: CrowdPose = {
  x: 0,
  y: 0,
  z: 0,
  h: 0,
  scale: 1,
  look: { shirt: '', pants: '', hair: '' },
  turn: part =>
    part === BodyPartName.LEFT_LEG
      ? _swing
      : part === BodyPartName.RIGHT_LEG
        ? -_swing
        : part === BodyPartName.LEFT_ARM || part === BodyPartName.RIGHT_ARM
          ? _arms
          : 0,
  tilt: 0,
  roll: 0,
};

/** Where to draw someone lying down (m), the way they face (rad) and how they're tipped (CrowdPose's tilt and roll). */
export type LyingPose = { x: number; y: number; z: number; h: number; tilt: number; roll: number };

/** How a bather standing at their spot is drawn off it: turned by dh (rad) and raised by dy (m). */
export type IdlePose = { dh: number; dy: number };

/** How Slättsjöbadet's bathers are drawn at their spots, over how anyone else is (#2602, render/bather-meshes.ts). */
export interface BathingPoses {
  /** writes into `out` where `n` lies on their towel and is true, or is false when they aren't lying there */
  lying(n: Npc, out: LyingPose): boolean;
  /** writes into `out` how `n` looks about and sways where they stand, and is true, or is false when they don't */
  idle?(n: Npc, out: IdlePose): boolean;
  /** how far `n` has their arms raised (rad, forward about the shoulder): for the volleyball */
  arms(n: Npc): number;
}

/**
 * The ground under a person (m): where they stood before the last step and where they stand, so a frame draws them
 * between the two heights as it draws them between the two places. Looked up where they are, at most once a step, and
 * not at all while they stand still.
 */
type Ground = { x: number; z: number; now: number; before: number };

/** A person's model, as personParts in render/models.ts builds it: legs apart, so they swing, and a fighter's arms too, with their forearms and the hands that hold a gun. */
export type PersonMesh = THREE.Object3D & {
  legs: THREE.Object3D[];
  blob?: THREE.Object3D;
  arms?: THREE.Object3D[];
  hands?: THREE.Object3D[];
};

/** Writes where to draw person `n` into `out`: between where they were before the last step and where they are. */
export type NpcPose = (n: Npc, out: Pose) => void;

/** The part of the instanced crowd (instanced-crowd.ts) the pedestrians' drawing uses. */
export type CrowdInstances = Pick<InstancedCrowd, 'begin' | 'add' | 'hide' | 'end'>;

/** What the pedestrians' drawing reads from the rest of the game. */
export interface PedestrianMeshDeps {
  scene: Pick<THREE.Scene, 'add'>;
  groundAt(x: number, z: number): number;
  /** with `arms`, the arms apart from the body, to turn: a fighter's, which hold a gun (render/arena-guns.ts) */
  personParts(shirt: Look['shirt'], pants: Look['pants'], hair: Look['hair'], arms: boolean): PersonMesh;
  crowd: { readonly npcs: readonly Npc[] };
  /**
   * Draws everyone on their feet as one crowd of instances, and gives a model of their own only to whoever needs one:
   * meshOf was asked for them (someone knocked down, dancing, limping or splatted), or the crowd is full. Null on the
   * plain WebGLRenderer, whose per-mesh ink lines can't follow instances: everyone has a model of their own there
   */
  instanced: CrowdInstances | null;
  /** how whoever is in swimwear is drawn (#2602); without it, they're drawn as anyone */
  swimwear?: Swimwear;
}

/** Whoever is in swimwear, drawn in person-body.ts's SWIMMER (#2602). */
export interface Swimwear {
  /** as PedestrianMeshDeps.instanced, a crowd in SWIMMER */
  instanced: CrowdInstances | null;
  /** a model of their own in swimwear, as PedestrianMeshDeps.personParts */
  parts(shirt: Look['shirt'], pants: Look['pants'], hair: Look['hair']): PersonMesh;
  /** how bathers lie and reach at their spots */
  poses: BathingPoses;
}

/** Places the pedestrians' models once a frame. */
export class PedestrianMeshes {
  private readonly g: PedestrianMeshDeps;
  /** one each, made the first time they're needed; a WeakMap, so whoever despawns takes theirs along */
  private readonly groundByNpc = new WeakMap<Npc, Ground>();
  /** each person's model, from the first frame they're in the crowd until the first frame they aren't */
  private readonly meshByNpc = new Map<Npc, PersonMesh>();
  /** where each person is in this frame's instanced crowd, to take them out of it when they get a model of their own */
  private readonly instanceByNpc = new Map<Npc, number>();
  /**
   * With an instanced crowd, who still needs their model of their own: asked for by meshOf since the last frame was
   * drawn, or down in the last one (the ragdolls ask once when they fall and once when they get up). Swapped each frame
   */
  private heldNow = new Set<Npc>();
  private heldNext = new Set<Npc>();
  /** how many children each model was made with: one with more carries something stuck to it, such as a splat */
  private readonly partsByMesh = new WeakMap<PersonMesh, number>();
  /** each person's model handed back to the instances, for the next time they need one; a WeakMap, so whoever despawns takes theirs along */
  private readonly spareByNpc = new WeakMap<Npc, PersonMesh>();

  constructor(g: PedestrianMeshDeps) {
    this.g = g;
  }

  /**
   * The model person `n` is drawn with, from the first frame they're drawn while they're in the crowd: the ragdolls hide
   * it while they're down, and the weapons pose it over this drawing's (a dance, a limp, a splat). With an instanced
   * crowd, an ask gives them a model of their own, made where they stand, and they're drawn with it until a frame goes by
   * with no ask, while they're on their feet and nothing is stuck to it: then they're back among the instances, so
   * whatever poses it asks every frame. Without one, someone asked for before their first draw gets theirs then, a frame
   * early. Either way an ask can add a model to the scene: undefined only for someone no longer in the crowd.
   */
  meshOf(n: Npc): PersonMesh | undefined {
    const m = this.meshByNpc.get(n);
    if (m) this.heldNext.add(n);
    if (m || !this.g.crowd.npcs.includes(n)) return m;
    this.heldNext.add(n);
    // asked for before their first draw, or (with an instanced crowd) the first time: drawn apart from now on, and out
    // of this frame's instances, which were set before this was asked
    const instance = this.instanceByNpc.get(n);
    if (instance !== undefined) this.crowdOf(n)?.hide(instance);
    return this.modelFor(n);
  }

  /**
   * A model of their own for `n`, in their clothes and at their size, where they stand, kept until they leave. With an
   * instanced crowd, the one they were last handed back from is used again, set straight, rather than a new mesh for
   * every dance, fall or splat
   */
  private modelFor(n: Npc): PersonMesh {
    const { look } = n,
      m =
        this.spareByNpc.get(n) ??
        (n.swimwear && this.g.swimwear
          ? this.g.swimwear.parts(look.shirt, look.pants, look.hair)
          : this.g.personParts(look.shirt, look.pants, look.hair, !!n.fighter));
    this.spareByNpc.delete(n);
    m.scale.setScalar(n.scale);
    m.position.set(n.x, this.groundUnder(n).now, n.z);
    m.rotation.set(0, -n.h, 0); // a dance, a limp or a stumble may have left it turned or tipped
    for (const leg of m.legs) leg.rotation.set(0, 0, 0);
    if (m.arms) for (const arm of m.arms) arm.rotation.set(0, 0, 0); // a fighter's, left raised to fire
    m.visible = true;
    this.g.scene.add(m);
    this.meshByNpc.set(n, m);
    this.partsByMesh.set(m, m.children.length);
    return m;
  }

  /** Whether `n`'s model can go, for the instances to draw them: nobody asked for it since the last frame, and nothing is stuck to it. */
  private isFree(n: Npc, m: PersonMesh) {
    return !this.heldNow.has(n) && m.children.length === this.partsByMesh.get(m);
  }

  /** Called before every step, as Smoothing's remember is: the ground under everyone on their feet is where they were. */
  remember() {
    for (const n of this.g.crowd.npcs) {
      if (n.down) continue;
      const ground = this.groundUnder(n);
      ground.before = ground.now;
    }
  }

  /**
   * Puts everyone on their feet where `pose` says to draw them, facing their way, with their legs mid-stride, `alpha`
   * (0 to 1) of the way from the ground under them before the last step to the ground under them now. Anyone knocked down
   * is the ragdolls' to draw (render/ragdoll-meshes.ts). Every frame, not only when someone moved: a person standing still
   * still brings their legs together.
   */
  update(pose: NpcPose, alpha: number) {
    const { meshByNpc } = this,
      { npcs } = this.g.crowd,
      swimmers = this.g.swimwear?.instanced,
      bathing = this.g.swimwear?.poses;
    // who was asked for since the last frame is read below; asks from now on count for the next
    const held = this.heldNext;
    this.heldNext = this.heldNow;
    this.heldNow = held;
    this.heldNext.clear();
    this.instanceByNpc.clear();
    this.g.instanced?.begin();
    swimmers?.begin();
    // Keys, not entries: an entry is a new [key, value] array per pedestrian, every frame (as cat-meshes.ts walks them)
    for (const n of meshByNpc.keys())
      if (!npcs.includes(n)) {
        meshByNpc.get(n)?.removeFromParent(); // gone from the crowd: out of range, or after a teleport
        meshByNpc.delete(n);
      }
    for (const n of npcs) {
      const instanced = this.crowdOf(n);
      // a model of their own: everyone's without an instanced crowd, and only whoever needs one with it
      let m = meshByNpc.get(n) ?? (instanced ? undefined : this.modelFor(n));
      if (n.down) {
        if (m) this.heldNext.add(n); // the ragdolls hold it hidden, and show it again when they get up
        continue;
      }
      pose(n, _at);
      const swing = Math.sin(n.phase) * LEG_SWING_RAD;
      // the ground is set, not the model's height kept: the weapons' hops lift the model after this. Someone drawn
      // where they are (they got up, were moved too far for a step, or are new since the last step) is on the ground there
      const ground = this.groundUnder(n);
      let y = _at.x === n.x && _at.z === n.z ? ground.now : ground.before + (ground.now - ground.before) * alpha;
      // a bather lying on their towel is drawn where it lies, tipped with the sand under it
      const lying = !!n.bathe && !!bathing?.lying(n, _lying);
      if (lying) {
        _at.x = _lying.x;
        _at.z = _lying.z;
        _at.h = _lying.h;
        y = _lying.y;
      } else if (n.bathe && bathing?.idle?.(n, _idle)) {
        // standing in the water or on the jetty: looking about, and rising and sinking with the water
        _at.h += _idle.dh;
        y += _idle.dy;
      }
      if (instanced && (!m || this.isFree(n, m))) {
        _swing = swing;
        _arms = n.bathe && bathing ? bathing.arms(n) : 0;
        _crowdPose.x = _at.x;
        _crowdPose.y = y;
        _crowdPose.z = _at.z;
        _crowdPose.h = _at.h;
        _crowdPose.scale = n.scale;
        _crowdPose.look = n.look;
        _crowdPose.tilt = lying ? _lying.tilt : 0;
        _crowdPose.roll = lying ? _lying.roll : 0;
        const instance = instanced.add(_crowdPose);
        if (instance >= 0) {
          this.instanceByNpc.set(n, instance);
          if (m) {
            m.removeFromParent(); // done with: drawn as an instance again, and kept for their next model
            meshByNpc.delete(n);
            this.spareByNpc.set(n, m);
          }
          continue;
        }
        m ??= this.modelFor(n); // past the most the crowd draws: a model of their own, kept while it's full
      }
      if (m) {
        m.legs[0].rotation.x = swing;
        m.legs[1].rotation.x = -swing;
        m.position.set(_at.x, y, _at.z);
        m.rotation.y = -_at.h;
        // turned, then tipped across, then back, as the instances are; someone with a towel is set upright again off it
        if (n.towel) {
          m.rotation.set(lying ? _lying.tilt : 0, -_at.h, lying ? _lying.roll : 0, 'YZX');
          if (m.blob) m.blob.visible = !lying; // a blob tipped with them would stand on end
        }
      }
    }
    this.g.instanced?.end();
    swimmers?.end();
  }

  // the instanced crowd n is drawn in: the swimmers' in swimwear, where there's a way to draw it
  private crowdOf(n: Npc) {
    return n.swimwear && this.g.swimwear ? this.g.swimwear.instanced : this.g.instanced;
  }

  /** The ground under `n`, looked up again only if they've moved since it last was. */
  private groundUnder(n: Npc): Ground {
    let ground = this.groundByNpc.get(n);
    if (!ground) {
      const y = this.g.groundAt(n.x, n.z);
      ground = { x: n.x, z: n.z, now: y, before: y };
      this.groundByNpc.set(n, ground);
    } else if (ground.x !== n.x || ground.z !== n.z) {
      ground.x = n.x;
      ground.z = n.z;
      ground.now = this.g.groundAt(n.x, n.z);
    }
    return ground;
  }
}
