// The Halmgubbar's guns (arena.ts): each one who shoots holds his gun, the model your own hand holds (gun-models.ts), in
// a right arm of his own (the crowd's model with arms, pedestrian-meshes.ts), carried low and brought up level as he
// aims and fires. A two-handed gun brings the left arm up under it. Knocked down, the ragdolls draw him, and his model
// with its gun is hidden. Rendering only: reads the arena and the crowd.
import type * as THREE from 'three';
import type { BotHolding } from '#game/arena';
import type { Npc } from '#game/pedestrians';
import { WEAPONS, type WeaponId } from '#game/sim/shots';
import { GunsInHand } from './gun-models';
import type { PersonMesh } from './pedestrian-meshes';
import type { GunLook } from './shot-fx';

/** the box person's arm, shoulder to hand (person-body.ts): the gun's grip is in the fist at its end (m) */
const ARM_M = 0.6;
/** the right arm's turn forward from hanging (rad): carried low, and level to aim and fire */
const CARRY_RAD = 0.75,
  AIM_RAD = Math.PI / 2;
/** a two-handed gun: the left arm comes up with the right, a little lower and turned in to hold it from under, as yours does (pickadoll.ts) (rad) */
const SUPPORT_LOW_RAD = 0.1,
  SUPPORT_IN_RAD = 0.8;

const TWO_HANDED = new Set<WeaponId>(WEAPONS.filter(w => 'twoHanded' in w).map(w => w.id));

export interface ArenaGunsDeps {
  /** the Halmgubbar on the grounds */
  bots(): readonly BotHolding[];
  /** a person's own model, made for them if they're among the instances: asked every frame, so it stays theirs */
  meshOf(n: Npc): PersonMesh | undefined;
}

/** One Halmgubbe's gun: a holder of his own, as a gun's model is one holder's, and the arm it's on. */
interface Held {
  holder: GunsInHand;
  weapon: WeaponId | null;
  look: GunLook | null;
  arm: THREE.Object3D | null;
  isSeen: boolean;
}

/** Puts each shooting Halmgubbe's gun in his hand once a frame. */
export class ArenaGuns {
  private readonly heldByNpc = new Map<Npc, Held>();
  /** holders let go by those who left, for the next: each keeps the models it made, so none are made twice */
  private readonly spare: GunsInHand[] = [];

  constructor(private readonly g: ArenaGunsDeps) {}

  update() {
    for (const n of this.heldByNpc.keys()) this.heldByNpc.get(n)!.isSeen = false; // keys, not entries: no pair made per bot each frame
    for (const b of this.g.bots()) {
      if (b.accuracy === null) continue; // a target who doesn't shoot holds nothing
      const m = this.g.meshOf(b.n);
      if (!m?.arms) continue;
      const left = m.arms[0],
        right = m.arms[1];
      let h = this.heldByNpc.get(b.n);
      if (!h) {
        h = { holder: this.spare.pop() ?? new GunsInHand(false), weapon: null, look: null, arm: null, isSeen: false };
        this.heldByNpc.set(b.n, h);
      }
      h.isSeen = true;
      if (h.weapon !== b.weapon || h.arm !== right) {
        h.look?.model.removeFromParent();
        h.weapon = b.weapon;
        h.arm = right;
        h.look = h.holder.look(b.weapon);
        if (h.look) {
          (m.hands?.[1] ?? right).add(h.look.model);
          h.look.model.position.set(0, -ARM_M, 0); // held by its grip, as your hand holds it (shot-fx.ts kickGun)
        }
      }
      const isUp = (b.n.fighter?.aimS ?? 0) > 0 || b.burstLeft > 0,
        turn = isUp ? AIM_RAD : CARRY_RAD;
      right.rotation.set(turn, 0, 0);
      if (TWO_HANDED.has(b.weapon)) left.rotation.set(turn - SUPPORT_LOW_RAD, 0, SUPPORT_IN_RAD);
      else left.rotation.set(0, 0, 0);
    }
    for (const n of this.heldByNpc.keys()) {
      const h = this.heldByNpc.get(n)!;
      if (h.isSeen) continue;
      h.look?.model.removeFromParent();
      this.spare.push(h.holder);
      this.heldByNpc.delete(n);
    }
  }
}
