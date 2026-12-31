// The buttons on the minimap's ring, and where a mark pinned to the map's rim sits so it stays clear of them. Plain data
// and maths: the buttons are drawn by MinimapRimSpot.svelte and what it holds, the marks by the HUD (#game/hud).

/**
 * The places on the minimap's ring a control can sit, as the hour on a clock face it points to (0 at the top, clockwise,
 * in degrees), and how long it is (CSS px), lying level on the page: a round button is as long as it is high, the zoom's
 * pill of two is twice that. Each control gets its own, so two never overlap; the rest of the ring is kept for the
 * buttons the minimap will want (north up), clear of the street sign and the clock under the ring.
 */
export const RimSlot = {
  ZOOM: { id: 'zoom', deg: 45, lengthPx: 64 }, // half past one: − and + side by side, as a slider runs
  LAYERS: { id: 'layers', deg: 135, lengthPx: 32 }, // half past four
} as const;
export type RimSlot = (typeof RimSlot)[keyof typeof RimSlot];

/** A rim control's height, across the ring (CSS px, `.rim-button` in MinimapRimButton.svelte and the zoom's pill) */
export const RIM_BUTTON_PX = 32;
const MARK_GAP_PX = 2; // the gap a pinned mark keeps from a rim control (CSS px)
// how fast a pinned mark may move in or out as its bearing turns (CSS px per degree): the exact pin beside a control
// falls away steeply where the bearing grazes its end, and would jump a mark going round there
const PIN_EASE_PX_PER_DEG = 0.95;
const END_SOLVE_STEPS = 24; // halvings that find where an end's exact pin gets steeper than that (to well under 0.01°)

// each control's bearing, x right and y up as the page shows the map, and half its centre line (CSS px), which runs
// level: worked out once, so placing a mark makes no arrays and takes no sines of the controls' bearings
const RIM_SLOT_SHAPES = Object.values(RimSlot).map(slot => ({
  sin: Math.sin((slot.deg * Math.PI) / 180),
  cos: Math.cos((slot.deg * Math.PI) / 180),
  halfPx: (slot.lengthPx - RIM_BUTTON_PX) / 2,
}));

// for each control, what the sizes in `_shapeFor` give, worked out again only when the minimap's size or the mark's
// changes (a few times a frame at most): where each round end's pin starts to ease (radians off the end's centre; a
// round button uses the first), how far out the long side nearer the centre lies, and the bearings (radians off that
// side's normal) between which its pin is exact
const SHAPE_FIELDS = 5;
const END_A = 0,
  END_B = 1,
  SIDE_OUT = 2,
  SIDE_FROM = 3,
  SIDE_TO = 4;
const _shape = new Float64Array(RIM_SLOT_SHAPES.length * SHAPE_FIELDS);
const _shapeFor = { ringShare: Number.NaN, pxShare: Number.NaN, r: Number.NaN };

/**
 * The ring's controls as the map sees them, in shares of the map's radius: how far out their centres are (on the ring's
 * border, just past the map's edge), and one CSS px. Both depend on how wide the minimap is drawn on the page, which only
 * CSS knows.
 */
export interface RimButtons {
  ringShare: number;
  pxShare: number;
}

/**
 * How far from the minimap's centre a mark pinned at its rim sits, toward (dx, dz) (any units; north is −z, at the top),
 * as a share of the map's radius: `share`, or nearer the centre where that would put it under one of the ring's
 * controls, so the mark is whole beside it, on the same bearing. `markShare` is the mark's own half size, as a share of
 * the radius too. Each control is a capsule round its level centre line: a round button is a circle.
 *
 * A mark nearer in than this, on the same bearing, is clear of the controls too, so the HUD draws a mark at the nearer
 * of its true distance and this. And it changes by at most PIN_EASE_PX_PER_DEG as the bearing turns: where the exact pin
 * would change faster (beside a control's end), it is nearer in, so a mark going round the map never jumps.
 */
