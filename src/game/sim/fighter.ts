// A fighter: someone who takes hits as health, and at none is utslagen (docs/plans/hero-battle.md, "Nobody dies"):
// they go over, lie a while with birds round their head, and get up whole again. The first is Halmgubben, the arena's
// training dummy (../arena.ts); the hero kits (#1323), companions and gang enemies are fighters too, and act on one from
// outside, so the moves, cooldowns and statuses they bring are theirs, not this file's. A fighter is an ECS component:
// plain data on whoever carries it (a person in the crowd: Npc.fighter), copied as it is to a worker or over the network.
// Pure: no three.js, no DOM.
import { WeaponId } from './weapon-id';

/** Which side a fighter is on. More come with the hero battle's teams. */
export const Team = {
  /** the player's side */
  PLAYER: 'player',
  /** there to be hit: the arena's training dummy */
  TARGETS: 'targets',
} as const;
export type Team = (typeof Team)[keyof typeof Team];

export const FIGHTER = {
  /** a training dummy's health: the player's own HP_MAX (health.ts), so its bar reads as yours would (HP) */
  DUMMY_HP: 100,
  /**
   * health a hit takes for each N·s of push it carries: the push a shot's blot gives it (sim/splat.ts), the one that
   * throws and staggers people. The Pickadoll's 40 N·s takes 10 HP, the Älgstudsare's 200 N·s 50: the light guns, whose
   * push grows with the blot's size cubed, barely scratch one, as they only stagger a person
   */
  HP_PER_NS: 0.25,
  /** a hit on the head takes this much more, by its push: as much as it throws a person further (pickadoll.ts' HEAD_THROW_K) */
  HEAD_HP_K: 1.5,
  /**
   * a gun's headshot (FIGHTER_HP_BY_WEAPON) takes this much more: as a shooter's does, two body hits' worth. A hit by
   * its push keeps HEAD_HP_K, as do its throw and its hold of the picture, so only the guns' health counts double
   */
  GUN_HEAD_HP_K: 2,
  /**
   * lying utslagen, from the hit that floors them to standing whole again (s): about as long as a ragdoll takes to fly,
   * lie and get up (sim/ragdoll.ts), and short enough for a training dummy to be ready again. A round's longer wait
   * to come back at its team's start is the round's rule, not the fighter's
   */
  UTSLAGEN_S: 4,
  /** how long a hit's flinch lasts (s): as long as the Pickadoll's stumble (pickadoll.ts), which its push already gives them */
  FLINCH_S: 0.35,
  /**
   * the speed the hit that floors them pushes them over at (m/s): well under the push a car needs (HIT_MIN_MS), so they
   * fold where they stood, their middle about a body's length off, instead of flying the 2.5 to 5 m that push gives
   */
  UTSLAGEN_THROW_MS: 1.5,
} as const;

/** Someone who takes hits as health. */
export interface Fighter {
  team: Team;
  /** health left, 0 … hpMax (HP) */
  hp: number;
  hpMax: number;
  /** s left lying utslagen; 0 while they stand */
  outS: number;
  /** s left of the flinch from the last hit */
  flinchS: number;
  /** once utslagen they stay down, out of the fight for good: the arena's challenge, where a round is won by downing all */
  staysDown: boolean;
  /** s left of their aim before they fire, which a mark over them warns of; 0 when not aiming */
  aimS: number;
  /** how long this aim is in all (s): the mark grows over it */
  aimForS: number;
}

export const newFighter = (team: Team, hpMax: number, staysDown = false): Fighter => ({
  team,
  hp: hpMax,
  hpMax,
  outS: 0,
  flinchS: 0,
  staysDown,
  aimS: 0,
  aimForS: 0,
});

/** Whether they are utslagen: down, and taking no hits until they are up again. */
export const isUtslagen = (f: Readonly<Fighter>) => f.outS > 0;

/**
 * Whether f was floored this very step: the hit that floors them sets their time utslagen, and the push that throws them
 * down comes with it, before stepFighter counts it down. One pushed over again while still utslagen wasn't.
 */
