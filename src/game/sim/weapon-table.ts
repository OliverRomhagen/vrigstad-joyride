// The range's weapon table: the guns lie on the pavilion's shooting bench, each for as long as you don't have it, and E
// in front of one borrows it to try on the boards (`practice <weapon>`, shooting-gallery.ts), putting back the one you
// had. One gun at a time, so a challenge can be about one gun. Plain data: no three.js, no DOM.
import type { Pickup } from './pickups';
import { PAVILION, RANGE_HEADING, rangeAt } from './shooting-range';
import { WeaponId } from './shots';

/** the guns on the table, from its outer end: the handguns first, the minigun at the end nearest the firing line */
export const TABLE_WEAPONS = [
  WeaponId.ARTPUFFRA,
  WeaponId.PICKADOLL,
  WeaponId.KPISTEN,
  WeaponId.REPAN,
  WeaponId.HAGELBOSSA,
  WeaponId.GULDARTPUFFRA,
  WeaponId.LUFTGEVAR,
  WeaponId.ALGSTUDSARE,
  WeaponId.MINIGUN,
] as const;
/** one of the guns on the table */
export type TableWeapon = (typeof TABLE_WEAPONS)[number];

/** from one gun's middle to the next along the bench (m): 9 fit its 7 m, the long ones lying aslant (render/weapon-table.ts) */
const TABLE_SPACING_M = 0.75;

/**
 * Where each gun lies: on the bench's middle line, facing out of the pavilion's open side (down the lanes), where you
 * stand to take it, as a pickup faces out from what it leans on.
 */
export const WEAPON_TABLE: readonly Pickup[] = TABLE_WEAPONS.map((item, i) => ({
  item,
  ...rangeAt(
    PAVILION.acrossM + (i - (TABLE_WEAPONS.length - 1) / 2) * TABLE_SPACING_M,
    PAVILION.downM + PAVILION.depthM / 2 - PAVILION.benchInM,
  ),
  h: RANGE_HEADING,
}));
