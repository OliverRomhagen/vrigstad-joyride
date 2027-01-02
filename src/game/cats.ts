// Cats: lounge by the house walls, wander a little, bolt from cars and running feet, and can be petted.
// Moved from src/game/main.ts (#177); main.ts passes in what the cats read from the rest of the game. Plain data and rules:
// render/cat-meshes.ts draws them (#49).
import { clampInside, insideBounds } from '#world/bounds';
import type { BuildingIndex } from '#world/buildings';
import type { WorldBounds } from '#world/data';
import { clamp, wrap } from '#world/math';
import { pointInPolygon as inPoly } from '#world/polygon';
import { makeRnd } from '#world/random';
import { CarMode } from './cars';
import { CAT_COATS, type CatCoat } from './cat-coats';
import {
  GOOD_PETS,
  PET_COME_MOST_S,
  PET_COME_MS,
  PET_COME_SLACK_M,
  PET_LEAVE_M,
  PET_SPOT_M,
  PetMove,
  type Petting,
  petBeatS,
  petOver,
} from './cat-petting';
import {
  chaseM,
  chaseMs,
  chaseTo,
  crouchAt,
  landed,
  leapTop,
  moveToy,
  pounceDropped,
  reaim,
  recordTrail,
  startWand,
  underDeck,
  WAND_CROUCH_MIN_S,
  WAND_CROUCH_SPREAD_S,
  WAND_LEAP_CROUCH_S,
  WAND_STALK_MS,
  WandEnd,
  WandMove,
  type WandPlay,
  wandInReach,
  wandMove,
  wandOver,
} from './cat-wand';
import { command, optional, toggle } from './command-args';
import type { Commands } from './commands';
import { gridPath } from './sim/grid-path';
import { countOf, type Inventory, type ItemDef, ItemKind } from './sim/inventory';

const TREAT_POCKET_MAX = 9; // how many cat treats fit in your pockets
const CAT_NEAR = 150,
  CAT_FAR = 210; // spawn / despawn radius around the player (m)
const CAT_WALK = 0.7,
  CAT_RUN = 6.5,
  CAT_PET_M = 1.6; // m/s, m/s, reach to pet (m)
// Strays roam most at dawn and dusk, as cats do: at the twilight's peak (twilightOf, below) a sit after a wander lasts
// this share of its rolled length (a sit after a flee, a trot or a follow keeps its full length), a walk this many times
// its rolled length, and the walk goes this share faster. By full day and full night every factor is exactly 1.
const CAT_TWILIGHT_SIT = 0.5,
  CAT_TWILIGHT_WALK = 1.5,
  CAT_TWILIGHT_PACE = 0.1;

/**
 * How much of the twilight there is, 0…1, from the street lamps' dark (lightLevel's: 0 by day, 1 in full dark). The dark
 * eases in as the sun drops from 6° above the horizon to 4° below, so this peaks with the sun about 1° up, near sunset and
 * sunrise, covering the golden hour into early civil twilight, and is exactly 0 by full day and full night.
 */
export function twilightOf(dark: number): number {
  return 4 * dark * (1 - dark);
}
const CAT_SCARE_CAR_M = 12,
  CAT_SCARE_RUN_M = 5; // a moving car / sprinting player closer than this sends it running
// a startled cat first freezes, staring at what scared it, so the player sees the bolt coming; one already this close bolts at once
const CAT_FREEZE_MIN_S = 0.3,
  CAT_FREEZE_SPREAD_S = 0.3; // how long it freezes: at least this, plus up to this more (s)
const CAT_BOLT_CAR_M = 6,
  CAT_BOLT_RUN_M = 2.5; // a moving car / sprinting player closer than this skips the freeze (m)
// riding on a flak (an EPA-traktor's, or the flakmoped's load bed): a sitting cat near one standing now and then trots over and hops up,
// and stays on while it drives
const CAT_EPA_M = 8,
  CAT_EPA_ON = 0.03,
  CAT_EPA_OFF = 0.08,
  CAT_EPA_RIDE_S = 20; // range (m); chance per second to go for it / to hop off a standing EPA; shortest ride (s)
export const CAT_HOP_S = 0.5; // seconds per hop
const CAT_TROT = 1.4, // a cat's trot: to a flak, and its slowest pace after you or away from Bulten (m/s)
  FLAK_Y = 0.77, // flak floor height in the car's frame (m), where +z points backwards: the Duett model's (#176); a far EPA's simpler fallback flak sits higher
  MOPED_BED_Y = 0.47, // the flakmoped's load bed: its floor's height in the same frame (m), from mcb-1189.glb
  MOPED_BED_Z = -0.62; // the bed's middle, ahead of the handlebars (m); the bed is 0.92 m square
/**
 * Where a riding cat sits on a car and how it is turned, in the car's frame (see CAT_SEATS), and what you say when yours gets on.
 * A flak (`flak`) also takes strays, who trot to `from` before they hop up, and sit up to `spread` off the seat each time.
 */
export type Seat = {
  x: number;
  y: number;
  z: number;
  ry: number;
  inside?: boolean;
  hi: string;
  flak?: { from: Point; spread: { x: number; z: number; ry: number } };
};
// where a riding cat sits, in the car's frame (m; +z points backwards), how it is turned (rad), and what you say when
// your own cat gets on: on the EPA's flak looking out the back, in the flakmoped's bed looking ahead, on the tractor's cab roof, or on the
// back seat of any other car, where it is hidden (the car glass isn't see-through). Only a flak takes cats that aren't yours: a stray
// trots to the EPA's tailgate, or beside the moped's bed. {n} is your cat's name.
const CAT_SEATS: Record<string, Seat> = {
  epa: {
    x: 0,
    y: FLAK_Y,
    z: 1.5,
    ry: Math.PI,
    hi: '”Upp på flaket mä dä, {n}!”',
    flak: { from: { x: 0, z: 3 }, spread: { x: 0.7, z: 0.7, ry: 1.2 } },
  },
  flakmoped: {
    x: 0,
    y: MOPED_BED_Y,
    z: MOPED_BED_Z,
    ry: 0,
    hi: '”Hoppa i flaket, {n}, så puttrar vi iväg!”',
    flak: { from: { x: 1.1, z: MOPED_BED_Z }, spread: { x: 0.4, z: 0.4, ry: 0.8 } },
  },
  traktor: { x: 0, y: 2.75, z: 0.8, ry: 0, hi: '”Håll i dä, {n}, nu åker vi traktor!”' },
  car: { x: 0.35, y: 0.8, z: 0.55, ry: 0, inside: true, hi: '”Mjau.”\n”Hoppa in, {n}. Baksätet ä ditt.”' },
};
const CAT_BOARD_M = 3; // your cat hops into your car from this close (m)
const CAT_MENU_M = 4; // a cat's menu (the adopt question, or your own cat's) closes when you get further than this from it (m), or it bolts, or you get in a car
const CAT_OFF_SIDE_M = 1.8,
  CAT_OFF_BACK_M = 1.4, // a cat hopping off a car lands this far to its side and behind its middle (m); yours on the side away from you
  CAT_OFF_END_M = 3.2, // or, with a wall or water there, this far behind or ahead of its middle (m), clear of its ends
  CAT_OFF_STEP_M = 0.2; // the way there is checked in steps this short, so a thin fence is seen
/** half as wide as a cat collides (m) */
export const CAT_R_M = 0.25;
const STILL_MS = 0.3; // a car slower than this (m/s) counts as standing still
const CAT_EPA_TROT_S = 15; // a cat trotting to an EPA gives up after this long (s)
// owning a cat: enough good pets of the same cat and it asks to come home with you; then it follows you on foot
export const CAT_ADOPT_PETS = 3; // good pets in a row of one cat before it can be adopted; a scratch or a bolt starts over
const CAT_FOLLOW_M = 2.5,
  CAT_FIND_M = 60; // an owned cat walks after you when further than this (m); further than CAT_FIND_M it catches up out of sight
const CAT_CATCH_UP_M = 6,
  CAT_CALL_M = 20; // a lost cat catching up shows up this far from you (m); a called one comes running from this far (m)
const CAT_NEW_M = 1.5; // a cat made on the spot (the dev console's adopt) appears this far from you (m)
// your cat and Bulten, the yard dog (yard-dog.ts): barked at, it bolts from him, hides behind you, or hides under a parked
// car close by; enough good meetings in a row and they are friends, and play instead
/** What your cat does when Bulten barks at it; it keeps to one for as long as he keeps barking. */
export const CatFright = { BOLT: 0, COWER: 1, HIDE: 2 } as const;
export type CatFright = (typeof CatFright)[keyof typeof CatFright];
/** good meetings in a row with Bulten before your cat and he are friends; a bad one starts over, as with adopting */
export const CAT_DOG_PALS = 3;
const CAT_FEAR_S = 4; // a bark keeps it scared this long (s): crouched behind you, or in the car, until he has been quiet a while
const CAT_HIDE_CAR_M = 12, // it runs under a parked car closer than this (m), with nothing in the way
  CAT_UNDER_AT_M = 0.3, // close enough to its spot under the car (m)
  CAT_HIDE_AWAY_COS = 0.5, // nor one towards the dog: only a car more than 60° off his direction, as the cat sees it
  CAT_PEEK_M = 0.85; // its spot: this far from the car's middle, on the side facing the dog, so its head peeks out of most (m)
