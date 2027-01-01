import { describe, expect, it } from 'vitest';
import { RIM_BUTTON_PX, RIM_OUT_PX, type RimButtons, RimSlot, rimPinShare } from '#game/minimap-rim';

// the desktop minimap, 74 px of map radius inside a 3 px ring, and a phone's, 54 px
const DESKTOP: RimButtons = { ringShare: (74 + 1.5 + RIM_OUT_PX) / 74, pxShare: 1 / 74 };
const PHONE: RimButtons = { ringShare: (54 + 1.5 + RIM_OUT_PX) / 54, pxShare: 1 / 54 };
const MARK = 0.09; // a safehouse's half size, as a share of the radius
const GAP_PX = 2; // the gap a mark keeps (minimap-rim.ts)
const TOUCH_TARGET_PX = 44; // the target round each button on a phone (MinimapRimButton.svelte)

// a point far out at `deg` clockwise from north (the top)
function toward(deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a) * 1000, -Math.cos(a) * 1000];
}

// the gap left between a mark pinned at `share` toward `deg` and the round button at `slot`, as a share of the radius
function gap(deg: number, share: number, slot: RimSlot, rim: RimButtons) {
  const a = (deg * Math.PI) / 180,
    b = (slot.deg * Math.PI) / 180;
  // the mark from the button's centre, x right and y up
  const x = share * Math.sin(a) - rim.ringShare * Math.sin(b),
    y = share * Math.cos(a) - rim.ringShare * Math.cos(b);
  return Math.hypot(x, y) - (RIM_BUTTON_PX / 2 + GAP_PX) * rim.pxShare - MARK;
}

describe('rimPinShare', () => {
  it('leaves a mark where no button is at the usual share', () => {
    expect(rimPinShare(...toward(225), 0.88, MARK, DESKTOP)).toBe(0.88); // south-west
    expect(rimPinShare(...toward(270), 0.88, MARK, DESKTOP)).toBe(0.88); // west
  });

  it('pulls a mark under a button in, until it just clears it', () => {
    for (const slot of Object.values(RimSlot)) {
      const share = rimPinShare(...toward(slot.deg), 0.88, MARK, DESKTOP);
      expect(share).toBeLessThan(0.88);
      expect(gap(slot.deg, share, slot, DESKTOP)).toBeCloseTo(0, 6);
    }
  });

  it('keeps every bearing clear of every button, on a desktop and on a phone', () => {
    for (const rim of [DESKTOP, PHONE])
      for (let deg = 0; deg < 360; deg += 0.5) {
        const share = rimPinShare(...toward(deg), 0.88, MARK, rim);
        for (const slot of Object.values(RimSlot)) expect(gap(deg, share, slot, rim)).toBeGreaterThanOrEqual(-1e-9);
      }
  });

  it('keeps every button apart from the next, and on a phone their touch targets too', () => {
    const slots = Object.values(RimSlot);
    for (const rim of [DESKTOP, PHONE])
      for (let i = 1; i < slots.length; i++) {
        const apart = (((slots[i].deg - slots[i - 1].deg) / 2) * Math.PI) / 180,
          centresPx = (2 * rim.ringShare * Math.sin(apart)) / rim.pxShare;
        expect(centresPx).toBeGreaterThanOrEqual(rim === PHONE ? TOUCH_TARGET_PX : RIM_BUTTON_PX + 2);
      }
  });

  // the HUD draws a mark at the nearer of its true share and this, so a mark going round the map at one distance
  // moves no more than this changes from one degree to the next
  it('moves a mark going round near the rim by under a pixel a degree, and keeps it clear', () => {
    for (const rim of [DESKTOP, PHONE])
      for (const share of [0.8, 0.85, 0.88]) {
        let last = Math.min(share, rimPinShare(...toward(-1), 0.88, MARK, rim));
        for (let deg = 0; deg <= 360; deg += 1) {
          const drawn = Math.min(share, rimPinShare(...toward(deg), 0.88, MARK, rim));
          expect(Math.abs(drawn - last) / rim.pxShare).toBeLessThan(1);
          for (const slot of Object.values(RimSlot)) expect(gap(deg, drawn, slot, rim)).toBeGreaterThanOrEqual(-1e-9);
          last = drawn;
        }
      }
  });
});
