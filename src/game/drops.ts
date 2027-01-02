// Drops in the game (sim/drops.ts has the rules): who drops what when you knock them out, walking over what lies there,
// the ostkaka set out in the village, and the dev console's `drop`. No three.js, no DOM: render/drop-props.ts draws them.
import { makeRnd, type Rnd } from '#world/random';
import { choice, command, int, optional } from './command-args';
import { type Commands, type Outcome, refuse } from './commands';
import { earn, fmtKr, type Wallet } from './economy';
import { type Health, HP_MAX, heal, OSTKAKA_HP } from './health';
import { INTERACTION_RANK, INTERACTION_REFUSAL, type Interaction, type Offer } from './interactions';
import type { Npc } from './pedestrians';
import {
  addDrop,
  ageDrops,
  DropKind,
  type Dropped,
  dropInReach,
  type GroundDrop,
  gunKeyOf,
  HALMGUBBE_DROPS,
  OSTKAKA,
  OSTKAKA_SPOTS,
  PASTORNS_BIBEL,
  rollDrop,
  VILLAGER_DROPS,
  weaponDrop,
} from './sim/drops';
import { type Fighter, justFloored } from './sim/fighter';
import { GUN_BUILDS, type GunBuild } from './sim/gun-builds';
import type { WeaponId } from './sim/weapon-id';

/** the drops' own stream of rolls, so a drop doesn't shift any other roll in the game */
const DROPS_SEED = 3030;
/** how far in front of you `drop` lays one (m), and how far to the right of one already lying there the next goes */
const DROP_AHEAD_M = 2.5,
  DROP_BESIDE_M = 1;
/** a Halmgubbe's ostkaka lies this far east of the gun he drops (m), so the two don't cover each other */
const BESIDE_GUN_M = 0.6;
/** how long a pickup's line shows (s) */
const LINE_S = 2.5;
/** the words `drop` takes besides a weapon's id */
const DropWord = { OSTKAKA: 'ostkaka', MONEY: 'money', BIBLE: 'bibel' } as const;
/** what walking over a drop says when it is left lying */
const REFUSED = {
  FULL_HEALTH: 'You’re full. The ostkaka can wait.',
  SAME_GUN: (name: string) => `You have this ${name} already.`,
  HAVE_IT: (name: string) => `You have ${name} already.`,
  BAG_FULL: 'No room for more ostkaka in your bag.',
  NONE_IN_BAG: 'No ostkaka in your bag.',
  DOWN: 'Not while you’re down.',
} as const;
/** why `drop`, `swap-gun` and `eat-ostkaka` refuse */
const DROP_REFUSAL = {
  AMOUNT: 'drop-amount',
  NO_FIT: 'build-does-not-fit',
  FULL_HEALTH: 'full-health',
  NO_OSTKAKA: 'no-ostkaka',
  DOWN: 'down',
} as const;
/** the player command that eats a slice from your bag, which the bag screen and its quick key run */
export const EAT_COMMAND = 'eat-ostkaka';
/** the player command E runs on another build of a gun you own: yours for the one lying there */
const SWAP_COMMAND = 'swap-gun';
/** E's offer at another build of a gun you own; one object, as the prompt asks every frame */
const SWAP_OFFER: Offer = { label: 'Swap for this build', run: SWAP_COMMAND };
/** a money drop from `drop money` without an amount (kr) */
const DROP_KR = 50;