const CAT_HIDE_SHARE = 0.5; // with a car to hide under, it picks hiding this often; bolting and cowering share the rest
const CAT_DOG_GONE_M = 10; // hidden under a car, it comes out once he's further than this (m), and he has been quiet a while
const CAT_COWER_M = 0.8, // behind you this far, on your side away from the dog (m)
  CAT_COWER_AT_M = 0.3; // close enough to that spot to crouch there (m)
const CAT_ROMP_MS = 3.5, // playing tag with him: how fast it runs (m/s)
  CAT_ROMP_LEFT_S = 0.6, // a game it isn't told about for this long is over (s): longer than his leap from a car
  CAT_ROMP_POUNCE_M = 2, // when it is the one chasing, it pounces at him from this close (m)
  CAT_ROMP_SHORT_M = 0.5, // landing this short of him (m)
  CAT_ROMP_POUNCE_S = 1.2; // and waits this long before the next pounce (s)
/** each stray is 1.1–1.35 times its parts' size, rolled when it appears */
export const CAT_SIZE_MIN = 1.1,
  CAT_SIZE_SPREAD = 0.25;

const CAT_PET_OK = 0.5,
  CAT_PET_TREAT_OK = 0.75; // chance a pet goes well, without / with a treat
const CAT_SCRATCH_S = 5,
  CAT_PET_S = 3; // after a scratch / a good pet the cat can't be petted for this long (s), so E can't be spammed for better odds
const CAT_PET_CALLED_OFF_S = 2; // a good pet called off before your hand got there: the cat sits this long (s)
// \n puts each speaker on their own line in the toast: the cat first, then the player
const CAT_PET = [
  '”Mjau.”\n”Ja du ä la en go kisse, du.”',
  '”Prrrrr…”\n”Hör på’n, han spinner som en EPA-traktor!”',
  '”Kiss kiss kiss… nämen kom hit då, lilla vän.”',
  '”Där ja, bakom örona. Dä gillar du, va?”',
];
const CAT_SCRATCH = ['Dä kommer svida ett tag.', 'Dä kommer synas i mårra.', 'Din lilla skitkatt!'].map(
  t => '”AJAJAJ! Kattafan rev mä! ' + t + '”',
);
/** Cat treats, as an item you own (#713): bought at the kiosk, given to cats. At most `max` fit in your pockets. */
export const CAT_TREAT: ItemDef = { id: 'cat-treat', name: 'Cat treat', kind: ItemKind.COUNTED, max: TREAT_POCKET_MAX };
/** How many cat treats you have. */
export const treatsOf = (inv: Inventory): number => countOf(inv, CAT_TREAT.id);
const CAT_PET_OWN = [
  '”Prrrrr…”\n”Ja, du ä min katt, du.”',
  '”Mjau!”\n”Ja ja, vi går snart, {n}.”',
  '”Där ja. Vem ä en go kisse? {n} ä en go kisse.”',
]; // {n}: its name
// your cat's menu: a treat (cat first, then you, as in CAT_PET), and playing with the wand: you wave it, it catches it,
// and you give up, or it does
const CAT_TREAT_OWN = [
  '”Här, {n}, en godisbit.”\n”Mjam!”',
  '”Titta va ja har! Kattgodis!”\n”Mjaaau!”',
  '”Mjam mjam…”\n”En bit te? Ja ja, en bit te, {n}.”',
];
const CAT_WAND_START = ['”Titta här, {n}! Va ä dä här, då?”', '”Kom igen, {n}, ta’n!”'];
const CAT_WAND_CATCH = [
  '”Mjau!”\n”Där fick du’n! Duktig, {n}!”',
  '”Hoppsan! Du ä la en riktig tiger, du.”',
  '”Va snabb du ä, {n}!”',
];
const CAT_WAND_END: Partial<Record<WandEnd, readonly string[]>> = {
  [WandEnd.TIRED]: ['”Nu orkar {n} inte mer.”', '”Mjau.”\n”Ja ja, du vann, du vann.”'],
  [WandEnd.BORED]: ['”Ä dä tråkit nu, {n}?”'],
  [WandEnd.LOST]: ['”{n}? Vart tog du vägen?”'],
  [WandEnd.LEFT]: ['”Såja {n}, vi får leka sen.”'],
};
const CAT_WAND_TIRED_S = 20, // a tired cat won't play again for this long after (s); it can still be petted
  CAT_WAND_GONE_M = 16, // you this far from your cat ends the game: you were moved, it was (m); a cat that missed a pounce as you run on is about 12 m behind, and one held up by a wall or the water gets left here
  CAT_WAND_ROUND_M = 80; // unless it is on its way round to you, its next corner in sight, a bridge over the water, say, no longer than this (m)
const CAT_WAND_LATER = ['”Mjau.”\n”Nä, {n} orkar inte leka mer just nu.”'];
const CAT_WAND_ARMED = ['”Inte me vapnet framme, {n} blir ju rädd.”']; // Leka with a weapon drawn: the wand takes that hand
const CAT_WAND_BUSY = ['”{n} har annat för sej just nu.”']; // Leka while it cowers, romps with Bulten or rides
const CAT_WAND_STILL = ['”Stå still, {n}, så ska du få se!”']; // Leka on the move: the wand comes out as you stand
export const CAT_NAME = 'Kisse',
  CAT_NAME_MAX = 16; // a new cat's name until you give it one; longest name (code points)
const CAT_BOLT = [
  '”Nä men vart ska du? Kom tebaks!”',
  '”Mjäu!”\n”Jaha, där sprang du. Dä va la dä då.”',
  '”Du behöver inte springa iväg! Ja ä la inte farli, din lilla fjant!”',
];

type Point = { x: number; z: number };
/** A car as the cats see it; `cat` is the cat on (or hopping onto) its flak. */
export interface CatCar extends Point {
  type: string;
  v: number;
  h: number;
  cat?: Cat | null;
  trimmad?: boolean;
  /** the car's spec, of which only this is read: a two-wheeler takes no cat, nor hides one, and nor does a toy; a saddled moped takes one only on its flak */
  T?: { twoWheel?: true; saddle?: unknown; toy?: true };
  /** who drives it: a scared cat hides only in a car nobody drives */
  mode?: CarMode;
}
/**
 * A hop from (x0, z0) onto a car (`onto`, to `seat`) or down to the ground at (tx, tz); `p` is how far it has got (0 to 1).
 */
export interface Hop {
  x0: number;
  z0: number;
  onto: CatCar | null;
  tx: number;
  tz: number;
  p: number;
  seat: Seat;
  /** how high it leaps up, for a leap at your cat wand's feather (m; 0: as high as any hop) */
  up: number;
}
/** What a cat is doing. */
export const CatState = {
  SIT: 'sit',
  WALK: 'walk',
  FREEZE: 'freeze', // startled by you or a car: crouched still, staring at it, a moment before it bolts
  FLEE: 'flee', // running from you or a car
  EPA: 'epa', // trotting after a flak (an EPA-traktor's or the flakmoped's) to ride it
  HOP: 'hop', // jumping onto or off a car
  FOLLOW: 'follow', // your own cat, at your heels
  COWER: 'cower', // scared by Bulten: crouched behind you
  ROMP: 'romp', // playing tag with Bulten
  UNDER: 'under', // scared by Bulten: hiding under a parked car
  PLAY: 'play', // your own cat, after the feather on your cat wand (cat-wand.ts)
  PET: 'pet', // being petted: comes the last bit to you, then stands still facing you (cat-petting.ts)
} as const;
export type CatState = (typeof CatState)[keyof typeof CatState];
export interface Cat extends Point {
  name: string;
  h: number;
  want: number;
  state: CatState;
  t: number;
  nope: number;
  /** how fast it walks or runs (m/s); 0 sitting, hopping or riding */
  speed: number;
  /** its coat, one of CAT_COATS, and how many times its parts' size it is */
  coat: CatCoat;
  size: number;
  epa: CatCar | null;
  hop: Hop | null;
  ride: CatCar | null; // the EPA it trots to / its hop / the EPA it rides on
  /** where it sits on `ride` */
  seat: Seat | null;
  pets: number;
  owned: boolean; // good pets in a row, towards adopting it; the player's own cat
  /** good meetings in a row with Bulten, towards being friends (CAT_DOG_PALS) */
  dogPals: number;
  /**
   * While he barks at it or plays with it: where he is, how long it stays at it (s), what it does about his barks, the car
   * it hides under, whether he is the one chasing in tag, and until it can pounce at him again (s).
   */
  dog: { x: number; z: number; s: number; fright: CatFright; car: CatCar | null; chasing: boolean; pounceS: number };
  /** while it crouches to pounce when you play with it: where it will land, until it jumps (s), and how high it leaps
   * (m; 0 for a pounce along the ground) */
  pounce: { x: number; z: number; s: number; up: number } | null;
}

