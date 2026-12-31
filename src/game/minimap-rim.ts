// The buttons on the minimap's ring, and where a mark pinned to the map's rim sits so it stays clear of them. Plain data
// and maths: the buttons are drawn by MinimapRimButton.svelte, the marks by the HUD (#game/hud).

/**
 * The places on the minimap's ring a button can sit, as the hour on a clock face it points to (0 at the top, clockwise,
 * in degrees): each button gets its own, so two never overlap. Zoom in and out sit above the layers list; the rest of the ring is
 * kept for the buttons the minimap will want (north up), clear of the street sign and the clock under the ring.
 */
export const RimSlot = {
  ZOOM_IN: { id: 'zoom-in', deg: 42 }, // about half past one; 46° or so apart, so a phone's 44 px targets don't overlap
  ZOOM_OUT: { id: 'zoom-out', deg: 88 }, // three
  LAYERS: { id: 'layers', deg: 135 }, // half past four
} as const;
export type RimSlot = (typeof RimSlot)[keyof typeof RimSlot];

const RIM_SLOTS: readonly RimSlot[] = Object.values(RimSlot);

/** half a rim button's 32 px (CSS px, `.rim-button` in MinimapRimButton.svelte), and the gap a pinned mark keeps from it */
export const RIM_BUTTON_CLEAR_PX = 16 + 2;

/**
 * The ring's buttons as the map sees them, in shares of the map's radius: how far out their centres are (on the ring's
 * border, just past the map's edge) and how far round them a pinned mark's centre keeps away (the button's radius and
 * its gap). Both depend on how wide the minimap is drawn on the page, which only CSS knows.
 */
export interface RimButtons {
  ringShare: number;
  clearShare: number;
}

/**
 * How far from the minimap's centre a mark pinned at its rim sits, toward (dx, dz) (any units; north is −z, at the top),
 * as a share of the map's radius: `share`, or nearer the centre where that would put it under one of the ring's
 * buttons, so the mark is whole beside it. `markShare` is the mark's own half size, as a share of the radius too.
 */
export function rimPinShare(dx: number, dz: number, share: number, markShare: number, buttons: RimButtons): number {
  const bearing = Math.atan2(dx, -dz), // clockwise from the top, as the slots' degrees
    b = buttons.ringShare,
    r = buttons.clearShare + markShare;
  let out = share;
  for (const slot of RIM_SLOTS) {
    const off = bearing - (slot.deg * Math.PI) / 180,
      along = b * Math.cos(off),
      across = b * Math.sin(off),
      room = r * r - across * across;
    if (along <= 0 || room <= 0) continue; // the button is behind the centre, or the bearing passes wide of it
    // the nearest point on the bearing that is r from the button's centre: inside it, the mark would touch the button
    out = Math.min(out, Math.max(0, along - Math.sqrt(room)));
  }
  return out;
}