/** What the drops read from the rest of the game. The getters are read when used. */
export interface DropsDeps {
  health: Health;
  drawHealth(): void;
  wallet: Wallet;
  toast(line: string, secs?: number): void;
  groundAt(x: number, z: number): number;
  /** you on foot: where you stand and face (h: 0 north, π/2 east) */
  readonly player: { readonly x: number; readonly z: number; readonly h: number };
  /** the height of your feet (m): a drop on the ground under the roof or bridge you stand on isn't in reach */
  readonly feetY: number;
  /** whether you can take what you walk over: on foot, up, and outdoors; not in a car, knocked down or in a house */
  readonly canTake: boolean;
  /** an ostkaka eaten mid-round in the arena: a lost heart back (Arena.heartBack); false with no round running */
  heartBack(): boolean;
  /** the gun key (gunKeyOf) of the `weapon` you own, its build as you carry it; null when you don't own one */
  yourGunKey(weapon: string): string | null;
  /** the weapon a Halmgubbe holds, for him to drop (Arena.gunOf); null for anyone with none */
  gunOf(n: Npc): WeaponId | null;
  /** gives you a weapon you don't own yet */
  giveWeapon(item: string): void;
  /** the build your `weapon` is drawn and fires as now (Pickadoll.buildOf) */
  yourBuild(weapon: string): GunBuild | undefined;
  /** puts `build` on your `weapon` (Pickadoll.fit), keeping its ammo; false, and nothing changes, when it can't */
  fitGun(weapon: string, build: GunBuild): boolean;
  /** whether `weapon` is only lent you (the range, the arena's rack), not your own (Pickadoll.isOnLoan) */
  isOnLoan(weapon: string): boolean;
  /** the lent `weapon` is yours to keep from now: its loan ends without taking it back (Pickadoll.keepLoaned) */
  keepLoaned(weapon: string): void;
  /** whether another ostkaka fits in your bag */
  roomForOstkaka(): boolean;
  /** puts an ostkaka in your bag, which has room */
  bagOstkaka(): void;
  /** takes one ostkaka from your bag; false, and nothing taken, with none there */
  takeOstkaka(): boolean;
  /** whether you own `item` already: a lost thing you carry is left lying */
  owns(item: string): boolean;
  /** puts a lost thing in your bag, to give back to whoever lost it */
  bagLost(item: string): void;
  /** an item's name, as players read it */
  nameOf(item: string): string;
  /** the weapons that can drop: those you can have (another character's own takes one's place); one with no model
   * floats as a placeholder crate */
  readonly weaponIds: readonly string[];
}

export class Drops {
  /** what lies on the ground now, oldest first: render/drop-props.ts draws it, the test hook counts it */
  readonly list: GroundDrop[] = [];
  /** the ostkaka set out in the village, one per OSTKAKA_SPOTS, while not taken this visit: drawn as the drops are */
  readonly placed: GroundDrop[];
  private readonly g: DropsDeps;
  private readonly rnd: Rnd;
  /** the dropped one and the placed one you stand on that refused you (full health, a gun you own, a full bag): its line
   * shows once, not every step, though it is asked again each step, so it is taken once it can be */
  private refused: GroundDrop | null = null;
  private refusedPlaced: GroundDrop | null = null;
  /** the drops' clock (s), and the time each fighter last dropped: one floor-down drops once, whoever asks twice */
  private clockS = 0;
  private readonly droppedAtS = new WeakMap<Fighter, number>();

  constructor(g: DropsDeps, rnd: Rnd = makeRnd(DROPS_SEED)) {
    this.g = g;
    this.rnd = rnd;
    this.placed = OSTKAKA_SPOTS.map(s => ({
      kind: DropKind.HEALTH,
      item: OSTKAKA.id,
      kr: 0,
      gunKey: '',
      build: undefined,
      x: s.x,
      y: g.groundAt(s.x, s.z),
      z: s.z,
      ageS: 0,
      isKept: false,
    }));
  }

