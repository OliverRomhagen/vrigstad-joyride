// The weapons' ids, apart from the weapons themselves (shots.ts), so the guns' builds (gun-builds.ts) can name them
// while the weapons read their builds' parts. Plain data: no three.js, no DOM.

/** The weapons, by the id the `weapon` command and the test hook use. */
export const WeaponId = {
  ARTPUFFRA: 'artpuffra',
  PICKADOLL: 'pickadoll',
  KPISTEN: 'kpisten',
  HAGELBOSSA: 'hagelbossa',
  MINIGUN: 'minigun',
  GULDARTPUFFRA: 'guldartpuffra',
  KNALLEN: 'knallen',
  LUFTGEVAR: 'luftgevar',
  ALGSTUDSARE: 'algstudsare',
  TYSTA_TORA: 'tysta-tora',
  ENTRAHAKEN: 'entrahaken',
  GRANAT: 'granat',
  FOTANGLAR: 'fotanglar',
} as const;
export type WeaponId = (typeof WeaponId)[keyof typeof WeaponId];