/** Whether your cat and Bulten are friends: they play instead of him barking at it. */
export function dogFriends(k: Pick<Cat, 'dogPals'>) {
  return k.dogPals >= CAT_DOG_PALS;
}

/**
 * The dev console's `dog-friends [on|off]`: makes your cat and Bulten friends at once, to try their play without the
 * meetings it takes, or strangers again. On its own it flips.
 */
export function registerDogFriendsCommand(commands: Pick<Commands, 'register'>, colony: Pick<CatColony, 'owned'>) {
  commands.register(
    'dog-friends',
    command({
      help: 'make your cat and Bulten, the yard dog, friends at once, or strangers again',
      examples: ['dog-friends', 'dog-friends off'],
      args: [optional(toggle('mode'))],
      run: ({ mode }) => {
        const k = colony.owned;
        if (!k) return 'You have no cat. Adopt one first (adopt cat).';
        const on = mode ?? !dogFriends(k);
        k.dogPals = on ? CAT_DOG_PALS : 0;
        return on ? k.name + ' and Bulten are friends.' : k.name + ' and Bulten are strangers again.';
      },
    }),
  );
}

/** Whether a cat's menu stays open: you're on foot, near it, and it isn't running off. */
export function canTend(k: Pick<Cat, 'x' | 'z' | 'state'>, player: Point, riding: boolean) {
  return (
    !riding &&
    k.state !== CatState.FLEE &&
    k.state !== CatState.FREEZE &&
    Math.hypot(k.x - player.x, k.z - player.z) < CAT_MENU_M
  );
}

/** What the cats read from the rest of the game. The getters are read when used, so main.ts can declare those later. */
export interface CatDeps {
  buildings: BuildingIndex;
  inWater(x: number, z: number): boolean;
  /** how high the ground is (m): a bridge's deck over the water */
  groundAt(x: number, z: number): number;
  /** how high a bridge's deck is (m), or null off the bridges: the wand's feather can lie under one */
  deckAt(x: number, z: number): number | null;
  bounds: WorldBounds; // the world's [x0, z0, x1, z1] (m)
  coarse: boolean; // touch screen: fewer cats
  cars: readonly CatCar[];
  toast(msg: string, secs: number): void;
  scratched(): void; // the player loses a little health
  readonly player: Point & { speed: number; h: number };
  readonly keys: Record<string, boolean | undefined>;
  readonly joy: { on: boolean };
  readonly plateOpen: boolean; // the menu plate is up (the kiosk, a cat, your pets): then a place in reach gets E before a cat
  readonly riding: boolean;
  readonly pcar: CatCar | null; // the player's car, if they drive one
  readonly inside: unknown;
  /** takes a treat from the player's pockets if there is one */
  useTreat(): boolean;
  /** whether there is one to take */
  readonly hasTreat: boolean;
  /** a pet landed on `k` (cat-petting.ts's beat): the heart over it, and, `ready`, the question whether it comes home with you */
  petted(k: Cat, ready: boolean): void;
  /** Bulten, Skroten's yard dog (yard-dog.ts), where he is: your cat hiding from him watches him, and stays hidden until he's gone */
  readonly dog: Point | null;
  /** how dark it is, 0 by day … 1 in full dark (the street lamps' dark): strays roam more at dawn and dusk */
  readonly dark: number;
  /** which way the camera looks (rad, 0 north): the wand comes out a little to the right of it */
  readonly view: { readonly camYaw: number };
  /** a heart over cat `k`, as for a treat */
  heart(k: Cat): void;
  /** nothing in your hands (Inventory.held), a weapon least of all: the wand takes that hand, so drawing one calls the game off */
  readonly handsFree: boolean;
  /** puts away what you hold unless it is on the weapons list (WEAPONS); whether your hands are empty now */
  freeHands(): boolean;
}

// how long a cat won't be petted after pet `p` (s): longer after it swiped at you
const petCooldownS = (p: Pick<Petting, 'move'>) => (p.move === PetMove.SWIPED ? CAT_SCRATCH_S : CAT_PET_S);

/** The cats around the player: spawns them by the house walls, moves them, and lets the player pet one. */
export class CatColony {
  /** the live cats, in spawn order */
  readonly cats: Cat[] = [];
  /** the player's own cat, if they adopted one */
  owned: Cat | null = null;
  /** the owned cat was sent home: it is out of the world until it is called */
  home = false;
  /** you playing with your cat with the wand, while you do */
  wand: WandPlay | null = null;
  /** you petting a cat, while you do (cat-petting.ts) */
  petting: Petting | null = null;
  private wandTiredS = 0; // until your cat will play again after tiring of it (s)
  private readonly g: CatDeps;
  private readonly max: number; // count around the player
  private readonly rnd = makeRnd(9094);
  private readonly collide: BuildingIndex['collide'];
  private spawnT = 0; // s until the next spawn check
  private lastX = 1e9; // where the player was at the last spawn check (m)
  private lastZ = 1e9;
  private twilight = 0; // twilightOf the dark, read once per update

  constructor(g: CatDeps) {
    this.g = g;
    this.max = g.coarse ? 8 : 14;
    this.collide = g.buildings.collide.bind(g.buildings);
  }

  /** Despawns far cats, spawns near ones, and moves every cat; T is where the player (or their car) is. */
  update(T: Point, dt: number) {
    const { cats } = this;
    this.spawnT -= dt;
    if (this.spawnT <= 0) {
      this.spawnT = 0.5;
      const jump = Math.hypot(T.x - this.lastX, T.z - this.lastZ) > 120;
      this.lastX = T.x;
      this.lastZ = T.z;
      for (let i = cats.length - 1; i >= 0; i--)
        if (!cats[i].owned && Math.hypot(cats[i].x - T.x, cats[i].z - T.z) > CAT_FAR) {
          this.drop(cats[i]);
          cats.splice(i, 1);
        }
      for (let i = 0; i < (jump ? 30 : 2) && cats.length < this.max; i++) this.spawn(T, jump ? 4 : 80);
    }
    this.twilight = twilightOf(this.g.dark);
    this.stepWand(dt);
    this.stepPet(dt);
    for (const k of cats) this.updateCat(k, dt);
  }

  /** E goes to the closer of a cat and a place, so a cat sitting by the kiosk or a safehouse door can still be petted. */
  catFirst(kt: Cat | null, pl: Point | null) {
    const { player } = this.g;
    return (
      !!kt &&
      (!pl ||
        (!this.g.plateOpen &&
          Math.hypot(kt.x - player.x, kt.z - player.z) < Math.hypot(pl.x - player.x, pl.z - player.z)))
    );
  }

  /** The cat within petting reach of the player, if one is calm enough. */
  nearest() {
    const g = this.g;
    if (g.riding || g.inside) return null;
    const { player } = g;
    let best: Cat | null = null,
      bd = CAT_PET_M;
    for (const k of this.cats) {
      const d = Math.hypot(k.x - player.x, k.z - player.z);
      if (
        d < bd &&
        k.state !== CatState.FLEE &&
        k.state !== CatState.FREEZE &&
        k.state !== CatState.UNDER &&
        k.state !== CatState.HOP &&
        k.state !== CatState.PLAY &&
        k.state !== CatState.PET &&
        !k.ride &&
        k.nope <= 0
      ) {
        bd = d;
        best = k;
      }
    }
    return best;
  }