  /**
   * You knocked n out (Ragdolls' downedByYou). A Halmgubbe drops the gun he holds every time you floor him, no roll, and
   * keeps fighting with it (what drops is a copy), and rolls on the arena's table for an ostkaka beside it. Someone in
   * the village rolls on theirs only the first time, whatever it gave. An arrow, so it can be passed on.
   */
  readonly downedByYou = (n: Npc, at: { readonly x: number; readonly z: number } = n): void => {
    const f = n.fighter;
    if (f) {
      if (!justFloored(f) || this.droppedAtS.get(f) === this.clockS) return;
      this.droppedAtS.set(f, this.clockS);
      const held = this.g.gunOf(n),
        gun = held && this.g.weaponIds.includes(held) ? held : null; // one you can't have, or with no model, stays his
      if (gun) this.lay(weaponDrop(gun), at.x, at.z);
      this.lay(rollDrop(HALMGUBBE_DROPS, this.rnd), at.x + (gun ? BESIDE_GUN_M : 0), at.z);
      return;
    }
    if (n.hasRolledDrop) return;
    n.hasRolledDrop = true;
    this.lay(rollDrop(VILLAGER_DROPS, this.rnd), at.x, at.z);
  };

  /** Each step: the drops age and go, and on foot you take what you walk over. */
  step(dt: number) {
    this.clockS += dt;
    ageDrops(this.list, dt);
    if (!this.g.canTake) {
      this.refused = this.refusedPlaced = null;
      return;
    }
    const { x, z } = this.g.player,
      y = this.g.feetY;
    // a dropped one and a placed one each: one that refuses you doesn't hide the other
    const d = dropInReach(this.list, x, y, z);
    if (d) {
      const why = this.refusal(d);
      // another build of a gun you own stays lying for E to swap it for yours (swapOffer), without a line of its own
      if (this.swappable(d)) {
        // nothing: the prompt offers the swap
      } else if (why === null) {
        this.list.splice(this.list.indexOf(d), 1);
        this.g.toast(this.take(d), LINE_S);
      } else if (d !== this.refused) this.g.toast(why, LINE_S);
    }
    this.refused = d && this.list.includes(d) ? d : null;
    const p = dropInReach(this.placed, x, y, z);
    if (p) {
      const why = this.bagRefusal();
      if (why === null) {
        this.placed.splice(this.placed.indexOf(p), 1);
        this.g.toast(this.bag(), LINE_S);
      } else if (p !== this.refusedPlaced) this.g.toast(why, LINE_S);
    }
    this.refusedPlaced = p && this.placed.includes(p) ? p : null;
  }

  /**
   * Takes away every drop lying on the ground, the arena's grounds laid anew or left: not the ostkaka set out, nor a gun
   * of yours you swapped away (isKept), which stays where you left it.
   */
  clear() {
    for (let i = this.list.length - 1; i >= 0; i--) if (!this.list[i].isKept) this.list.splice(i, 1);
    this.refused = null;
  }

  /** Lays what `what` names in front of you, beside any drop already there: the dev console's `drop`. Its line. */
  dropAhead(what: string, kr?: number): string | Outcome {
    if (kr !== undefined && what !== DropWord.MONEY)
      return refuse(DROP_REFUSAL.AMOUNT, 'Only money takes an amount: drop money 80.');
    const d: Dropped =
      what === DropWord.OSTKAKA
        ? { kind: DropKind.HEALTH, item: OSTKAKA.id, kr: 0, gunKey: '', build: undefined }
        : what === DropWord.MONEY
          ? { kind: DropKind.MONEY, item: '', kr: kr ?? DROP_KR, gunKey: '', build: undefined }
          : what === DropWord.BIBLE
            ? { kind: DropKind.LOST, item: PASTORNS_BIBEL.id, kr: 0, gunKey: '', build: undefined }
            : weaponDrop(what as WeaponId);
    const { x, z, h } = this.g.player,
      fx = Math.sin(h),
      fz = -Math.cos(h); // a heading h faces (sin h, −cos h); its right is (cos h, sin h)
    let ax = x + fx * DROP_AHEAD_M,
      az = z + fz * DROP_AHEAD_M;
    for (let i = 0; i < this.list.length && dropInReach(this.list, ax, this.g.groundAt(ax, az), az); i++) {
      ax -= fz * DROP_BESIDE_M;
      az += fx * DROP_BESIDE_M;
    }
    this.lay(d, ax, az);
    return `Dropped: ${d.kind === DropKind.MONEY ? fmtKr(d.kr) : this.g.nameOf(d.item)}.`;
  }