export const justFloored = (f: Readonly<Fighter>) => f.outS === Infinity || f.outS === FIGHTER.UTSLAGEN_S;

/**
 * The health one body hit from each gun takes (HP), by weapon id: a shooter's numbers, so a Halmgubbe of 100 goes down
 * as he would in one, whatever the gun's push. Push follows the blot's size cubed (sim/splat.ts), which left the light
 * guns at a scratch: the Kpisten took 11 headshots. At 100 HP, body / head hits to down: the Ärtpuffra's pull 8 / 4
 * (its seven peas each take a seventh, as their push does), the Pickadoll 5 / 3, the Kpisten 4 / 2 (a burst downs on
 * the head), Repan 4 / 2, the Hagelbössa's pellet 7 / 4 (a pull up close), the Luftgevär 3 / 2, the Älgstudsare and
 * Tysta Tora, its silenced kin, 2 / 1 (still 1 on Hard's 150), the Minigun 17 / 9. A gun not here (the thrown ones,
 * the hooks, Guldärtpuffran's homing pea, the weakest on purpose) takes health by its push, as hpLossOf. Tunable as
 * arena.gun-hp.<id>
 */
export const FIGHTER_HP_BY_WEAPON: Partial<Record<WeaponId, number>> = {
  [WeaponId.ARTPUFFRA]: 14,
  [WeaponId.PICKADOLL]: 20,
  [WeaponId.KPISTEN]: 25,
  [WeaponId.REPAN]: 28,
  [WeaponId.HAGELBOSSA]: 15,
  [WeaponId.LUFTGEVAR]: 34,
  [WeaponId.ALGSTUDSARE]: 75,
  [WeaponId.TYSTA_TORA]: 75,
  [WeaponId.MINIGUN]: 6,
};

/**
 * The health a hit from `weapon` takes (HP): its body hit from FIGHTER_HP_BY_WEAPON times `shotK` (the shot's share of
 * it: a scattered shard's part, a shot sized up or down by its shooter, as its push is), on the head or not; a gun not
 * in the table by its push `pushNs` (N·s), as hpLossOf.
 */
export function fighterHpLossOf(weapon: WeaponId, pushNs: number, shotK: number, isHead = false): number {
  const hp = FIGHTER_HP_BY_WEAPON[weapon as WeaponId];
  if (hp === undefined) return hpLossOf(pushNs, isHead);
  return Math.max(0, hp * shotK) * (isHead ? FIGHTER.GUN_HEAD_HP_K : 1);
}

/** The health a hit takes that carries `pushNs` (N·s) of push, on the head or not (HP). */
export const hpLossOf = (pushNs: number, isHead = false) =>
  Math.max(0, pushNs) * FIGHTER.HP_PER_NS * (isHead ? FIGHTER.HEAD_HP_K : 1);

/** Takes `hp` health from f, unless they are utslagen already. True when this hit floors them. */
export function damageFighter(f: Fighter, hp: number): boolean {
  if (isUtslagen(f) || hp <= 0) return false;
  f.hp = Math.max(0, f.hp - hp);
  f.flinchS = FIGHTER.FLINCH_S;
  if (f.hp > 0) return false;
  f.outS = f.staysDown ? Infinity : FIGHTER.UTSLAGEN_S;
  f.flinchS = 0;
  return true;
}

/**
 * f no longer stays down once utslagen: the round that kept them down is over. Downed for good already, they get up as
 * from an ordinary hit, UTSLAGEN_S from now.
 */
export function letGetUp(f: Fighter) {
  f.staysDown = false;
  if (f.outS === Infinity) f.outS = FIGHTER.UTSLAGEN_S;
}

/** Moves f on by dt (s): the flinch fades, and once the time utslagen is over they are up with their health back. */
export function stepFighter(f: Fighter, dt: number) {
  f.flinchS = Math.max(0, f.flinchS - dt);
  if (f.outS <= 0) return;
  f.outS = Math.max(0, f.outS - dt);
  if (f.outS === 0) f.hp = f.hpMax;
}