export function rimPinShare(dx: number, dz: number, share: number, markShare: number, buttons: RimButtons): number {
  const len = Math.hypot(dx, dz);
  if (!len) return share;
  const ux = dx / len, // the bearing, x right and y up, as the page shows the map
    uy = -dz / len,
    b = buttons.ringShare,
    r = (RIM_BUTTON_PX / 2 + MARK_GAP_PX) * buttons.pxShare + markShare, // how near a mark's centre comes to a centre line
    ease = ((PIN_EASE_PX_PER_DEG * 180) / Math.PI) * buttons.pxShare; // in shares per radian of bearing
  if (_shapeFor.ringShare !== b || _shapeFor.pxShare !== buttons.pxShare || _shapeFor.r !== r)
    shapeControls(b, buttons.pxShare, r, ease);
  let out = share;
  for (let i = 0; i < RIM_SLOT_SHAPES.length; i++) {
    const slot = RIM_SLOT_SHAPES[i],
      k = i * SHAPE_FIELDS,
      cx = b * slot.sin, // the control's centre
      cy = b * slot.cos,
      half = slot.halfPx * buttons.pxShare;
    if (half) {
      // its long side nearer the centre: exact where the bearing crosses it gently, eased past that
      const c = _shape[k + SIDE_OUT];
      if (c <= 0) return 0; // the side passes the centre itself (no map this small)
      const up = cy > 0 ? 1 : -1,
        bearing = Math.atan2(up * ux, up * uy),
        at = Math.min(_shape[k + SIDE_TO], Math.max(_shape[k + SIDE_FROM], bearing));
      out = Math.min(out, c / Math.cos(at) + ease * Math.abs(bearing - at));
    }
    // its round ends, or the whole of a round button
    out = Math.min(out, endPin(cx - half, cy, ux, uy, r, ease, _shape[k + END_A]));
    if (half) out = Math.min(out, endPin(cx + half, cy, ux, uy, r, ease, _shape[k + END_B]));
  }
  return out;
}

// fills `_shape` for controls on a ring `b` out, `px` to a CSS px, and marks whose centres keep `r` from their centre
// lines (all shares of the map's radius)
function shapeControls(b: number, px: number, r: number, ease: number) {
  for (let i = 0; i < RIM_SLOT_SHAPES.length; i++) {
    const slot = RIM_SLOT_SHAPES[i],
      k = i * SHAPE_FIELDS,
      cx = b * slot.sin,
      cy = b * slot.cos,
      half = slot.halfPx * px,
      up = cy > 0 ? 1 : -1, // seen with the near side's normal pointing up
      c = up * cy - r,
      x0 = Math.min(up * (cx - half), up * (cx + half)),
      x1 = Math.max(up * (cx - half), up * (cx + half)),
      // the side's pin is c / cos(a) at a radians off its normal, which grows faster than `ease` past `steep`
      steep = Math.asin((Math.sqrt(c * c + 4 * ease * ease) - c) / (2 * ease)),
      from = Math.atan2(x0, c),
      to = Math.atan2(x1, c);
    _shape[k + END_A] = easeFrom(Math.hypot(cx - half, cy), r, ease);
    _shape[k + END_B] = easeFrom(Math.hypot(cx + half, cy), r, ease);
    _shape[k + SIDE_OUT] = c;
    _shape[k + SIDE_FROM] = Math.min(to, Math.max(from, -steep));
    _shape[k + SIDE_TO] = Math.min(to, Math.max(from, steep));
  }
  _shapeFor.ringShare = b;
  _shapeFor.pxShare = px;
  _shapeFor.r = r;
}

/**
 * Where the bearing (ux, uy) first comes within `r` of a control's round end centred at (ex, ey), as a share of the
 * radius, eased: the exact distance while it changes slowly with the bearing, then, from `from` radians off the end's
 * centre (`easeFrom`), rising by `ease` per radian of bearing until it is past the mark's pin. So it never jumps, and
 * never lets the mark under the end.
 */
function endPin(ex: number, ey: number, ux: number, uy: number, r: number, ease: number, from: number): number {
  const e = Math.hypot(ex, ey);
  if (e <= r) return 0; // the end covers the centre itself (no map this small)
  const off = Math.abs(Math.atan2(ux * ey - uy * ex, ux * ex + uy * ey)); // the angle between the bearing and the end
  return off <= from ? endExact(off, e, r) : endExact(from, e, r) + ease * (off - from);
}

// how far off the centre of an end `e` out the exact distance starts to grow faster than `ease` per radian: before the
// bearing stops touching the end (where it grows without bound), found by halving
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

// how far out a bearing `a` radians off the centre of an end `e` out first comes within `r` of it, and how fast that
// grows with `a`, while the bearing still touches the end
function endExact(a: number, e: number, r: number): number {
  return e * Math.cos(a) - Math.sqrt(Math.max(0, r * r - e * e * Math.sin(a) ** 2));
}

function endSlope(a: number, e: number, r: number): number {
  const s = Math.sin(a);
  return e * s * ((e * Math.cos(a)) / Math.sqrt(Math.max(1e-12, r * r - e * e * s * s)) - 1);
}
