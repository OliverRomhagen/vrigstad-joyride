import { describe, expect, it } from 'vitest';
import { type RimButtons, RimSlot, rimPinShare } from '#game/minimap-rim';

// the desktop minimap: 74 px of map radius inside a 3 px ring, the buttons 16 px round with a 2 px gap
const DESKTOP: RimButtons = { ringShare: (74 + 1.5) / 74, clearShare: 18 / 74 };
const MARK = 0.09; // a safehouse's half size, as a share of the radius

// a point far out at `deg` clockwise from north (the top)
function toward(deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [Math.sin(a) * 1000, -Math.cos(a) * 1000];
}

// the gap left between a mark pinned at `share` toward `deg` and the button at `slot`, as a share of the radius
function gap(deg: number, share: number, slot: RimSlot) {
  const a = (deg * Math.PI) / 180,
    b = (slot.deg * Math.PI) / 180;
  const d = Math.hypot(
    share * Math.sin(a) - DESKTOP.ringShare * Math.sin(b),
    share * Math.cos(a) - DESKTOP.ringShare * Math.cos(b),
  );
  return d - DESKTOP.clearShare - MARK;
}

describe('rimPinShare', () => {
  it('leaves a mark where no button is at the usual share', () => {
    expect(rimPinShare(...toward(0), 0.88, MARK, DESKTOP)).toBe(0.88); // north
    expect(rimPinShare(...toward(270), 0.88, MARK, DESKTOP)).toBe(0.88); // west
  });

  it('pulls a mark under a button in, until it just clears it', () => {
    for (const slot of Object.values(RimSlot)) {
      const share = rimPinShare(...toward(slot.deg), 0.88, MARK, DESKTOP);
      expect(share).toBeLessThan(0.88);
      expect(gap(slot.deg, share, slot)).toBeCloseTo(0, 6);
    }
  });

  it('keeps every bearing clear of every button', () => {
    for (let deg = 0; deg < 360; deg += 1) {
      const share = rimPinShare(...toward(deg), 0.88, MARK, DESKTOP);
      for (const slot of Object.values(RimSlot)) expect(gap(deg, share, slot)).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it('pulls in less at the edge of a button than at its middle', () => {
    const middle = rimPinShare(...toward(RimSlot.ZOOM_OUT.deg), 0.88, MARK, DESKTOP),
      side = rimPinShare(...toward(RimSlot.ZOOM_OUT.deg + 12), 0.88, MARK, DESKTOP);
    expect(side).toBeGreaterThan(middle);
  });
});