  /**
   * Pets a cat (cat-petting.ts): it purrs, scratches or bolts, rolled now; your own cat always purrs. You crouch, it comes
   * the last bit to you, and it all happens as your hand gets there: the toast, the treat a stray gets if you have one,
   * whatever happens next (your own cat gets treats from its menu instead), and, on the good pet that makes the cat
   * ready to be adopted, `petted`'s question. On the move, it all happens at once, as it did before it was played out.
   * Only within the reach E has (CAT_PET_M): your own cat's menu stays open further off, and from there it couldn't come.
   * Returns whether the pet started, so the menu can say why it didn't.
   */
  pet(k: Cat): boolean {
    if (Math.hypot(k.x - this.g.player.x, k.z - this.g.player.z) >= CAT_PET_M) return false;
    this.endPet();
    const g = this.g,
      { player } = g,
      treat = !k.owned && g.hasTreat,
      r = this.rnd();
    let move: PetMove, line: string, lineS: number, afterS: number;
    if (k.owned || r < (treat ? CAT_PET_TREAT_OK : CAT_PET_OK)) {
      afterS = 6 + this.rnd() * 6;
      line = this.pick(k.owned ? CAT_PET_OWN : CAT_PET).replace('{n}', () => k.name);
      lineS = 3;
      move = GOOD_PETS[Math.floor(this.rnd() * (k.owned ? GOOD_PETS.length : GOOD_PETS.length - 1))];
    } else if (this.rnd() < 0.5) {
      afterS = 3 + this.rnd() * 4;
      line = this.pick(CAT_SCRATCH);
      lineS = 3.5;
      move = PetMove.SWIPED;
    } else {
      afterS = 2 + this.rnd();
      line = this.pick(CAT_BOLT);
      lineS = 3;
      move = PetMove.BOLTED;
    }
    const p: Petting = {
      cat: k,
      move,
      treat,
      came: false,
      x: k.x,
      z: k.z,
      h: k.h,
      waitS: 0,
      t: 0,
      landed: false,
      line,
      lineS,
      afterS,
      nopeBefore: k.nope,
    };
    k.want = Math.atan2(player.x - k.x, -(player.z - k.z));
    // not again while this one plays out, nor for a while after it (endPet): so E can't be spammed for better odds
    k.nope = petCooldownS(p);
    if (player.speed > 0) {
      this.landPet(p);
      if (k.state !== CatState.FLEE) this.sitAfter(p);
      return true;
    }
    k.state = CatState.PET;
    k.speed = 0;
    k.pounce = null;
    k.epa = null;
    this.petting = p;
    return true;
  }

  /** Calls the pet off, or ends it once played out: before the beat, nothing has happened, and the cat sits a moment. */
  endPet() {
    const p = this.petting;
    if (!p) return;
    this.petting = null;
    const k = p.cat;
    if (p.landed)
      k.nope = Math.max(k.nope, petCooldownS(p)); // counted from the end of the pet, not from E
    else if (p.move === PetMove.SWIPED || p.move === PetMove.BOLTED) {
      // called off before a bad one landed: it still counts, or a step and E again would roll it away
      k.nope = Math.max(k.nope, petCooldownS(p));
      k.pets = 0;
    } else k.nope = p.nopeBefore;
    if (k.state !== CatState.PET) return; // scared off, or adopted: it is already about something else
    if (p.landed) this.sitAfter(p);
    else {
      k.state = CatState.SIT;
      k.speed = 0;
      k.t = CAT_PET_CALLED_OFF_S;
    }
  }

  // the pet, before the cats move: the cat coming to you, the beat, and the end
  private stepPet(dt: number) {
    const p = this.petting;
    if (!p) return;
    const g = this.g,
      k = p.cat,
      d = Math.hypot(k.x - g.player.x, k.z - g.player.z);
    if (g.riding || g.inside || !this.cats.includes(k) || d > PET_LEAVE_M) return this.endPet();
    // something scared it off, before your hand got there or while it was under it (a bolt runs off on its own)
    if (k.state !== CatState.PET && !(p.landed && p.move === PetMove.BOLTED)) return this.endPet();
    if (!p.came) {
      p.waitS += dt;
      p.came = d <= PET_SPOT_M + PET_COME_SLACK_M || p.waitS >= PET_COME_MOST_S;
      p.x = k.x;
      p.z = k.z;
      p.h = k.want; // facing you, as it turns to by the time your hand gets there
      return;
    }
    p.t += dt;
    if (!p.landed && p.t >= petBeatS(p)) this.landPet(p);
    if (petOver(p)) this.endPet();
  }

  // the beat: the toast, the treat, and what the pet does to the cat
  private landPet(p: Petting) {
    p.landed = true;
    const k = p.cat,
      g = this.g,
      pre = p.treat && g.useTreat() ? '”Här, en godisbit.”\n' : '';
    g.toast(pre + p.line, p.lineS);
    let ready = false;
    if (p.move === PetMove.SWIPED) {
      k.pets = 0; // it has to be good in a row
      g.scratched();
    } else if (p.move === PetMove.BOLTED) {
      k.pets = 0;
      k.state = CatState.FLEE;
      k.t = p.afterS;
      k.want = Math.atan2(k.x - g.player.x, -(k.z - g.player.z));
    } else if (!k.owned) {
      k.pets++;
      ready = !this.owned && k.pets >= CAT_ADOPT_PETS;
    }
    g.petted(k, ready);
  }

  // after a good pet or a swipe, the cat sits a while
  private sitAfter(p: Petting) {
    const k = p.cat;
    k.state = CatState.SIT;
    k.speed = 0;
    k.t = p.afterS;
  }

  /** Gives your cat a treat, if you have one. True when it got one. */
  treat(k: Cat) {
    if (!k.owned || !this.g.useTreat()) return false;
    const { player } = this.g;
    k.want = Math.atan2(player.x - k.x, -(player.z - k.z));
    k.state = CatState.SIT;
    k.t = 6 + this.rnd() * 6;
    k.nope = CAT_PET_S;
    this.g.toast(
      this.pick(CAT_TREAT_OWN).replace('{n}', () => k.name),
      3,
    );
    return true;
  }

  /** Plays with your cat: the wand comes out, its feather on a string a little to the right of where you look, and the cat goes after it. */
  play(k: Cat) {
    if (!k.owned || this.wand) return;
    const g = this.g,
      calm =
        (k.state === CatState.SIT || k.state === CatState.WALK || k.state === CatState.FOLLOW) && !k.ride && !k.hop,
      // your hands last: they are only emptied for a game that starts
      refusal =
        g.player.speed > 0
          ? CAT_WAND_STILL
          : !calm
            ? CAT_WAND_BUSY
            : this.wandTiredS > 0
              ? CAT_WAND_LATER
              : !g.freeHands()
                ? CAT_WAND_ARMED
                : null;
    if (refusal) {
      g.toast(
        this.pick(refusal).replace('{n}', () => k.name),
        2.5,
      );
      return;
    }
    this.wand = startWand(k, g.player, g.view.camYaw);
    k.state = CatState.PLAY;
    k.speed = 0;
    k.pounce = null;
    g.toast(
      this.pick(CAT_WAND_START).replace('{n}', () => k.name),
      3,
    );
  }

  /** Puts the wand away (E, or the Use button), or ends the game for `why`: your cat sits, and a tired one won't play on. */
  endWand(why: WandEnd = WandEnd.PUT_AWAY) {
    const w = this.wand;
    if (!w) return;
    const k = w.cat,
      g = this.g;
    this.wand = null;
    k.pounce = null;
    if (k.state === CatState.PLAY) {
      k.state = CatState.SIT;
      k.speed = 0;
      k.t = 4;
    }
    if (why === WandEnd.TIRED) this.wandTiredS = CAT_WAND_TIRED_S;
    const lines = CAT_WAND_END[why];
    if (lines)
      g.toast(
        this.pick(lines).replace('{n}', () => k.name),
        3,
      );
  }

  // the game with the wand, before the cats move: the feather after your aim, a landed pounce judged, and the end
  private stepWand(dt: number) {
    if (this.wandTiredS > 0) this.wandTiredS -= dt;
    const w = this.wand;
    if (!w) return;
    const g = this.g,
      k = w.cat;
    const playing =
      k.state === CatState.PLAY || k.state === CatState.HOP || (k.state === CatState.SIT && w.landing !== null);
    if (g.riding || g.inside || !g.handsFree || this.home || !k.owned || !playing || !this.cats.includes(k))
      return this.endWand(WandEnd.CALLED_OFF);
    if (
      Math.hypot(k.x - g.player.x, k.z - g.player.z) > CAT_WAND_GONE_M &&
      (w.seesToy || chaseM(w) > CAT_WAND_ROUND_M || w.heldUp)
    )
      return this.endWand(WandEnd.LOST);
    moveToy(w, g.player, dt, g.player.speed > 0); // walking or running, you drag the feather behind you
    recordTrail(w, g.player, this.clearWayTo, this.dry); // and your cat runs your way after it, round the walls you went round
    if (k.state === CatState.PLAY && !k.pounce && w.landing) pounceDropped(w); // it gave the pounce up while it crouched
    if (k.state === CatState.SIT) {
      // the pounce has landed (the hop sat it down)
      k.state = CatState.PLAY;
      if (landed(w, this.reachesToy(w))) {
        g.heart(k);
        g.toast(
          this.pick(CAT_WAND_CATCH).replace('{n}', () => k.name),
          2.5,
        );
      }
    }
    const over = wandOver(w);
    if (over) this.endWand(over);
  }

