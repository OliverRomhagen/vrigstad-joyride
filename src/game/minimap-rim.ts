// The buttons on the minimap's ring, and where a mark pinned to the map's rim sits so it stays clear of them. Plain data
// and maths: the buttons are drawn by MinimapRimButton.svelte, the marks by the HUD (#game/hud).

/**
 * The places on the minimap's ring a button can sit, as the hour on a clock face it points to (0 at the top, clockwise,
 * in degrees). Each button gets its own, so two never overlap; together they run down the ring's right side as one set,
 * below the top, where the view ahead is, and clear of the street sign and the clock under the ring. The rest of the ring
 * is kept for the buttons the minimap will want (north up). 42° apart: on a phone's smaller ring too, their 44 px touch targets don't overlap.
 */
export const RimSlot = {
  ZOOM_IN: { id: 'zoom-in', deg: 51 }, // + above −, as a zoom's buttons stand
  ZOOM_OUT: { id: 'zoom-out', deg: 93 }, // about three o'clock
  LAYERS: { id: 'layers', deg: 135 }, // half past four
} as const;
export type RimSlot = (typeof RimSlot)[keyof typeof RimSlot];

/** A rim button's size (CSS px, `.rim-button` in MinimapRimButton.svelte) */
export const RIM_BUTTON_PX = 32;
/** How far out past the middle of the ring's border a button's centre sits (CSS px): more over the world than the map */
export const RIM_OUT_PX = 6;
const MARK_GAP_PX = 2; // the gap a pinned mark keeps from a rim button (CSS px)
// how fast a pinned mark may move in or out as its bearing turns (CSS px per degree): the exact pin beside a button
// falls away steeply where the bearing grazes its edge, and would jump a mark going round there
const PIN_EASE_PX_PER_DEG = 0.95;
const END_SOLVE_STEPS = 24; // halvings that find where a button's exact pin gets steeper than that (to well under 0.01°)

// each button's bearing, x right and y up as the page shows the map: worked out once, so placing a mark takes no sines
const RIM_SLOT_BEARINGS = Object.values(RimSlot).map(slot => ({
  sin: Math.sin((slot.deg * Math.PI) / 180),
  cos: Math.cos((slot.deg * Math.PI) / 180),
}));

// where a button's pin starts to ease (radians off its centre; every button is as far out), worked out again only when
// the minimap's size or the mark's changes (a few times a frame at most)
const _easeFor = { ringShare: Number.NaN, r: Number.NaN, ease: Number.NaN, from: 0 };

/**
 * The ring's buttons as the map sees them, in shares of the map's radius: how far out their centres are (RIM_OUT_PX past
 * the middle of the ring's border), and one CSS px. Both depend on how wide the minimap is drawn on the page, which only
 * CSS knows.
 */
export interface RimButtons {
  ringShare: number;
  pxShare: number;
}

/**
 * How far from the minimap's centre a mark pinned at its rim sits, toward (dx, dz) (any units; north is −z, at the top),
 * as a share of the map's radius: `share`, or nearer the centre where that would put it under one of the ring's
 * buttons, so the mark is whole beside it, on the same bearing. `markShare` is the mark's own half size, as a share of
 * the radius too.
 *
 * A mark nearer in than this, on the same bearing, is clear of the buttons too, so the HUD draws a mark at the nearer
 * of its true distance and this. And it changes by at most PIN_EASE_PX_PER_DEG as the bearing turns: where the exact pin
 * would change faster (beside a button's edge), it is nearer in, so a mark going round the map never jumps.
 */
export function rimPinShare(dx: number, dz: number, share: number, markShare: number, buttons: RimButtons): number {
  const len = Math.hypot(dx, dz);
  if (!len) return share;
  const ux = dx / len, // the bearing, x right and y up, as the page shows the map
    uy = -dz / len,
    b = buttons.ringShare,
    r = (RIM_BUTTON_PX / 2 + MARK_GAP_PX) * buttons.pxShare + markShare, // how near a mark's centre comes to a button's
    ease = ((PIN_EASE_PX_PER_DEG * 180) / Math.PI) * buttons.pxShare; // in shares per radian of bearing
  if (_easeFor.ringShare !== b || _easeFor.r !== r || _easeFor.ease !== ease) {
    _easeFor.ringShare = b;
    _easeFor.r = r;
    _easeFor.ease = ease;
    _easeFor.from = easeFrom(b, r, ease);
  }
  let out = share;
  for (const slot of RIM_SLOT_BEARINGS)
    out = Math.min(out, buttonPin(b * slot.sin, b * slot.cos, ux, uy, r, ease, _easeFor.from));
  return out;
}

/**
 * Where the bearing (ux, uy) first comes within `r` of a button centred at (ex, ey), as a share of the
 * radius, eased: the exact distance while it changes slowly with the bearing, then, from `from` radians off the button's
 * centre (`easeFrom`), rising by `ease` per radian of bearing until it is past the mark's pin. So it never jumps, and
 * never lets the mark under the button.
 */
function buttonPin(ex: number, ey: number, ux: number, uy: number, r: number, ease: number, from: number): number {
  const e = Math.hypot(ex, ey);
  if (e <= r) return 0; // the button covers the centre itself (no map this small)
  const off = Math.abs(Math.atan2(ux * ey - uy * ex, ux * ex + uy * ey)); // the angle between the bearing and the button
  return off <= from ? pinExact(off, e, r) : pinExact(from, e, r) + ease * (off - from);
}

// how far off the centre of a button `e` out the exact distance starts to grow faster than `ease` per radian: before
// the bearing stops touching the button (where it grows without bound), found by halving
function easeFrom(e: number, r: number, ease: number): number {
  if (e <= r) return 0;
  let lo = 0,
    hi = Math.asin(r / e);
  for (let i = 0; i < END_SOLVE_STEPS; i++) {
    const mid = (lo + hi) / 2;
    if (endSlope(mid, e, r) < ease) lo = mid;
    else hi = mid;
  }
  return lo;
}

// how far out a bearing `a` radians off the centre of a button `e` out first comes within `r` of it, and how fast that
// grows with `a`, while the bearing still touches the button
function pinExact(a: number, e: number, r: number): number {
  return e * Math.cos(a) - Math.sqrt(Math.max(0, r * r - e * e * Math.sin(a) ** 2));
}

function endSlope(a: number, e: number, r: number): number {
  const s = Math.sin(a);
  return e * s * ((e * Math.cos(a)) / Math.sqrt(Math.max(1e-12, r * r - e * e * s * s)) - 1);
}
