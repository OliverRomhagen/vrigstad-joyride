// The guns' builds (#1105): which maker's part in each slot a weapon's model is put together from, as the workshop
// draft builds them (docs/plans/paintball-pistol/workshop.ts, DEFAULT_BUILDS). Plain data, so a weapon lab or a room
// can name a build later; the model is built from it in render/gun-models.ts. Only the parts a weapon here uses are
// listed: the draft's other parts join these lists as a weapon takes them.
import { AmmoId } from './ammo';
import type { HomingSpec } from './homing';
import { WeaponId } from './weapon-id';

/**
 * The maker's body: its grip and where every other part mounts. Smedjan is Jaktlaget's outline in black iron and ash;
 * Förrådet the army-surplus receiver the minigun's barrels turn on (a working name). EPA-gänget's is a semi-auto in
 * black plastic with an open stock, tuned by the EPA kids; Förrådet's carbine (karbin) the rifle the storeroom never
 * got signed back.
 */
export const GunBody = {
  KIOSKEN: 'kiosken',
  SKROTEN: 'skroten',
  JAKTLAGET: 'jaktlaget',
  SMEDJAN: 'smedjan',
  FORRADET: 'forradet',
  EPA: 'epa',
  KARBIN: 'karbin',
} as const;
export type GunBody = (typeof GunBody)[keyof typeof GunBody];

/**
 * The pea barrel is the Ärtpuffra's, whose shot rains; the rotary one the minigun's six, on Förrådet only (gun-stats.ts).
 * The vent rib is a long single shotgun barrel with a raised rib along its top; the carbine's a slim barrel in a slotted
 * handguard, with a muzzle brake.
 */
export const GunBarrel = {
  PEA: 'pea',
  SHORT: 'short',
  LONG: 'long',
  DOUBLE: 'double',
  SPRING: 'spring',
  ROTARY: 'rotary',
  VENT_RIB: 'vent-rib',
  CARBINE: 'carbine',
} as const;
export type GunBarrel = (typeof GunBarrel)[keyof typeof GunBarrel];

/**
 * The glass the paintballs wait in, on the body's feed mount (render/gun-models.ts); the minigun's wait in an ammo can
 * instead, and the carbine's in a curved magazine with windows that show them. The can and the magazine keep a gun
 * firing while its trigger is held (gun-stats.ts).
 */
export const GunFeed = {
  TUBE: 'tube',
  JAR: 'jar',
  JAM_JAR: 'jam-jar',
  AMMO_CAN: 'ammo-can',
  CURVED_MAG: 'curved-mag',
} as const;
export type GunFeed = (typeof GunFeed)[keyof typeof GunFeed];

/** What drives the shots, under the barrel. */
export const GunPower = { CARTRIDGE: 'cartridge', BOTTLE: 'bottle', GASOL: 'gasol' } as const;
export type GunPower = (typeof GunPower)[keyof typeof GunPower];

/** The short scope magnifies 3 times, the scope 8 (gun-stats.ts); the holo sight not at all, but steadies the aim. */
export const GunSight = {
  NONE: 'none',
  IRON: 'iron',
  SHORT_SCOPE: 'short-scope',
  SCOPE: 'scope',
  SUPER: 'super',
  HOLO: 'holo',
} as const;
export type GunSight = (typeof GunSight)[keyof typeof GunSight];

/** Under the barrel: the rifle's legs, which it rests on, or a grip for the other hand. */
export const GunUnder = { NONE: 'none', LEGS: 'legs', GRIP: 'grip' } as const;
export type GunUnder = (typeof GunUnder)[keyof typeof GunUnder];

export const GunCharm = { NONE: 'none', DUCK_CALL: 'duck-call' } as const;
export type GunCharm = (typeof GunCharm)[keyof typeof GunCharm];

/**
 * On the barrel's end: a suppressor, a blackened tube that keeps the shot from being heard (MUZZLE_TRAITS), as
 * Kaparen's Tysta Tora has. It goes on a single barrel only (gun-stats.ts).
 */