  /** The cat becomes the player's own and follows them. Mid-hop onto an EPA, the hop then lands it back on the ground. */
  adopt(k: Cat) {
    this.wandTiredS = 0; // a new cat hasn't tired of playing
    k.owned = true;
    k.pets = 0;
    this.owned = k;
    k.epa = null;
    if (k.state !== CatState.HOP) {
      k.state = CatState.SIT;
      k.t = 1;
    }
    this.g.toast('”Mjau!”\n”Då ä du min katt nu. Kom så går vi hem!”', 3.5);
  }

  /** A new random stray on dry land right by T (the player, or their car): the dev console's adopt. */
  spawnNear(T: Point) {
    const k = this.make(T.x, T.z, this.rnd() * Math.PI * 2);
    this.placeNear(k, T, CAT_NEW_M);
    return k;
  }

  /** Said no to adopting it: it takes as many good pets again before it asks next time. */
  decline(k: Cat) {
    k.pets = 0;
  }

  /** Gives your cat a name: trimmed, at most CAT_NAME_MAX code points (most emoji count as one; a joined one such as a family counts as several); a blank name changes nothing. Returns its name. */
  rename(name: string) {
    const k = this.owned,
      n = [...name.trim()].slice(0, CAT_NAME_MAX).join('');
    if (k && n) k.name = n;
    return k ? k.name : '';
  }

  /**
   * A dog barked at your cat from `from`: if it's out on foot and not already scared, it bolts from him, hides behind you, or
   * hides under a parked car close by, picked at random, and does the same again for each bark until he has been quiet a while.
   */
  scare(from: Point) {
    const k = this.owned,
      g = this.g;
    if (!k || this.home || g.riding || g.inside) return;
    const still = k.dog.s > 0; // still scared from his last bark: it keeps to what it did
    k.dog.s = CAT_FEAR_S;
    k.dog.x = from.x;
    k.dog.z = from.z;
    const car = this.hideCar(k, from);
    // picked at the first bark of a run, even one that finds it busy (mid-hop out of your car, say), so the next keeps to it
    if (!still || (k.dog.fright === CatFright.HIDE && !car && k.state !== CatState.UNDER)) {
      const r = this.rnd(),
        rest = car ? 1 - CAT_HIDE_SHARE : 1; // the share left to bolting and cowering
      k.dog.fright = r >= rest ? CatFright.HIDE : r < rest / 2 ? CatFright.BOLT : CatFright.COWER;
    }
    if (
      k.state === CatState.FREEZE ||
      k.state === CatState.FLEE ||
      k.state === CatState.COWER ||
      k.state === CatState.UNDER ||
      k.state === CatState.HOP ||
      k.ride
    )
      return;
    k.epa = null;
    if (k.dog.fright === CatFright.HIDE && car) {
      k.state = CatState.UNDER;
      k.t = 1;
      k.dog.car = car;
    } else if (k.dog.fright === CatFright.BOLT) {
      k.state = CatState.FLEE;
      k.t = 1.5 + this.rnd();
      k.want = Math.atan2(k.x - from.x, -(k.z - from.z));
    } else {
      k.state = CatState.COWER;
      k.t = 1;
    }
  }

  /** Bulten met your cat: a good meeting counts towards being friends, a bad one starts over; friends stay friends. */
  metDog(good: boolean) {
    const k = this.owned;
    if (!k || dogFriends(k)) return;
    k.dogPals = good ? k.dogPals + 1 : 0;
  }

  /** Each step of a game of tag with Bulten, at `dog`: your cat runs from him, or, when `chasing` is false, after him. */
  playDog(dog: Point, chasing: boolean) {
    const k = this.owned;
    if (!k || this.home || this.g.riding || this.g.inside || k.ride || k.state === CatState.HOP) return;
    if (
      k.state !== CatState.ROMP &&
      k.state !== CatState.SIT &&
      k.state !== CatState.WALK &&
      k.state !== CatState.FOLLOW &&
      k.state !== CatState.PLAY
    )
      return; // scared off by a car, say; from the wand's game he takes it over, and the game ends (stepWand)
    k.state = CatState.ROMP;
    k.epa = null;
    k.dog.x = dog.x;
    k.dog.z = dog.z;
    k.dog.s = CAT_ROMP_LEFT_S;
    k.dog.chasing = chasing;
  }

  // a parked car near your cat to hide under, not towards the dog at `from`, with nothing in the way of the run there
  private hideCar(k: Cat, from: Point) {
    let best: CatCar | null = null,
      bd = CAT_HIDE_CAR_M;
    const fx = from.x - k.x,
      fz = from.z - k.z,
      fd = Math.hypot(fx, fz) || 1;
    for (const c of this.g.cars) {
      const d = Math.hypot(c.x - k.x, c.z - k.z);
      if (
        d < bd &&
        ((c.x - k.x) * fx + (c.z - k.z) * fz) / ((d || 1) * fd) < CAT_HIDE_AWAY_COS &&
        Math.abs(c.v) < STILL_MS &&
        !c.T?.twoWheel &&
        !c.T?.saddle &&
        !c.T?.toy &&
        (c.mode === CarMode.PARKED || c.mode === CarMode.IDLE) &&
        this.clearWay(k, c)
      ) {
        bd = d;
        best = c;
      }
    }
    return best;
  }

