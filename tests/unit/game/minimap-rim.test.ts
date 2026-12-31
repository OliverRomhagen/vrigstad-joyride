import { describe, expect, it } from 'vitest';
import { RIM_BUTTON_PX, type RimButtons, RimSlot, rimPinShare } from '#game/minimap-rim';

// the desktop minimap, 74 px of map radius inside a 3 px ring, and a phone's, 54 px
const DESKTOP: RimButtons = { ringShare: (74 + 1.5) / 74, pxShare: 1 / 74 };
const PHONE: RimButtons = { ringShare: (54 + 1.5) / 54, pxShare: 1 / 54 };
const MARK = 0.09; // a safehouse's half size, as a share of the radius
const GAP_PX = 2; // the gap a mark keeps (minimap-rim.ts)

// a point far out at `deg` clockwise from north (the top)
function toward(deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a) * 1000, -Math.cos(a) * 1000];
}

// the gap left between a mark pinned at `share` toward `deg` and the control at `slot` (a capsule round its level centre
// line), as a share of the radius
function gap(deg: number, share: number, slot: RimSlot, rim: RimButtons) {
  const a = (deg * Math.PI) / 180,
    b = (slot.deg * Math.PI) / 180,
    half = ((slot.lengthPx - RIM_BUTTON_PX) / 2) * rim.pxShare;
  // the mark from the control's centre, x right and y up
  const x = share * Math.sin(a) - rim.ringShare * Math.sin(b),
    y = share * Math.cos(a) - rim.ringShare * Math.cos(b),
    onLine = Math.max(-half, Math.min(half, x));
  return Math.hypot(x - onLine, y) - (RIM_BUTTON_PX / 2 + GAP_PX) * rim.pxShare - MARK;
}

describe('rimPinShare', () => {
  it('leaves a mark where no control is at the usual share', () => {
    expect(rimPinShare(...toward(0), 0.88, MARK, DESKTOP)).toBe(0.88); // north
    expect(rimPinShare(...toward(270), 0.88, MARK, DESKTOP)).toBe(0.88); // west
  });

  it('pulls a mark under a control in, until it just clears it', () => {
    for (const slot of Object.values(RimSlot)) {
      const share = rimPinShare(...toward(slot.deg), 0.88, MARK, DESKTOP);
      expect(share).toBeLessThan(0.88);
      expect(gap(slot.deg, share, slot, DESKTOP)).toBeCloseTo(0, 6);
    }
  });

  it('keeps every bearing clear of every control, on a desktop and on a phone', () => {
    for (const rim of [DESKTOP, PHONE])
      for (let deg = 0; deg < 360; deg += 0.5) {
        const share = rimPinShare(...toward(deg), 0.88, MARK, rim);
        for (const slot of Object.values(RimSlot)) expect(gap(deg, share, slot, rim)).toBeGreaterThanOrEqual(-1e-9);
      }
  });

  it('keeps a mark clear of the − end of the level pill, which reaches further into the map than its middle', () => {
    const middle = rimPinShare(...toward(RimSlot.ZOOM.deg), 0.88, MARK, DESKTOP),
      underMinus = rimPinShare(...toward(RimSlot.ZOOM.deg - 15), 0.88, MARK, DESKTOP),
      pastEnds = rimPinShare(...toward(RimSlot.ZOOM.deg + 60), 0.88, MARK, DESKTOP);
    expect(underMinus).toBeLessThan(middle);
    expect(pastEnds).toBe(0.88);
  });

  // the HUD draws a mark at its true share up to what this returns, and there past it, so it slides out to the pin
  // without a jump, and never passes under a control on the way
  it('lets a mark coming out from the centre reach its pin clear of every control, without jumping back', () => {
    for (const rim of [DESKTOP, PHONE])
      for (let deg = 0; deg < 360; deg += 1) {
        const pin = rimPinShare(...toward(deg), 0.88, MARK, rim);
        let last = 0;
        for (let share = 0.3; share <= 1.2; share += 0.01) {
          const drawn = Math.min(share, pin);
          expect(drawn).toBeGreaterThanOrEqual(last);
          for (const slot of Object.values(RimSlot)) expect(gap(deg, drawn, slot, rim)).toBeGreaterThanOrEqual(-1e-9);
          last = drawn;
        }
      }
  });
});
