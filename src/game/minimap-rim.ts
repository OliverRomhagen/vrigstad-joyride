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

const RIM_SLOTS: readonly RimSlot[] = Object.values(RimSlot);

/** A rim control's height, across the ring (CSS px, `.rim-button` in MinimapRimButton.svelte and the zoom's pill) */
export const RIM_BUTTON_PX = 32;
const MARK_GAP_PX = 2; // the gap a pinned mark keeps from a rim control (CSS px)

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
 */
export function rimPinShare(dx: number, dz: number, share: number, markShare: number, buttons: RimButtons): number {
  const len = Math.hypot(dx, dz);
  if (!len) return share;
  const ux = dx / len, // the bearing, x right and y up, as the page shows the map
    uy = -dz / len,
    b = buttons.ringShare,
    r = (RIM_BUTTON_PX / 2 + MARK_GAP_PX) * buttons.pxShare + markShare; // how near a mark's centre comes to a centre line
  let out = share;
  for (const slot of RIM_SLOTS) {
    const a = (slot.deg * Math.PI) / 180,
      cx = b * Math.sin(a), // the control's centre
      cy = b * Math.cos(a),
      half = ((slot.lengthPx - RIM_BUTTON_PX) / 2) * buttons.pxShare; // half its centre line, which runs along x
    // its long sides, `r` above and below the centre line, where the bearing crosses them within the line's length
    if (half && uy) {
      for (const side of [-r, r]) {
        const t = (cy + side) / uy;
        if (t > 0 && Math.abs(t * ux - cx) <= half) out = Math.min(out, t);
      }
    }
    // its round ends, or the whole of a round button
    for (const end of half ? [-half, half] : [0]) {
      const ex = cx + end,
        proj = ex * ux + cy * uy, // how far along the bearing the end's centre is
        room = r * r - (ex * ex + cy * cy - proj * proj);
      if (proj > 0 && room > 0) out = Math.min(out, Math.max(0, proj - Math.sqrt(room)));
    }
  }
  return out;
}
