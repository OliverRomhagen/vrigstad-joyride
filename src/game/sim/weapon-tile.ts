// The tile a weapon's picture sits on in the HUD (the weapon plate and the wheel): its maker's colour as a gentle
// gradient, muted, so the gun's own paint stands out on it. The picture itself is drawn in render/weapon-icons.ts; the
// HUD draws the same tile while it waits for one, and for Hands. Plain data: the colours are CSS colours, used as written
// (sRGB), never through col().
import { GunBody, type GunBuild } from './gun-builds';
import { SHOVEL } from './shovel';

/**
 * A tile's look: its colour at the top and at the bottom, a stripe along its bottom edge (EPA-gänget's green), if any,
 * and the colour of an icon drawn on it while there is no picture.
 */
export interface WeaponTile {
  readonly top: string;
  readonly bottom: string;
  readonly stripe: string | null;
  readonly mark: string;
}

const CREAM_MARK = '#f4ecd8',
  INK_MARK = '#2a2620'; // on paper

/** The tile's side in CSS pixels, on the weapon plate and in the wheel alike. */
export const WEAPON_TILE_PX = 40;
/** The die-cut sticker edge round the gun's outline, in CSS pixels at WEAPON_TILE_PX. */
export const WEAPON_OUTLINE_PX = 1.5;
/** The sticker edge's colour: a warm cream, a sticker's paper. */
export const WEAPON_OUTLINE_COLOUR = CREAM_MARK;
/** The stripe's height along the bottom edge, in CSS pixels. */
export const WEAPON_STRIPE_PX = 2;

const tile = (top: string, bottom: string, stripe: string | null = null, mark = CREAM_MARK): WeaponTile => ({
  top,
  bottom,
  stripe,
  mark,
});

/** Each maker's tile, by the body their guns are built on (gun-builds.ts): the carbine's is Förrådet's. */
const TILE_BY_BODY: Record<GunBody, WeaponTile> = {
  [GunBody.KIOSKEN]: tile('#a8342a', '#7e221b'),
  [GunBody.SKROTEN]: tile('#b05a30', '#7f3a1c'),
  [GunBody.JAKTLAGET]: tile('#3e5e3b', '#273d26'),
  [GunBody.SMEDJAN]: tile('#3a3c3e', '#232526'),
  [GunBody.FORRADET]: tile('#5c6340', '#3c4128'),
  [GunBody.KARBIN]: tile('#5c6340', '#3c4128'),
  [GunBody.EPA]: tile('#26292c', '#17191b', '#3fd14a'),
};
/** a legendary's (gold leaf), whoever made it */
export const LEGENDARY_TILE = tile('#e2b640', '#a87c1c', null, INK_MARK);
/** Hands, and a weapon with no build to tell its maker: neutral paper */
export const PAPER_TILE = tile('#d8cfbd', '#d8cfbd', null, INK_MARK);

/** The tile for `item` built as `build`: its maker's, gold leaf for a legendary, Smedjan's for the shovel, else paper. */
export function tileOf(item: string | null, build: GunBuild | undefined): WeaponTile {
  if (build) return build.gold ? LEGENDARY_TILE : TILE_BY_BODY[build.body];
  if (item === SHOVEL.id) return TILE_BY_BODY[GunBody.SMEDJAN];
  return PAPER_TILE;
}

/** A weapon as its tile shows it: its picture, the tile and the icon on it while there is no picture. */
export interface TileLook<Icon> {
  readonly picture: string | null;
  readonly tile: WeaponTile;
  readonly icon: Icon;
}

/**
 * What a weapon's tile shows: its picture once drawn; `icon` on its maker's tile while it is drawn; and once there is
 * none to come (no model, the drawing failed, no WebGL), `unknown` on paper, so a missing picture reads as missing
 * rather than as an empty tile.
 */
export function tileLook<Icon>(
  picture: string | null,
  isMissing: boolean,
  tile: WeaponTile,
  icon: Icon,
  unknown: Icon,
): TileLook<Icon> {
  if (picture !== null) return { picture, tile, icon };
  return isMissing ? { picture: null, tile: PAPER_TILE, icon: unknown } : { picture: null, tile, icon };
}

/**
 * The CSS background that draws `t`: its gradient, with its stripe along the bottom edge. The picture paints the same
 * (render/weapon-icons.ts), so the tile doesn't change as the picture comes in.
 */
export function tileBackground(t: WeaponTile): string {
  const stripe = t.stripe
    ? `linear-gradient(to top, ${t.stripe} ${WEAPON_STRIPE_PX}px, transparent ${WEAPON_STRIPE_PX}px), `
    : '';
  return `${stripe}linear-gradient(${t.top}, ${t.bottom})`;
}