  // whether a cat at `a` can get to `b` along the ground: no wall, fence or water on the way. Checked to a step short of b,
  // so a car parked by a wall still counts
  private clearWay(a: Point, b: Point) {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / CAT_OFF_STEP_M);
    for (let i = 1; i < n; i++) {
      _way.x = a.x + ((b.x - a.x) * i) / n;
      _way.z = a.z + ((b.z - a.z) * i) / n;
      if (this.g.inWater(_way.x, _way.z) || this.collide(_way, CAT_R_M)) return false;
    }
    return true;
  }

  private readonly clearWayTo = (a: Point, b: Point) => this.clearWay(a, b); // handed to the wand's trail
  private readonly dry = (p: Point) => !this.g.inWater(p.x, p.z); // where you stand, for the trail: you wade, it doesn't

  // your cat's own way round, where yours went over a fence or through the water
  private readonly findWay = (a: Point, b: Point) => gridPath(a, b, this.clearWayTo);

  // whether your cat can get at the wand's feather: not under a bridge, as you wade beside it, with the cat on the deck
  private reachesToy(w: WandPlay) {
    const { player } = this.g;
    return !underDeck(this.g, w.toy.x, w.toy.z, this.g.groundAt(player.x, player.z));
  }

  // whether a pounce from the cat to `to` lands on dry ground, clear of walls and fences, with none of them in the way
  private clearPounce(k: Cat, to: Point) {
    _way.x = to.x;
    _way.z = to.z;
    return !this.g.inWater(to.x, to.z) && !this.collide(_way, CAT_R_M) && this.clearWay(k, to);
  }

  // puts the cat on dry land about d metres from T, or right at T if every try lands in water
  private placeNear(k: Cat, T: Point, d: number) {
    k.pounce = null; // moved: whatever it crouched to pounce at is somewhere else now
    for (let i = 0; i < 8; i++) {
      const a = this.rnd() * Math.PI * 2;
      k.x = T.x + Math.sin(a) * d;
      k.z = T.z + Math.cos(a) * d;
      this.collide(k, CAT_R_M);
      if (!this.g.inWater(k.x, k.z)) return;
    }
    k.x = T.x;
    k.z = T.z;
  }

  /** Your cat goes home: out of the world, off any car, until it is called. */
  sendHome() {
    const k = this.owned;
    if (!k || this.home) return;
    this.endWand(WandEnd.CALLED_OFF);
    this.drop(k);
    this.cats.splice(this.cats.indexOf(k), 1);
    this.home = true;
    this.g.toast('”Gå hem nu, ' + k.name + '. Vi ses sen!”', 2.5);
  }

  /** Your cat comes running from out of sight, to T (the player, or their car, which it then gets into). */
  call(T: Point) {
    const k = this.owned;
    if (!k || !this.home) return;
    this.placeNear(k, T, CAT_CALL_M);
    k.state = CatState.SIT;
    k.t = 1;
    this.cats.push(k);
    this.home = false;
    this.g.toast('”Kiss kiss kiss! Kom hit, ' + k.name + '!”', 2.5);
  }

  /** Your cat isn't yours any more: it gets off any car and lives as a stray again (or stays wherever home was). */
  setFree() {
    const k = this.owned;
    if (!k) return;
    this.endWand(WandEnd.CALLED_OFF);
    k.owned = false;
    k.pets = 0;
    this.owned = null;
    if (this.home) this.home = false;
    else if (k.ride) this.hopOff(k);
    else if (k.hop?.onto) this.landHop(k);
    else if (
      k.state === CatState.FOLLOW ||
      k.state === CatState.COWER ||
      k.state === CatState.ROMP ||
      k.state === CatState.UNDER
    ) {
      k.state = CatState.SIT;
      k.t = 2;
    }
    k.dog.s = 0; // a stray takes no notice of Bulten
    this.g.toast('”Hej då, ' + k.name + '. Sköt om dä nu!”', 3);
  }

  private pick<T>(a: readonly T[]) {
    return a[Math.floor(this.rnd() * a.length)];
  }

  // a spot just outside a random wall of a house in the cell around (x, z)
  private spawn(T: Point, minD: number) {
    const { footprints: bPolys } = this.g.buildings,
      { inWater, bounds } = this.g,
      rnd = this.rnd;
    for (let t = 0; t < 10; t++) {
      const ang = rnd() * Math.PI * 2,
        dist = minD + rnd() * (CAT_NEAR - minD),
        l = this.g.buildings.footprintsAt(T.x + Math.sin(ang) * dist, T.z + Math.cos(ang) * dist);
      if (!l) continue;
      const p = bPolys[this.pick(l)].p,
        i = Math.floor((rnd() * p.length) / 2) * 2,
        j = (i + 2) % p.length,
        ex = p[j] - p[i],
        ez = p[j + 1] - p[i + 1],
        len = Math.hypot(ex, ez);
      if (len < 2) continue;
      const s = rnd(),
        mx = p[i] + ex * s,
        mz = p[i + 1] + ez * s,
        out = 0.6 + rnd() * 1.4;
      let nx = ez / len,
        nz = -ex / len;
      if (inPoly(p, mx + nx * 0.3, mz + nz * 0.3)) {
        nx = -nx;
        nz = -nz;
      }
      const o = { x: mx + nx * out, z: mz + nz * out };
      this.collide(o, 0.3);
      if (!insideBounds(bounds, o.x, o.z, 10) || inWater(o.x, o.z) || Math.hypot(o.x - T.x, o.z - T.z) < minD) continue;
      this.make(o.x, o.z, Math.atan2(nx, -nz));
      return;
    }
  }

  // a new random stray at (x, z) facing h, in the scene and the colony
  private make(x: number, z: number, h: number) {
    const rnd = this.rnd;
    const coat = this.pick(CAT_COATS);
    const size = CAT_SIZE_MIN + rnd() * CAT_SIZE_SPREAD; // rolled before the cat's wait, as it always was
    const k: Cat = {
      name: CAT_NAME,
      x,
      z,
      h,
      want: h,
      state: CatState.SIT,
      t: 3 + rnd() * 15,
      nope: 0,
      speed: 0,
      coat,
      size,
      epa: null,
      hop: null,
      ride: null,
      seat: null,
      pets: 0,
      owned: false,
      dogPals: 0,
      dog: { x: 0, z: 0, s: 0, fright: CatFright.BOLT, car: null, chasing: false, pounceS: 0 },
      pounce: null,
    };
    this.cats.push(k);
    return k;
  }

  // a cat leaving the world: free its car (render/cat-meshes.ts takes it out of the scene once it isn't in `cats`)
  private drop(k: Cat) {
    if (k.ride) k.ride.cat = null;
    if (k.hop?.onto) k.hop.onto.cat = null;
    if (k.epa?.cat === k) k.epa.cat = null;
    k.ride = k.hop = k.epa = null;
    k.seat = null;
    k.speed = 0;
    k.pounce = null;
  }

  // a still car with an empty flak, close enough to go for; trimmade EPAs (not in the game yet) won't take cats
  private freeFlak(k: Cat) {
    for (const c of this.g.cars)
      if (
        CAT_SEATS[c.type]?.flak &&
        !c.cat &&
        !c.trimmad &&
        Math.abs(c.v) < STILL_MS &&
        Math.hypot(c.x - k.x, c.z - k.z) < CAT_EPA_M
      )
        return c;
    return null;
  }

  // where on this car the cat sits; on a roomy flak, a little different each time
  private seat(c: CatCar): Seat {
    const s = CAT_SEATS[c.type] || CAT_SEATS.car,
      r = this.rnd,
      spread = s.flak?.spread;
    return spread
      ? { ...s, x: s.x + (r() - 0.5) * spread.x, z: s.z + (r() - 0.5) * spread.z, ry: s.ry + (r() - 0.5) * spread.ry }
      : s;
  }

  private startHop(k: Cat, x0: number, z0: number, onto: CatCar | null, tx = 0, tz = 0, up = 0) {
    k.state = CatState.HOP;
    k.speed = 0;
    k.hop = { x0, z0, onto, tx, tz, p: 0, seat: onto ? this.seat(onto) : CAT_SEATS.car, up };
    if (onto) onto.cat = k;
  }

  // your cat gets into your car; a stray already on the flak makes room
  private board(k: Cat, c: CatCar) {
    const o = c.cat;
    if (o && o !== k) {
      if (o.ride) this.hopOff(o);
      else if (o.hop) this.landHop(o);
      c.cat = null;
    }
    k.epa = null;
    this.startHop(k, k.x, k.z, c);
  }

  // a hop onto a car that is called off: the cat lands where it is instead
  private landHop(k: Cat) {
    const H = k.hop!;
    if (H.onto) H.onto.cat = null;
    H.onto = null;
    H.tx = k.x;
    H.tz = k.z;
  }

  private stepHop(k: Cat, dt: number) {
    const H = k.hop!,
      c = H.onto,
      S = H.seat,
      rnd = this.rnd;
    H.p = Math.min(1, H.p + dt / CAT_HOP_S);
    if (c)
      seatOnGround(c, S, _seat); // follow the flak if the EPA rolls
    else {
      _seat.x = H.tx;
      _seat.z = H.tz;
    }
    const p = H.p;
    k.x = H.x0 + (_seat.x - H.x0) * p;
    k.z = H.z0 + (_seat.z - H.z0) * p;
    if (p < 1) return;
    k.hop = null;
    if (c) {
      k.ride = c;
      k.seat = S;
      k.state = CatState.SIT;
      k.t = CAT_EPA_RIDE_S + rnd() * 20;
      if (k.owned)
        this.g.toast(
          S.hi.replace('{n}', () => k.name),
          2.5,
        );
      else if (c === this.g.pcar) this.g.toast('”Mjau.”\n”Jaha, ska du åka mä, du?”', 3);
    } else if (k.owned) {
      k.state = CatState.SIT;
      k.t = 1;
    } // yours stays with you rather than wander off
    else {
      k.state = CatState.WALK;
      k.t = 2 + rnd() * 3;
      k.want = rnd() * Math.PI * 2;
    }
  }

  /** A cat riding on c hops off, as when its ride stops: before c leaves the world (sold at Skroten). */
  hopOffCar(c: CatCar) {
    if (c.cat?.ride === c) this.hopOff(c.cat);
    for (const k of this.cats) {
      if (k.hop?.onto === c)
        this.landHop(k); // one on its way up lands on the ground instead
      else if (k.epa === c) {
        // one trotting towards the tailgate sits down where it is
        k.epa = null;
        k.state = CatState.SIT;
        k.t = 3 + this.rnd() * 6;
      }
    }
  }

  private hopOff(k: Cat) {
    const c = k.ride!,
      g = this.g;
    seatOnGround(c, k.seat ?? CAT_SEATS.car, _seat);
    c.cat = null;
    k.ride = null;
    k.seat = null;
    const sh = Math.sin(c.h),
      ch = Math.cos(c.h),
      youOut = k.owned && !g.riding,
      youOnRight = youOut && (g.player.x - c.x) * ch + (g.player.z - c.z) * sh > 0;
    // your cat lands on the side you didn't get out on, out of petting reach: E then still gets you back in
    const side = k.owned ? (youOnRight ? -1 : 1) : this.rnd() < 0.5 ? 1 : -1;
    // and where it can get to: not through a wall, a fence or a gate, nor into water
    const spots: readonly (readonly [right: number, back: number])[] = [
      [side * CAT_OFF_SIDE_M, CAT_OFF_BACK_M],
      [0, CAT_OFF_END_M],
      [0, -CAT_OFF_END_M],
      [-side * CAT_OFF_SIDE_M, CAT_OFF_END_M],
    ];
    // a car standing in water has nothing dry to hop onto: then water doesn't stop it
    const inWater = (x: number, z: number) => g.inWater(x, z),
      wet = inWater(c.x, c.z) ? () => false : inWater,
      inReach = (p: { x: number; z: number }) => youOut && Math.hypot(p.x - g.player.x, p.z - g.player.z) < CAT_PET_M;
    // the way towards a spot, step by step: where it stops (pushed back off a wall, or the last dry step before water), and whether it got there
    const walk = ([right, back]: readonly [number, number]) => {
      const n = Math.ceil(Math.hypot(right, back) / CAT_OFF_STEP_M),
        at = { x: c.x, z: c.z };
      for (let i = 1; i <= n; i++) {
        const x = c.x + ((ch * right - sh * back) * i) / n,
          z = c.z + ((sh * right + ch * back) * i) / n;
        if (wet(x, z)) return { at, there: false };
        at.x = x;
        at.z = z;
        if (this.collide(at, CAT_R_M)) return { at, there: false };
      }
      return { at, there: true };
    };
    const ways = spots.map(s => ({ spot: s, ...walk(s) }));
    type Way = (typeof ways)[number];
    const out = (w: Way) => Math.hypot(w.at.x - c.x, w.at.z - c.z);
    // none free: as far out from the car's middle as it gets towards one of them, out of petting reach if it can
    const farthest = (l: typeof ways) =>
      l.reduce<Way | undefined>((a, w) => (!a || out(w) > out(a) ? w : a), undefined);
    const free = (w: Way) => w.there && !inReach(w.at),
      way =
        ways.find(w => free(w) && !inWater(w.at.x, w.at.z)) ?? // dry ground, even from a car standing in water
        ways.find(free) ??
        farthest(ways.filter(w => !inReach(w.at))) ??
        farthest(ways)!;
    const [right, back] = way.spot;
    k.h = k.want = wrap(c.h + (right ? (Math.PI / 2) * Math.sign(right) : back > 0 ? Math.PI : 0));
    this.startHop(k, _seat.x, _seat.z, null, way.at.x, way.at.z);
    if (!k.owned && c === g.pcar) g.toast('”Hej då, kisse!”', 2.5);
  }

  private updateCat(k: Cat, dt: number) {
    const g = this.g,
      { player, inWater, bounds } = g,
      rnd = this.rnd;
    const p = g.pcar,
      car = k.owned && p && !p.T?.twoWheel && (!p.T?.saddle || CAT_SEATS[p.type]?.flak) ? p : null; // the car your own cat goes with; a bike has no seat for it (#299), a moped only a flak
    if (k.dog.s > 0) k.dog.s -= dt;
    if (k.dog.pounceS > 0) k.dog.pounceS -= dt;
    if (k.ride) {
      const c = k.ride;
      k.speed = 0;
      k.x = c.x;
      k.z = c.z;
      k.t -= dt;
      if (k.owned ? c !== car : Math.abs(c.v) < STILL_MS && k.t <= 0 && rnd() < CAT_EPA_OFF * dt) this.hopOff(k); // yours gets out when you do
      return;
    }
    if (k.state === CatState.HOP) {
      if (k.owned && k.hop!.onto && k.hop!.onto !== car) this.landHop(k);
      const w = this.wand;
      if (w?.cat === k && w.leapM > 0 && w.snatched === null && k.hop!.p >= 0.5) leapTop(w); // up at the feather: got it?
      this.stepHop(k, dt);
      return;
    }
    if (k.pounce) {
      const p = k.pounce;
      p.s -= dt;
      if ((k.state !== CatState.SIT && k.state !== CatState.PLAY) || k.speed || car || g.inside)
        k.pounce = null; // it got up: after you, or scared off
      else if (p.s <= 0) {
        k.pounce = null;
        this.startHop(k, k.x, k.z, null, p.x, p.z, p.up);
        return;
      }
    }
    let fx = 0,
      fz = 0,
      close = false; // a threat near enough to skip the freeze
    // a moving car close by scares it off; your cat isn't scared of your own car
    for (const c of g.cars)
      if (Math.abs(c.v) > 2 && !(k.owned && c === g.pcar)) {
        const dx = k.x - c.x,
          dz = k.z - c.z,
          d = Math.hypot(dx, dz);
        if (d < CAT_SCARE_CAR_M && d > 0.01) {
          fx += dx / d;
          fz += dz / d;
          if (d < CAT_BOLT_CAR_M) close = true;
        }
      }
    if (!k.owned && !g.riding && !g.inside && (g.joy.on ? player.speed > 7.5 : g.keys.run && player.speed > 6)) {
      // the stick passes 6 m/s on a normal push, so only a full push counts
      const dx = k.x - player.x,
        dz = k.z - player.z,
        d = Math.hypot(dx, dz);
      if (d < CAT_SCARE_RUN_M && d > 0.01) {
        fx += dx / d;
        fz += dz / d;
        if (d < CAT_BOLT_RUN_M) close = true;
      }
    }
    if ((fx || fz) && (close || k.state === CatState.FLEE)) {
      k.state = CatState.FLEE;
      k.t = 1.5 + rnd();
      k.want = Math.atan2(fx, -fz);
      k.epa = null;
    } else if ((fx || fz) && k.state !== CatState.FREEZE) {
      k.state = CatState.FREEZE;
      k.t = CAT_FREEZE_MIN_S + rnd() * CAT_FREEZE_SPREAD_S;
      k.h = k.want = Math.atan2(-fx, fz); // turned at once towards what scared it: the stare is what the player reads
      k.epa = null;
    }
    k.t -= dt;
    if (k.state === CatState.FREEZE && k.t <= 0) {
      // off, away from what it stared at, whether or not that is still coming
      k.state = CatState.FLEE;
      k.t = 1.5 + rnd();
      k.want = wrap(k.want + Math.PI);
    }
    if (k.nope > 0) k.nope -= dt;
    let follow = 0; // how fast the owned cat walks after the player this frame (m/s)
    if (
      k.owned &&
      k.state !== CatState.FREEZE &&
      k.state !== CatState.FLEE &&
      k.state !== CatState.COWER &&
      k.state !== CatState.ROMP &&
      k.state !== CatState.UNDER &&
      k.state !== CatState.PLAY &&
      k.state !== CatState.PET &&
      !g.riding &&
      !g.inside
    ) {
      let dx = player.x - k.x,
        dz = player.z - k.z,
        d = Math.hypot(dx, dz);
      if (d > CAT_FIND_M || inWater(k.x, k.z)) {
        this.placeNear(k, player, CAT_CATCH_UP_M);
        dx = player.x - k.x;
        dz = player.z - k.z;
        d = Math.hypot(dx, dz);
      } // too far, or stuck in the lake: it catches up out of sight
      if (d > CAT_FOLLOW_M) {
        k.state = CatState.FOLLOW;
        k.t = 1;
        k.want = Math.atan2(dx, -dz);
        follow = clamp((d - CAT_FOLLOW_M) * 2, CAT_TROT, CAT_RUN);
      } else if (k.state === CatState.FOLLOW) {
        k.state = CatState.SIT;
        k.t = 4 + rnd() * 8;
      }
    } else if (car && k.state !== CatState.FLEE && k.state !== CatState.FREEZE) {
      // run to your car and hop in; left behind, it waits, and catches up when you walk again
      const dx = car.x - k.x,
        dz = car.z - k.z,
        d = Math.hypot(dx, dz);
      if (d < CAT_BOARD_M) {
        this.board(k, car);
        this.stepHop(k, dt);
        return;
      }
      if (d < CAT_FIND_M) {
        k.state = CatState.FOLLOW;
        k.t = 1;
        k.want = Math.atan2(dx, -dz);
        follow = CAT_RUN;
      } else if (k.state === CatState.FOLLOW) {
        k.state = CatState.SIT;
        k.t = 4 + rnd() * 8;
      }
    } else if (k.state === CatState.FOLLOW) {
      k.state = CatState.SIT;
      k.t = 4 + rnd() * 8;
    }
    let dogSpeed = 0; // how fast your cat runs from Bulten, or to him, this frame (m/s)
    const { dog } = g;
    if (k.state === CatState.UNDER && dog) {
      k.dog.x = dog.x; // it keeps an eye on him from under there
      k.dog.z = dog.z;
      // not while he's about, unless you've gone on out of sight: then it slips off after you, as a lost cat catches up
      if (
        Math.hypot(dog.x - k.x, dog.z - k.z) < CAT_DOG_GONE_M &&
        Math.hypot(player.x - k.x, player.z - k.z) < CAT_FIND_M
      )
        k.dog.s = Math.max(k.dog.s, dt);
    }
    if (
      (k.state === CatState.COWER || k.state === CatState.ROMP || k.state === CatState.UNDER) &&
      (k.dog.s <= 0 || g.inside)
    ) {
      k.state = CatState.SIT; // from under a car too: it walks out after you once he has gone
      k.t = 2 + rnd() * 4;
      k.dog.car = null;
    } else if (k.state === CatState.UNDER) {
      const c = k.dog.car!;
      if (Math.abs(c.v) > STILL_MS || (c.mode !== CarMode.PARKED && c.mode !== CarMode.IDLE)) {
        // someone got in, or it's moving: out from under it to one side, and off
        k.state = CatState.FLEE;
        k.t = 1.5 + rnd();
        k.want = wrap(c.h + (rnd() < 0.5 ? 1 : -1) * (Math.PI / 2));
        k.dog.car = null;
      } else {
        // the car's right, (cos h, sin h), and which side of it the dog is on
        const rx = Math.cos(c.h),
          rz = Math.sin(c.h),
          side = (k.dog.x - c.x) * rx + (k.dog.z - c.z) * rz >= 0 ? 1 : -1,
          dx = c.x + rx * side * CAT_PEEK_M - k.x,
          dz = c.z + rz * side * CAT_PEEK_M - k.z;
        if (Math.hypot(dx, dz) > CAT_UNDER_AT_M) {
          k.want = Math.atan2(dx, -dz);
          dogSpeed = CAT_RUN;
        } else k.want = wrap(c.h + side * (Math.PI / 2)); // crouched under it, its head out of the side the dog is on
        k.t = 1; // its fear ends it, not its timer
      }
    } else if (k.state === CatState.ROMP) {
      const dx = k.dog.x - k.x,
        dz = k.dog.z - k.z,
        d = Math.hypot(dx, dz) || 1;
      k.t = 1; // the game ends it, not its timer
      if (k.dog.chasing) {
        k.want = Math.atan2(-dx, dz); // away from him
        dogSpeed = CAT_ROMP_MS;
      } else if (d > CAT_ROMP_POUNCE_M) {
        k.want = Math.atan2(dx, -dz);
        dogSpeed = CAT_ROMP_MS;
      } else if (k.dog.pounceS <= 0 && this.clearWay(k, k.dog)) {
        k.h = k.want = Math.atan2(dx, -dz);
        k.dog.pounceS = CAT_ROMP_POUNCE_S;
        const to = Math.max(0, d - CAT_ROMP_SHORT_M);
        this.startHop(k, k.x, k.z, null, k.x + (dx / d) * to, k.z + (dz / d) * to);
        this.stepHop(k, dt);
        return;
      } else k.want = Math.atan2(dx, -dz); // crouched for the next pounce
    } else if (k.state === CatState.COWER) {
      const ax = player.x - k.dog.x,
        az = player.z - k.dog.z,
        ad = Math.hypot(ax, az) || 1,
        bx = player.x + (ax / ad) * CAT_COWER_M - k.x,
        bz = player.z + (az / ad) * CAT_COWER_M - k.z,
        d = Math.hypot(bx, bz);
      if (d > CAT_COWER_AT_M) {
        k.want = Math.atan2(bx, -bz);
        dogSpeed = clamp(d * 3, CAT_TROT, CAT_RUN);
      } else k.want = Math.atan2(k.dog.x - k.x, -(k.dog.z - k.z)); // crouched, eyes on the dog
      k.t = 1; // its fear ends it, not its timer
    }
    if (!k.owned && k.state === CatState.SIT && rnd() < CAT_EPA_ON * dt) {
      const c = this.freeFlak(k);
      if (c) {
        k.state = CatState.EPA;
        k.epa = c;
        k.t = CAT_EPA_TROT_S;
      }
    }
    if (k.state === CatState.EPA && k.epa) {
      const c = k.epa,
        { x: bx, z: bz } = seatOnGround(c, CAT_SEATS[c.type].flak!.from, _seat); // trot to where it hops up from: freeFlak picks only a car with a flak
      if (Math.abs(c.v) > STILL_MS || c.cat) {
        k.state = CatState.SIT;
        k.t = 3 + rnd() * 6;
        k.epa = null;
      } else if (Math.hypot(bx - k.x, bz - k.z) < 0.5) {
        k.epa = null;
        this.startHop(k, k.x, k.z, c);
        this.stepHop(k, dt);
        return;
      } else k.want = Math.atan2(bx - k.x, -(bz - k.z));
    }
    // strays only: your own cat keeps its habits; the same rolls either way, only their results are scaled
    const twilight = k.owned ? 0 : this.twilight;
    let playSpeed = 0; // how fast your cat creeps after the feather this frame (m/s)
    const w = this.wand;
    if (k.state === CatState.PLAY && w?.cat === k) {
      k.t = 1; // the game ends it, not its timer
      if (!k.pounce) {
        k.want = Math.atan2(w.toy.x - k.x, -(w.toy.z - k.z)); // eyes on the feather
        const move = wandMove(w);
        if (move === WandMove.STALK) playSpeed = WAND_STALK_MS;
        else if (move === WandMove.CHASE) {
          const to = chaseTo(w, this.clearWayTo, this.findWay, dt); // the feather, or round a wall the way you went
          k.want = Math.atan2(to.x - k.x, -(to.z - k.z));
          playSpeed = chaseMs(w);
        } else if (
          (move === WandMove.POUNCE || move === WandMove.LEAP) &&
          this.reachesToy(w) &&
          this.clearPounce(k, w.toy)
        ) {
          // at where the feather is now: flicked away before it jumps, it misses; dangled, a quick crouch and up at it
          const leap = move === WandMove.LEAP;
          k.pounce = {
            x: w.toy.x,
            z: w.toy.z,
            s: leap ? WAND_LEAP_CROUCH_S : WAND_CROUCH_MIN_S + rnd() * WAND_CROUCH_SPREAD_S,
            up: crouchAt(w, leap, k.want),
          };
        }
      } else if (w.landing && wandInReach(w) && this.reachesToy(w) && this.clearPounce(k, w.toy)) {
        // its eyes and its aim stay on the feather through the wiggle: swung round it or pulled out of reach, it jumps
        // at where it last had it, and misses
        k.want = Math.atan2(w.toy.x - k.x, -(w.toy.z - k.z));
        k.pounce.up = reaim(w);
        k.pounce.x = w.toy.x;
        k.pounce.z = w.toy.z;
      }
    }
    let petSpeed = 0; // how fast it comes the last bit to you to be petted (m/s)
    if (k.state === CatState.PET) {
      k.t = 1; // the pet ends it, not its timer
      const dx = player.x - k.x,
        dz = player.z - k.z;
      k.want = Math.atan2(dx, -dz); // facing you
      if (this.petting?.cat === k && !this.petting.came && Math.hypot(dx, dz) > PET_SPOT_M) petSpeed = PET_COME_MS;
    }
    if (k.t <= 0) {
      k.epa = null;
      if (k.state === CatState.SIT && !k.owned) {
        // your own cat sits and waits rather than wander off
        k.state = CatState.WALK;
        k.t = (2 + rnd() * 4) * (1 + (CAT_TWILIGHT_WALK - 1) * twilight);
        k.want = rnd() * Math.PI * 2;
      } else {
        // only a wander ends in a shorter sit: one after a flee or a trot to an EPA keeps its length
        const sitK = k.state === CatState.WALK ? 1 - (1 - CAT_TWILIGHT_SIT) * twilight : 1;
        k.state = CatState.SIT;
        k.t = (4 + rnd() * 16) * sitK;
      }
    }
    const sp =
      k.state === CatState.FLEE
        ? CAT_RUN
        : k.state === CatState.WALK
          ? CAT_WALK * (1 + CAT_TWILIGHT_PACE * twilight)
          : k.state === CatState.EPA
            ? CAT_TROT
            : k.state === CatState.FOLLOW
              ? follow
              : k.state === CatState.COWER || k.state === CatState.ROMP || k.state === CatState.UNDER
                ? dogSpeed
                : k.state === CatState.PLAY
                  ? playSpeed
                  : k.state === CatState.PET
                    ? petSpeed
                    : 0;
    k.h = wrap(k.h + wrap(k.want - k.h) * Math.min(1, dt * (sp > 1 ? 10 : 3)));
    if (sp) {
      const nx = k.x + Math.sin(k.h) * sp * dt,
        nz = k.z - Math.cos(k.h) * sp * dt;
      if (inWater(nx, nz)) k.want = wrap(k.h + Math.PI);
      else {
        k.x = nx;
        k.z = nz;
        clampInside(bounds, k, 2);
      }
      if (this.collide(k, CAT_R_M) && k.state === CatState.WALK) k.want = wrap(k.h + (rnd() < 0.5 ? 1.6 : -1.6));
    }
    k.speed = sp;
  }
}

const _seat = { x: 0, z: 0 },
  _way = { x: 0, z: 0 };

/**
 * Where seat `S` on car `c` is on the ground's plane (m), into `out`: from the car's place and heading, turned as the car's
 * mesh turns it (its local +z points backwards). The drawn seat also leans with the car's suspension; the rules don't need that.
 */
export function seatOnGround(c: Pick<CatCar, 'x' | 'z' | 'h'>, S: Pick<Seat, 'x' | 'z'>, out: Point) {
  const sh = Math.sin(c.h),
    ch = Math.cos(c.h);
  out.x = c.x + S.x * ch - S.z * sh;
  out.z = c.z + S.x * sh + S.z * ch;
  return out;
}
