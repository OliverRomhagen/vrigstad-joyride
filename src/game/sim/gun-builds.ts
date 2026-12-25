// The guns' builds (#1105): which maker's part in each slot a weapon's model is put together from, as the workshop
// draft builds them (docs/plans/paintball-pistol/workshop.ts, DEFAULT_BUILDS). Plain data, so a weapon lab or a room
// can name a build later; the model is built from it in render/gun-models.ts. Only the parts a weapon here uses are
// listed: the draft's other parts join these lists as a weapon takes them.
import { AmmoId } from './ammo';
import { WeaponId } from './shots';

/** The maker's body: its grip and where every other part mounts. Smedjan is Jaktlaget's outline in black iron and ash. */
export const GunBody = { KIOSKEN: 'kiosken', SKROTEN: 'skroten', JAKTLAGET: 'jaktlaget', SMEDJAN: 'smedjan' } as const;
export type GunBody = (typeof GunBody)[keyof typeof GunBody];

export const GunBarrel = { SHORT: 'short', LONG: 'long', DOUBLE: 'double', SPRING: 'spring' } as const;
export type GunBarrel = (typeof GunBarrel)[keyof typeof GunBarrel];

/** The glass the paintballs wait in, on the body's deck. */
export const GunFeed = { TUBE: 'tube', JAR: 'jar', JAM_JAR: 'jam-jar' } as const;
export type GunFeed = (typeof GunFeed)[keyof typeof GunFeed];

/** What drives the shots, under the barrel. */
export const GunPower = { CARTRIDGE: 'cartridge', BOTTLE: 'bottle', GASOL: 'gasol' } as const;
export type GunPower = (typeof GunPower)[keyof typeof GunPower];

export const GunSight = { NONE: 'none', IRON: 'iron', SCOPE: 'scope', SUPER: 'super' } as const;
export type GunSight = (typeof GunSight)[keyof typeof GunSight];

export const GunUnder = { NONE: 'none', LEGS: 'legs' } as const;
export type GunUnder = (typeof GunUnder)[keyof typeof GunUnder];

export const GunCharm = { NONE: 'none', DUCK_CALL: 'duck-call' } as const;
export type GunCharm = (typeof GunCharm)[keyof typeof GunCharm];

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
  readonly ammo: AmmoId;
}

const preset = (parts: Pick<GunBuild, 'body' | 'barrel' | 'feed' | 'power'> & Partial<GunBuild>): GunBuild => ({
  gold: false,
  sight: GunSight.NONE,
  under: GunUnder.NONE,
  charm: GunCharm.NONE,
  ammo: AmmoId.GEGGA,
  ...parts,
});

/**
 * The weapons drawn from a build, by id. The minigun is drawn from its own sketch instead, Tysta Tora from Kaparen's
 * rifle, and the rest keep the placeholder box.
 */
export const GUN_BUILDS: Partial<Record<WeaponId, GunBuild>> = {
  [WeaponId.ARTPUFFRA]: preset({
    body: GunBody.KIOSKEN,
    barrel: GunBarrel.SHORT,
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
  [WeaponId.HAGELBOSSA]: preset({
    body: GunBody.SMEDJAN,
    barrel: GunBarrel.DOUBLE,
    feed: GunFeed.JAR,
    power: GunPower.CARTRIDGE,
  }),
  [WeaponId.LUFTGEVAR]: preset({
    body: GunBody.JAKTLAGET,
    barrel: GunBarrel.LONG,
    feed: GunFeed.TUBE,
    power: GunPower.CARTRIDGE,
    sight: GunSight.IRON,
  }),
  [WeaponId.ALGSTUDSARE]: preset({
    body: GunBody.JAKTLAGET,
    barrel: GunBarrel.LONG,
    feed: GunFeed.TUBE,
    power: GunPower.GASOL,
    sight: GunSight.SCOPE,
    under: GunUnder.LEGS,
    charm: GunCharm.DUCK_CALL,
    ammo: AmmoId.PANG,
  }),
  // its homing aerial stays on the super scope: the aerial its peas home by (the homing on its weapon, shots.ts)
  [WeaponId.GULDARTPUFFRA]: preset({
    body: GunBody.JAKTLAGET,
    gold: true,
    barrel: GunBarrel.SPRING,
    feed: GunFeed.TUBE,
    power: GunPower.BOTTLE,
    sight: GunSight.SUPER,
    under: GunUnder.LEGS,
  }),
};
