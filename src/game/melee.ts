// Fighting up close (lab melee, #2185): the trigger on Hands shoves and the aim kicks (#616), and the trigger with the
// shovel in your hands swings it (#341). The weapons (pickadoll.ts) hand the presses over while no weapon is out; this
// runs the swing on the game's steps: the hit lands partway through, on whoever sim/melee.ts finds in front of you.

import type { Npc } from './pedestrians';
import type { Ragdolls } from './ragdolls';
import { damageFighter, FIGHTER } from './sim/fighter';
import { GUN_FEEL } from './sim/gun-feel';
import type { Inventory } from './sim/inventory';
import { MELEE_MOVES, MeleeMove, SHOVE_AGAIN_S, SHOVE_OVER_MS, swingTarget, walledOff } from './sim/melee';
import { SHOVEL } from './sim/shovel';

/** Which button was pressed: the trigger (left mouse, X, Fire) or the aim (right mouse, C, Aim). */
export const MeleeButton = { HIT: 'hit', KICK: 'kick' } as const;
export type MeleeButton = (typeof MeleeButton)[keyof typeof MeleeButton];

export interface MeleeDeps {
  /** y: your feet over the ground (m), up on a car or a roof or in a jump */
  readonly player: { readonly x: number; readonly z: number; readonly h: number; readonly y: number };
  /** the ground's height at (x, z) (m) */
  groundAt(x: number, z: number): number;
  /** the walls you walk against on foot (BuildingIndex.collide, passing over the roof under your feet): true on contact */
  collide(o: { x: number; z: number }, r: number): boolean;
  readonly inventory: Pick<Inventory, 'held'>;
  readonly crowd: { readonly npcs: readonly Npc[] };
  readonly ragdolls: Pick<Ragdolls, 'push'>;
  /** a hit too light to knock `n` over makes them flinch and step back along (dx, dz), as a light shot does */
  stagger(n: Npc, dx: number, dz: number): void;
  /** someone went over: what it costs (a star, #341, kept to one for a run of knocks with the car's: Ragdolls.costStar) */
  knockedDown(): void;
  /** you are down yourself: no swing starts, and one under way stops */
  readonly isDown: boolean;
  /** the guns' hit pause: the picture holds this long (s) */
  holdPicture(seconds: number): void;
  /** the thud of someone going over at (x, z), thrown at `speedMs` */
  thud(x: number, z: number, speedMs: number): void;
}

/** The swing being made, for the pose: the move and how far through it (0..1). */
export interface Swing {
  move: MeleeMove;
  k: number;
}

export class Melee {
  private move: MeleeMove | null = null;
  private t = 0; // s into the swing
  private hasHit = false; // whether this swing's hit has landed (or found no one)
  private clockS = 0; // the steps' own clock (s), for SHOVE_AGAIN_S
  private readonly shovedAtS = new Map<Npc, number>(); // when each person was last shoved and stayed up (clockS)
  private readonly drawn: Swing = { move: MeleeMove.SHOVE, k: 0 };

  constructor(private readonly g: MeleeDeps) {}

  /** A press on Hands, or with an item in your hands: starts its move, unless a swing is still going. */
  press(button: MeleeButton) {
    if (this.move || this.g.isDown) return false;
    const held = this.g.inventory.held,
      move =
        button === MeleeButton.KICK
          ? MeleeMove.KICK
          : held === SHOVEL.id
            ? MeleeMove.SHOVEL
            : held === null
              ? MeleeMove.SHOVE
              : null; // something in your hands that doesn't swing
    if (!move) return false;
    this.move = move;
    this.t = 0;
    this.hasHit = false;
    return true;
  }

  /** The swing under way, or null; the same object each time, changed as the swing goes on. */
  get swing(): Readonly<Swing> | null {
    if (!this.move) return null;
    this.drawn.move = this.move;
    this.drawn.k = Math.min(1, this.t / MELEE_MOVES[this.move].swingS);
    return this.drawn;
  }

  /** Lets go of a swing at once, as getting into a car or knocked over does. */
  stop() {
    this.move = null;
  }

  /** On each of the game's steps. */
  step(dt: number) {
    this.clockS += dt;
    if (this.g.isDown) this.move = null;
    if (!this.move) return;
    const spec = MELEE_MOVES[this.move];
    this.t += dt;
    if (!this.hasHit && this.t >= spec.hitAt * spec.swingS) {
      this.hasHit = true;
      this.land(this.move);
    }
    if (this.t >= spec.swingS) this.move = null;
  }

  private land(move: MeleeMove) {
    const { player, crowd, groundAt, collide } = this.g,
      spec = MELEE_MOVES[move],
      n = swingTarget(crowd.npcs, player.x, player.z, player.h, spec, {
        y: groundAt(player.x, player.z) + player.y,
        feetY: p => groundAt(p.x, p.z), // the crowd walks on the ground
        blocked: (ax, az, bx, bz) => walledOff(collide, ax, az, bx, bz),
      });
    if (!n) return;
    const d = Math.hypot(n.x - player.x, n.z - player.z),
      // straight away from you; one right on top of you goes the way you face
      dx = d > 1e-6 ? (n.x - player.x) / d : Math.sin(player.h),
      dz = d > 1e-6 ? (n.z - player.z) / d : -Math.cos(player.h);
    // a fighter (the arena's Halmgubbar) takes the swing as health; the blow that floors them throws them down utslagen,
    // as a shot's does (Pickadoll.hitPerson). Up from the ragdoll but still utslagen, they take nothing, and the push below
    // only knocks them over again
    if (n.fighter && damageFighter(n.fighter, spec.hp)) {
      this.shovedAtS.delete(n);
      this.g.ragdolls.push(n, dx, dz, FIGHTER.UTSLAGEN_THROW_MS, true);
      this.g.holdPicture(GUN_FEEL.HITSTOP_LONG_S);
      this.g.thud(n.x, n.z, FIGHTER.UTSLAGEN_THROW_MS);
      return;
    }
    let pushMs = spec.pushMs;
    // forget shoves too old to count, so people who left the crowd don't stay in the map
    for (const [m, at] of this.shovedAtS) if (this.clockS - at > SHOVE_AGAIN_S) this.shovedAtS.delete(m);
    if (move === MeleeMove.SHOVE) {
      const last = this.shovedAtS.get(n);
      if (last === undefined || this.clockS - last > SHOVE_AGAIN_S) {
        this.shovedAtS.set(n, this.clockS);
        this.g.stagger(n, dx, dz);
        this.g.holdPicture(GUN_FEEL.HITSTOP_S);
        return;
      }
      pushMs = SHOVE_OVER_MS; // the second shove in a row
    }
    this.shovedAtS.delete(n);
    if (!this.g.ragdolls.push(n, dx, dz, pushMs, true)) {
      this.g.stagger(n, dx, dz); // too many down already: a flinch instead
      return;
    }
    this.g.holdPicture(move === MeleeMove.SHOVEL ? GUN_FEEL.HITSTOP_LONG_S : GUN_FEEL.HITSTOP_S);
    this.g.thud(n.x, n.z, pushMs);
    if (!n.fighter) this.g.knockedDown(); // a fighter is there to be hit: knocking one over is no crime
  }
}
