// Drops: what someone you knock out leaves on the ground, as in GTA Vice City: a Vrigstads ostkaka that heals, a fan of
// notes, or a gun, floating waist-high and turning in a glow until you walk over it or it goes (#30). The fixed
// pickups that wait for E are another thing (pickups.ts). Plain data and functions: no three.js, no DOM.
import type { Rnd } from '#world/random';
import { buildKey, GUN_BUILDS, type GunBuild } from './gun-builds';
import { type ItemDef, ItemKind } from './inventory';
import type { WeaponId } from './weapon-id';

/** Vrigstads ostkaka as an item in your bag: the ones set out in the village go there; eating one from it comes later. */
export const OSTKAKA: ItemDef = { id: 'ostkaka', name: 'Vrigstads ostkaka', kind: ItemKind.COUNTED, max: 5 };
/** Pastorn's Bible, which she keeps misplacing (#4): it lies lost somewhere in the village until you bring it back */
export const PASTORNS_BIBEL: ItemDef = { id: 'pastorns-bibel', name: 'Pastorns bibel', kind: ItemKind.TOOL };

/** What a drop is, which says what walking over it does and which glow it has. */
export const DropKind = {
  /** a Vrigstads ostkaka: health back, or a lost heart in an arena round */
  HEALTH: 'health',
  /** a fan of notes: riksdaler in your wallet */
  MONEY: 'money',
  /** a gun: yours, if you don't own one already */
  WEAPON: 'weapon',
  /** something a villager has lost, such as Pastorn's Bible: into your bag, to give back */
  LOST: 'lost',
} as const;
export type DropKind = (typeof DropKind)[keyof typeof DropKind];

/** One drop lying in the world. */
export interface GroundDrop {
  kind: DropKind;
  /** a weapon drop's weapon (its item id), an ostkaka's OSTKAKA id; '' for money */
  item: string;
  /** a money drop's riksdaler; 0 for the others */
  kr: number;
  /** a weapon drop's gun and its build as one string (gunKeyOf): a gun you own with the same key is yours already; '' for the others */
  gunKey: string;
  /** a weapon drop's build, the parts it is made of (gun-builds.ts): what you carry instead if you swap yours for it;
   * undefined for a weapon not built from parts, and for the others */
  build: GunBuild | undefined;
  /** where it lies: on the ground at (x, z), y the ground's height there (m); it floats above that */
  x: number;
  y: number;
  z: number;
  /** how long it has lain (s) */
  ageS: number;
  /** a gun of yours you swapped away (Drops.swapGun): it neither ages away, nor goes with the arena's grounds, nor
   * makes room for a new drop, so no build of yours is ever lost */
  isKept: boolean;
}

/** how long a drop lies before it goes (s) */
export const DROP_LIFE_S = 30;
/** the last this-many seconds of its life it blinks, so you see it's about to go (s) */
export const DROP_BLINK_S = 3;
/** at most this many lie at once: one more takes the place of the oldest */
export const DROPS_MAX = 24;
/** how near you walk to a drop to take it (m, along the ground): over it, not past it */
export const DROP_REACH_M = 0.9;
/** and how far your feet may be above or below the ground it lies on (m): not from a roof or a bridge over it */
export const DROP_REACH_UP_M = 1.5;
/** blinking, it shows for this share of each blink */
const BLINK_ON_SHARE = 0.6;
/** blinks a second as it is about to go */
const BLINK_HZ = 4;

/** One line of a drop table: what drops, how likely, and for money how much. */
export interface DropChance {
  kind: DropKind;
  /** the chance of this line, 0 … 1; a table's chances add up to at most 1, and what is left drops nothing */
  chance: number;
  /** money: the least and the most riksdaler, and the step between (kr) */
  minKr?: number;
  maxKr?: number;
  stepKr?: number;
}
export type DropTable = readonly DropChance[];

/**
 * What a Halmgubbe drops when you floor him in the arena, by chance: now and then an ostkaka, which in a round gives
 * back a heart. His gun isn't rolled for: one who holds one always drops it (weaponDrop), on top of this.
 */
export const HALMGUBBE_DROPS: DropTable = [{ kind: DropKind.HEALTH, chance: 0.35 }];

/**
 * What someone in the village drops the first time you knock them out: the change in their pocket, 20 to 80 riksdaler,
 * or less often a slice of ostkaka. 20 kr on average a knock-down, each of which costs a star (FINE_PER_STAR_KR is 100),
 * so knocking people over doesn't pay; a lucky one buys a korv (25) or a rulle (45) at the kiosk.
 */
export const VILLAGER_DROPS: DropTable = [
  { kind: DropKind.MONEY, chance: 0.4, minKr: 20, maxKr: 80, stepKr: 10 },
  { kind: DropKind.HEALTH, chance: 0.1 },
];

/** What a roll gave: a drop's kind, item, riksdaler and gun, before it lies anywhere. */
export type Dropped = Pick<GroundDrop, 'kind' | 'item' | 'kr' | 'gunKey' | 'build'>;

/**
 * A gun and its build as one string, the one its model is kept under (render/gun-models.ts): two guns with the same key
 * are the same gun, by a string's equality and nothing deeper. A weapon not built from parts is its id alone.
 */