export const GunMuzzle = { NONE: 'none', SUPPRESSOR: 'suppressor' } as const;
export type GunMuzzle = (typeof GunMuzzle)[keyof typeof GunMuzzle];

/** A build's slots, each holding one part: the body, and what mounts on it. */
export const GunSlot = {
  BODY: 'body',
  BARREL: 'barrel',
  FEED: 'feed',
  POWER: 'power',
  SIGHT: 'sight',
  UNDER: 'under',
  CHARM: 'charm',
  MUZZLE: 'muzzle',
} as const;
export type GunSlot = (typeof GunSlot)[keyof typeof GunSlot];

/**
 * What a part does to its gun, beside how it looks: its characteristics, as data. Most parts only look; one that does
 * something says so here, and every gun built with it has it.
 */
export interface GunTraits {
  /** its shots lock onto what they fly towards and turn towards it (homing.ts) */
  readonly homing?: HomingSpec;
  /** its shot makes no bang, leaves no puff and draws no streak: nobody hears where it came from (shots.ts heardAsShot) */
  readonly suppressed?: true;
}

/** the sights that do something: the super scope homes the shots */
const SIGHT_TRAITS: Partial<Record<GunSight, GunTraits>> = {
  // at 30 m/s (the Guldärtpuffran's) a shot turns in a circle about 20 m across, so a target that steps aside late can
  // still dodge one. It locks on people and cars 110 m off, and on the range's targets out past the farthest board
  // (150 m) from as far back as a round lets you stand (12 m): the board down your lane wins over one beside it
  [GunSight.SUPER]: { homing: { turnRadS: 3, coneRad: 0.5, reachM: 110, rangeReachM: 165, armedM: 2 } },
};

/** the muzzle parts that do something: the suppressor keeps the shot unheard */
const MUZZLE_TRAITS: Partial<Record<GunMuzzle, GunTraits>> = {
  [GunMuzzle.SUPPRESSOR]: { suppressed: true },
};

/** A build's characteristics, from its parts; none for a weapon with no build. */
export function gunTraits(build: GunBuild | undefined): GunTraits {
  return build ? { ...SIGHT_TRAITS[build.sight], ...MUZZLE_TRAITS[build.muzzle] } : {};
}

/** One part per slot, and the ammo whose colours the balls in the glass take. */
export interface GunBuild {
  readonly body: GunBody;
  readonly gold: boolean; // gold leaf: a legendary's
  readonly barrel: GunBarrel;
  readonly feed: GunFeed;
  readonly power: GunPower;
  readonly sight: GunSight;
  readonly under: GunUnder;
  readonly charm: GunCharm;
  readonly muzzle: GunMuzzle;
  readonly ammo: AmmoId;
}

/**
 * A build as one string, its parts in slot order: two builds with the same parts give the same key, so a model or a
 * weapon's row made for one is made once (fitWeapon in shots.ts, gunModel in render/gun-models.ts).
 */
export const buildKey = (b: GunBuild): string =>
  [b.body, b.gold ? 'gold' : '', b.barrel, b.feed, b.power, b.sight, b.under, b.charm, b.muzzle, b.ammo].join('|');

const preset = (parts: Pick<GunBuild, 'body' | 'barrel' | 'feed' | 'power'> & Partial<GunBuild>): GunBuild => ({
  gold: false,
  sight: GunSight.NONE,
  under: GunUnder.NONE,
  charm: GunCharm.NONE,
  muzzle: GunMuzzle.NONE,
  ammo: AmmoId.GEGGA,
  ...parts,
});

const ALGSTUDSARE_BUILD = preset({
  body: GunBody.JAKTLAGET,
  barrel: GunBarrel.LONG,
  feed: GunFeed.TUBE,
  power: GunPower.GASOL,
  sight: GunSight.SCOPE,
  under: GunUnder.LEGS,
  charm: GunCharm.DUCK_CALL,
  ammo: AmmoId.PANG,
});