  private lay(d: Dropped | null, x: number, z: number) {
    if (d) addDrop(this.list, d, x, this.g.groundAt(x, z), z);
  }

  // why walking over a drop doesn't take it, which it says once; null when it can be taken
  private refusal(d: GroundDrop): string | null {
    const g = this.g;
    if (d.kind === DropKind.HEALTH && g.health.hp >= HP_MAX) return REFUSED.FULL_HEALTH; // as the kiosk won't feed you full
    if (d.kind === DropKind.LOST && g.owns(d.item)) return REFUSED.HAVE_IT(g.nameOf(d.item));
    if (d.kind !== DropKind.WEAPON) return null;
    // one you're only lent: the one lying there is yours to keep, whatever its build
    if (g.yourGunKey(d.item) === d.gunKey && !g.isOnLoan(d.item)) return REFUSED.SAME_GUN(g.nameOf(d.item));
    return null;
  }

  // another build of a gun you own: you carry one build of each (Pickadoll's fitted, by weapon), so walking over it
  // doesn't take it, which would wipe the bench's work on yours; E swaps the two instead
  private swappable(d: GroundDrop): boolean {
    if (d.kind !== DropKind.WEAPON || !d.build || this.g.isOnLoan(d.item)) return false;
    const yours = this.g.yourGunKey(d.item);
    return yours !== null && yours !== d.gunKey;
  }

  // the dropped gun you stand on that E would swap for yours, or null
  private swapInReach(): GroundDrop | null {
    if (!this.g.canTake) return null;
    const d = dropInReach(this.list, this.g.player.x, this.g.feetY, this.g.player.z);
    return d && this.swappable(d) ? d : null;
  }

  /**
   * Swaps your build of a gun for the one lying where you stand, and lays yours in its place, in its own glow, so you
   * can swap back: the player's `swap-gun`, which E runs. Your ammo stays as it was.
   */
  swapGun(): string | Outcome {
    const d = this.swapInReach();
    if (!d?.build) return refuse(INTERACTION_REFUSAL.NOT_IN_REACH, 'No other build of a gun you carry lies here.');
    const g = this.g,
      old = g.yourBuild(d.item);
    if (!g.fitGun(d.item, d.build)) return refuse(DROP_REFUSAL.NO_FIT, `That ${g.nameOf(d.item)} won’t take.`);
    const i = this.list.indexOf(d),
      left = weaponDrop(d.item as WeaponId, old);
    // yours lies where it lay, kept: it doesn't age away, nor go with the arena's grounds, so no build is lost
    this.list[i] = { ...left, x: d.x, y: d.y, z: d.z, ageS: 0, isKept: true };
    this.refused = null;
    const line = `Swapped: this ${g.nameOf(d.item)}’s build is yours. Yours lies here.`;
    g.toast(line, LINE_S); // E shows only a refusal itself
    return line;
  }

  /** E's offer while you stand on another build of a gun you own: swap it for yours. */
  readonly swapInteraction: Interaction = {
    rank: INTERACTION_RANK.GUN_SWAP,
    reaches: true,
    offer: () => (this.swapInReach() ? SWAP_OFFER : null),
  };

