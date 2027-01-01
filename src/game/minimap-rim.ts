// The buttons on the minimap's ring, and where a mark pinned to the map's rim sits so it stays clear of them. Plain data
// and maths: the buttons are drawn by MinimapRimButton.svelte, the marks by the HUD (#game/hud).

/**
 * The places on the minimap's ring a button can sit, as the hour on a clock face it points to (0 at the top, clockwise,
 * in degrees). As most games' minimaps have them, the zoom's + and − sit as a close pair low on the side that faces the
 * screen's middle, clear of the street sign and the clock under the ring, and the map's own setting (layers) stands
 * apart above them, below the top, where the view ahead is. The rest of the ring is kept for the buttons the minimap
 * will want (north up). A pair's `deg` is its middle, and `side` puts each of its buttons half of ZOOM_PAIR_PX either
 * way along the ring (slotDeg), so they stay as close on a small ring as on a large one.
 */
export const RimSlot = {
  LAYERS: { id: 'layers', deg: 52, side: 0 }, // about two o'clock, apart from the zoom
  ZOOM_IN: { id: 'zoom-in', deg: 125, side: -1 }, // + above −, as a zoom's buttons stand
  ZOOM_OUT: { id: 'zoom-out', deg: 125, side: 1 }, // the pair about four o'clock
} as const;
export type RimSlot = (typeof RimSlot)[keyof typeof RimSlot];

/**
 * How far apart the centres of a pair's two buttons are (CSS px): for a mouse, the knobs 6 px apart; for a finger (a
 * coarse pointer), their 44 px touch targets side by side
 */
export const ZOOM_PAIR_PX = { MOUSE: 30, FINGER: 44 } as const;
/** The pointer for which the ring's buttons are placed for a finger (ZOOM_PAIR_PX.FINGER), in CSS as in code */
export const COARSE_POINTER = '(pointer: coarse)';
/** The ring round the minimap (#mini's border in the game's page, CSS px): the rim's buttons sit on its middle */
export const RING_BORDER_PX = 3;

/** How far the ring's buttons' centres are from the map's middle (CSS px), from the map's own radius inside the ring */
export function ringPxOfMap(mapRadiusPx: number): number {
  return mapRadiusPx + RING_BORDER_PX / 2 + RIM_OUT_PX;
}

/** The same, from the width of the ring's box (the map and its ring, as the buttons are placed in) */
export function ringPxOfBox(boxWidthPx: number): number {
  return ringPxOfMap(boxWidthPx / 2 - RING_BORDER_PX);
}

/**
 * Where `slot`'s button sits on a ring whose buttons' centres are `ringPx` from its middle (CSS px), in degrees: its
 * `deg`, or for one of a pair, turned as far as puts the two ZOOM_PAIR_PX apart
 */
export function slotDeg(slot: RimSlot, ringPx: number, forFinger: boolean): number {
  if (!slot.side) return slot.deg;
  const half = Math.min(1, (forFinger ? ZOOM_PAIR_PX.FINGER : ZOOM_PAIR_PX.MOUSE) / 2 / ringPx);
  return slot.deg + (slot.side * Math.asin(half) * 180) / Math.PI;
}

/** A rim button's size (CSS px, `.rim-button` in MinimapRimButton.svelte) */
export const RIM_BUTTON_PX = 24;
/** How far out past the middle of the ring's border a button's centre sits (CSS px): on it, so the ring runs through the button */
export const RIM_OUT_PX = 0;
const MARK_GAP_PX = 2; // the gap a pinned mark keeps from a rim button (CSS px)
// how fast a pinned mark may move in or out as its bearing turns (CSS px per degree): the exact pin beside a button
// falls away steeply where the bearing grazes its edge, and would jump a mark going round there
const PIN_EASE_PX_PER_DEG = 0.95;
const END_SOLVE_STEPS = 24; // halvings that find where a button's exact pin gets steeper than that (to well under 0.01°)

// each button's bearing, x right and y up as the page shows the map: worked out again only when the ring's size or its
// pointer changes, so placing a mark takes no sines
const _bearingsFor = { ringPx: Number.NaN, forFinger: false, bearings: [] as { sin: number; cos: number }[] };
function bearings(ringPx: number, forFinger: boolean) {
  if (_bearingsFor.ringPx !== ringPx || _bearingsFor.forFinger !== forFinger) {
    _bearingsFor.ringPx = ringPx;
    _bearingsFor.forFinger = forFinger;
    _bearingsFor.bearings = Object.values(RimSlot).map(slot => {
      const a = (slotDeg(slot, ringPx, forFinger) * Math.PI) / 180;
      return { sin: Math.sin(a), cos: Math.cos(a) };
    });
  }
  return _bearingsFor.bearings;
}

// where a button's pin starts to ease (radians off its centre; every button is as far out), worked out again only when
// the minimap's size or the mark's changes (a few times a frame at most)
const _easeFor = { ringShare: Number.NaN, r: Number.NaN, ease: Number.NaN, from: 0 };

/**
 * The ring's buttons as the map sees them, in shares of the map's radius: how far out their centres are (RIM_OUT_PX past
 * the middle of the ring's border), and one CSS px. Both depend on how wide the minimap is drawn on the page, which only
 * CSS knows. And whether they are placed for a finger (COARSE_POINTER), which sets a pair further apart.
 */
export interface RimButtons {
  ringShare: number;
  pxShare: number;
  forFinger: boolean;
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
  for (const slot of bearings(b / buttons.pxShare, buttons.forFinger))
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