/**
 * Kaparen's Tysta Tora (#1484): the club's Älgstudsare with a suppressor on its barrel, which keeps its shot unheard
 * and slows it (gun-stats.ts). Its numbers and its silence come from these parts; its model is his own rifle
 * (render/kaparen-body.ts), so it isn't in GUN_BUILDS, whose guns are drawn and taken apart from their parts.
 */
export const TYSTA_TORA_BUILD: GunBuild = { ...ALGSTUDSARE_BUILD, muzzle: GunMuzzle.SUPPRESSOR };

/**
 * The weapons built from parts, by id: the range's table's nine, whose parts give their numbers
 * (gun-stats.ts) and their models (render/gun-models.ts). Tysta Tora's model is drawn from Kaparen's rifle, and the
 * rest keep the placeholder box.
 */
export const GUN_BUILDS: Partial<Record<WeaponId, GunBuild>> = {
  [WeaponId.ARTPUFFRA]: preset({
    body: GunBody.KIOSKEN,
    barrel: GunBarrel.PEA,
    feed: GunFeed.TUBE,
    power: GunPower.CARTRIDGE,
  }),
  [WeaponId.PICKADOLL]: preset({
    body: GunBody.KIOSKEN,
    barrel: GunBarrel.SHORT,
    feed: GunFeed.JAR,
    power: GunPower.BOTTLE,
    sight: GunSight.IRON,
  }),
  [WeaponId.KPISTEN]: preset({
    body: GunBody.SKROTEN,
    barrel: GunBarrel.SHORT,
    feed: GunFeed.JAM_JAR,
    power: GunPower.CARTRIDGE,
  }),
  // Förrådet's carbine, from the storeroom: the steady automatic
  [WeaponId.REPAN]: preset({
    body: GunBody.KARBIN,
    barrel: GunBarrel.CARBINE,
    feed: GunFeed.CURVED_MAG,
    power: GunPower.CARTRIDGE,
    sight: GunSight.HOLO,
    under: GunUnder.GRIP,
  }),
  [WeaponId.HAGELBOSSA]: preset({
    body: GunBody.SMEDJAN,
    barrel: GunBarrel.DOUBLE,
    feed: GunFeed.TUBE,
    power: GunPower.CARTRIDGE,
  }),
  [WeaponId.LUFTGEVAR]: preset({
    body: GunBody.JAKTLAGET,
    barrel: GunBarrel.LONG,
    feed: GunFeed.TUBE,
    power: GunPower.CARTRIDGE,
    sight: GunSight.SHORT_SCOPE,
  }),
  [WeaponId.ALGSTUDSARE]: ALGSTUDSARE_BUILD,
  // the super scope: its peas home (SIGHT_TRAITS)
  [WeaponId.GULDARTPUFFRA]: preset({
    body: GunBody.JAKTLAGET,
    gold: true,
    barrel: GunBarrel.SPRING,
    feed: GunFeed.TUBE,
    power: GunPower.BOTTLE,
    sight: GunSight.SUPER,
    under: GunUnder.LEGS,
  }),
  [WeaponId.MINIGUN]: preset({
    body: GunBody.FORRADET,
    barrel: GunBarrel.ROTARY,
    feed: GunFeed.AMMO_CAN,
    power: GunPower.CARTRIDGE,
    ammo: AmmoId.PANG, // as the draft's sketch painted its ammo
  }),
};

/** A build with a name of its own, beside a weapon's default: a higher tier, ready to put together at the gun bench. */
interface NamedBuild {
  readonly name: string;
  readonly build: GunBuild;
}

/**
 * The ready-made builds that are no weapon's default, as the gun bench offers them. Trimmaren is the hagelbössa's
 * higher tier: EPA-gänget's semi-auto body on the long vent-rib barrel, faster and tighter than Smedjan's pump.
 */
export const NAMED_BUILDS: readonly NamedBuild[] = [
  {
    name: 'Trimmaren',
    build: preset({ body: GunBody.EPA, barrel: GunBarrel.VENT_RIB, feed: GunFeed.TUBE, power: GunPower.CARTRIDGE }),
  },
];