  // what walking over a drop does, and the line it says
  private take(d: GroundDrop): string {
    const g = this.g;
    switch (d.kind) {
      case DropKind.HEALTH:
        return this.eatSlice();
      case DropKind.MONEY:
        earn(g.wallet, d.kr);
        return '+' + fmtKr(d.kr);
      case DropKind.WEAPON: {
        // a build of yours made at the bench for a gun you're lent, or were: Pickadoll keeps it after the loan
        const kept = g.yourBuild(d.item);
        if (g.isOnLoan(d.item)) g.keepLoaned(d.item);
        else g.giveWeapon(d.item);
        // as it was dropped: a gilded or bench-made build, not your default or the one you last fitted
        if (!d.build || g.yourGunKey(d.item) === d.gunKey || !g.fitGun(d.item, d.build))
          return `${g.nameOf(d.item)}: yours.`;
        const left = weaponDrop(d.item as WeaponId, kept);
        if (left.gunKey === gunKeyOf(d.item, GUN_BUILDS[d.item as WeaponId])) return `${g.nameOf(d.item)}: yours.`; // yours was the default
        // your own build, which fitting the drop's replaced, lies where it lay, kept, as swapGun leaves it: none is lost
        this.list.push({ ...left, x: d.x, y: d.y, z: d.z, ageS: 0, isKept: true });
        return `${g.nameOf(d.item)}: yours, as it was dropped. Your build lies here.`;
      }
      case DropKind.LOST:
        g.bagLost(d.item);
        return `${g.nameOf(d.item)}: in your bag.`;
    }
  }

  // what eating a slice does, off the ground or from your bag, and the line it says
  private eatSlice(): string {
    const g = this.g;
    if (g.heartBack()) return `${OSTKAKA.name}: a heart back.`; // false outside a round, or with no heart lost
    heal(g.health, OSTKAKA_HP);
    g.drawHealth();
    return `${OSTKAKA.name}. +${OSTKAKA_HP} health.`;
  }

  /** Eats a slice from your bag, refused at full health as on the ground: the player's `eat-ostkaka`. */
  eatOstkaka(): string | Outcome {
    const g = this.g;
    if (g.health.hp <= 0) return refuse(DROP_REFUSAL.DOWN, REFUSED.DOWN); // knocked out in the arena, until you get up
    if (g.health.hp >= HP_MAX) return refuse(DROP_REFUSAL.FULL_HEALTH, REFUSED.FULL_HEALTH);
    if (!g.takeOstkaka()) return refuse(DROP_REFUSAL.NO_OSTKAKA, REFUSED.NONE_IN_BAG);
    const line = this.eatSlice();
    g.toast(line, LINE_S);
    return line;
  }

  // an ostkaka set out in the village goes in the bag, unless it's full
  private bagRefusal(): string | null {
    return this.g.roomForOstkaka() ? null : REFUSED.BAG_FULL;
  }
  private bag(): string {
    this.g.bagOstkaka();
    return `${OSTKAKA.name}: in your bag.`;
  }

  /** The dev console's `drop ostkaka|money [kr]|<weapon>`: lays one in front of you; and the player's `swap-gun` and `eat-ostkaka`. */
  registerCommands(commands: Pick<Commands, 'register'>) {
    commands.register(
      EAT_COMMAND,
      command({
        help: 'eat an ostkaka from your bag to get health back',
        details: `${OSTKAKA_HP} health, as one off the ground gives. Refused at full health.`,
        examples: [EAT_COMMAND],
        access: 'player',
        args: [],
        run: () => this.eatOstkaka(),
      }),
    );
    commands.register(
      SWAP_COMMAND,
      command({
        help: 'swap your build of a gun for the other build of it you stand on',
        details: 'Yours lies where it lay, so you can swap back. Your ammo stays as it was. E runs it.',
        examples: [SWAP_COMMAND],
        access: 'player',
        args: [],
        run: () => this.swapGun(),
      }),
    );
    commands.register(
      'drop',
      command({
        help: 'drop an ostkaka, money, a gun or Pastorn’s Bible in front of you',
        details: 'Walk over it to take it. `drop money 80` drops that many riksdaler; a gun by its weapon id.',
        examples: ['drop ostkaka', 'drop money 80', 'drop guldartpuffra', 'drop bibel'],
        args: [
          choice('what', () => [DropWord.OSTKAKA, DropWord.MONEY, DropWord.BIBLE, ...this.g.weaponIds]),
          optional(int('kr', { min: 1 })),
        ],
        run: ({ what, kr }) => this.dropAhead(what, kr),
      }),
    );
  }
}