export const gunKeyOf = (weapon: string, build: GunBuild | undefined): string =>
  build ? `${weapon}:${buildKey(build)}` : weapon;

/** A gun to drop: `weapon` as `build`, its default when left out (what a Halmgubbe holds). */
export const weaponDrop = (weapon: WeaponId, build: GunBuild | undefined = GUN_BUILDS[weapon]): Dropped => ({
  kind: DropKind.WEAPON,
  item: weapon,
  kr: 0,
  gunKey: gunKeyOf(weapon, build),
  build,
});

/** Rolls `table` once with `rnd`, and a second time for a money drop's amount: what drops, or null for nothing. */
export function rollDrop(table: DropTable, rnd: Rnd): Dropped | null {
  const r = rnd();
  let below = 0;
  for (const line of table) {
    below += line.chance;
    if (r >= below) continue;
    if (line.kind !== DropKind.MONEY)
      return {
        kind: line.kind,
        item: line.kind === DropKind.HEALTH ? OSTKAKA.id : '',
        kr: 0,
        gunKey: '',
        build: undefined,
      };
    const min = line.minKr ?? 0,
      step = line.stepKr ?? 1,
      steps = Math.floor(((line.maxKr ?? min) - min) / step);
    return {
      kind: DropKind.MONEY,
      item: '',
      kr: min + Math.floor(rnd() * (steps + 1)) * step,
      gunKey: '',
      build: undefined,
    };
  }
  return null;
}

/**
 * Lays `d` at (x, y, z), kept (isKept) or not: the oldest that isn't kept goes when DROPS_MAX lie already. Returns the
 * new drop.
 */
export function addDrop(drops: GroundDrop[], d: Dropped, x: number, y: number, z: number, isKept = false): GroundDrop {
  // the oldest is first: drops are only ever added at the end
  const oldest = drops.length >= DROPS_MAX ? drops.findIndex(o => !o.isKept) : -1;
  if (oldest >= 0) drops.splice(oldest, 1);
  const drop: GroundDrop = {
    kind: d.kind,
    item: d.item,
    kr: d.kr,
    gunKey: d.gunKey,
    build: d.build,
    x,
    y,
    z,
    ageS: 0,
    isKept,
  };
  drops.push(drop);
  return drop;
}

/** Ages every drop but the kept by dt (s); those past DROP_LIFE_S go. */
export function ageDrops(drops: GroundDrop[], dt: number) {
  for (let i = drops.length - 1; i >= 0; i--) {
    if (drops[i].isKept) continue;
    drops[i].ageS += dt;
    if (drops[i].ageS >= DROP_LIFE_S) drops.splice(i, 1);
  }
}

/** The nearest drop within DROP_REACH_M of (x, z) and DROP_REACH_UP_M of the height y (m), or null. */
export function dropInReach(drops: readonly GroundDrop[], x: number, y: number, z: number): GroundDrop | null {
  let best: GroundDrop | null = null,
    bestD = DROP_REACH_M;
  for (const d of drops) {
    const dist = Math.hypot(d.x - x, d.z - z);
    if (dist < bestD && Math.abs(d.y - y) < DROP_REACH_UP_M) {
      best = d;
      bestD = dist;
    }
  }
  return best;
}

/** Whether a drop shows now: always, but for the blink of its last DROP_BLINK_S, which `calm` (less motion asked for) skips. */
export function dropShows(d: Readonly<GroundDrop>, calm: boolean): boolean {
  const left = DROP_LIFE_S - d.ageS;
  if (calm || left > DROP_BLINK_S) return true;
  return (left * BLINK_HZ) % 1 < BLINK_ON_SHARE;
}

/** Whether a weapon drop's gun is a legendary, which its glow says (gold leaf on its build: GunBuild.gold). */
export const isLegendary = (d: Pick<GroundDrop, 'kind' | 'build'>): boolean =>
  d.kind === DropKind.WEAPON && !!d.build?.gold;

/** An ostkaka set out at a spot in the village, which walking over puts in your bag. */
export interface OstkakaSpot {
  x: number;
  z: number;
  /** where it is, for `go` and the docs */
  name: string;
}

/**
 * The ostkaka set out in the village (#30), each where someone might leave one: all on open ground off the roads and the
 * houses, checked against data/vrigstad.json or the hand-built landmarks it stands among (src/world/landmarks.ts). Each
 * is there once a visit: taken, it stays gone until the page loads again.
 */
export const OSTKAKA_SPOTS: readonly OstkakaSpot[] = [
  // Torget's one: on Torggrillen's paving between its two café tables (GRILL_TABLES), 0.8 m clear of each, on their
  // side away from the wall, so it stays 1.4 m off the RC trial's last gate (ring-course.ts) and doesn't read as part of it
  { x: -18.6, z: 44.1, name: 'Torget, between the kiosk’s café tables' },
  { x: -338, z: 14, name: 'the church hill, by Vrigstad kyrka’s east wall' },
  { x: 147.5, z: -83, name: 'outside Änglastugan kafé, by its wall' }, // off Njudungsvägen's carriageway
  { x: -476, z: -657, name: 'a picnic spot on Slättsjön’s shore, by the caravan site' },
];
