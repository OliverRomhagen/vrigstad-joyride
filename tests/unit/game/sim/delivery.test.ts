import { describe, expect, it } from 'vitest';
import {
  BREAK_MS,
  DeliveryEvent,
  type DeliveryRound,
  type DeliveryWorld,
  dropSurfaceY,
  GRAB_HOLD_S,
  HANG_M,
  KIOSK_ROUND,
  newDeliveryState,
  type ParcelCarrier,
  stepDelivery,
} from '#game/sim/delivery';

const DT = 1 / 60;
// flat ground at 0, with a roof 3 m up over x > 100
const world: DeliveryWorld = { groundAt: () => 0, roofAbove: x => (x > 100 ? 3 : -Infinity) };
// the parcel at the origin; a table 20 m east, and a roof drop 110 m east
const round: DeliveryRound = {
  id: 'test-round',
  name: 'Test',
  pickup: { x: 0, z: 0 },
  parTimeS: 60,
  drops: [
    { x: 20, z: 0, radiusM: 1, upM: 0.8, parcel: 'Korv', to: 'the table' },
    { x: 110, z: 0, radiusM: 1.5, parcel: 'Paket', to: 'the roof' },
  ],
};
// a helicopter hovering with its parcel's bottom `over` m over the ground at (x, z), sinking at `sink` m/s
const heli = (x: number, z: number, over: number, sink = 0): ParcelCarrier => ({
  x,
  y: over + HANG_M,
  z,
  vx: 0,
  vy: -sink,
  vz: 0,
});
// steps `s` with the helicopter at `c` for `seconds`, collecting every event that isn't NONE
function hold(s: ReturnType<typeof newDeliveryState>, c: ParcelCarrier, seconds: number) {
  const events: DeliveryEvent[] = [];
  for (let t = 0; t < seconds; t += DT) {
    const e = stepDelivery(s, round, c, world, DT);
    if (e !== DeliveryEvent.NONE) events.push(e);
  }
  return events;
}

describe('a delivery round', () => {
  it('takes the parcel after a moment hovering low and slow over it, and starts the clock then', () => {
    const s = newDeliveryState();
    expect(hold(s, heli(0, 0, 0.5), GRAB_HOLD_S / 2)).toEqual([]);
    expect(s.carrying).toBe(false);
    expect(hold(s, heli(0, 0, 0.5), GRAB_HOLD_S)).toEqual([DeliveryEvent.STARTED]);
    expect(s.carrying).toBe(true);
    expect(s.clockS).toBeLessThan(GRAB_HOLD_S); // only the steps after it was taken
  });

  it("doesn't take it from too high, or flying past", () => {
    const s = newDeliveryState();
    expect(hold(s, heli(0, 0, 3), 1)).toEqual([]);
    expect(hold(s, { ...heli(0, 0, 0.5), vx: 4 }, 1)).toEqual([]);
    expect(s.carrying).toBe(false);
  });

  it('delivers on the mark, set down gently on the table, and finishes on the last, keeping the best', () => {
    const s = newDeliveryState();
    hold(s, heli(0, 0, 0.5), 1);
    expect(hold(s, heli(20, 0.5, 0.8, 0.5), DT)).toEqual([DeliveryEvent.DELIVERED]);
    expect(s.next).toBe(1);
    expect(s.carrying).toBe(false);
    hold(s, heli(0, 0, 0.5), 1);
    expect(hold(s, heli(110, 0, 3, 0.3), DT)).toEqual([DeliveryEvent.FINISHED]);
    expect(s.finished).toBe(true);
    expect(s.bestS).toBe(s.clockS);
  });

  it('breaks a parcel dropped hard, which waits at the start again', () => {
    const s = newDeliveryState();
    hold(s, heli(0, 0, 0.5), 1);
    expect(hold(s, heli(20, 0, 0.8, BREAK_MS + 0.5), DT)).toEqual([DeliveryEvent.BROKE]);
    expect(s.broken).toBe(1);
    expect(s.carrying).toBe(false);
    expect(s.next).toBe(0);
  });

  it('carries on when the parcel rests on the ground off the mark', () => {
    const s = newDeliveryState();
    hold(s, heli(0, 0, 0.5), 1);
    expect(hold(s, heli(10, 0, 0, 0.2), 0.5)).toEqual([]);
    expect(s.carrying).toBe(true);
  });

  it('delivers nothing flown in from beside the table, under its top', () => {
    const s = newDeliveryState();
    hold(s, heli(0, 0, 0.5), 1);
    // over the mark, its bottom a hand under the table's 0.8 m top: on it, just set down
    expect(hold(s, heli(20, 0, 0.75, 0.2), DT)).toEqual([DeliveryEvent.DELIVERED]);
    const low = newDeliveryState();
    hold(low, heli(0, 0, 0.5), 1);
    // its bottom 0.4 m up, well under the top: not on the table, and resting nowhere
    expect(hold(low, heli(20, 0, 0.4, 0.2), 0.5)).toEqual([]);
    expect(low.carrying).toBe(true);
    expect(low.next).toBe(0);
  });

  it("sets a table's parcel on the table even under a roof", () => {
    const covered = { x: 120, z: 0, radiusM: 1, upM: 1.1, parcel: 'Lott', to: 'the counter' };
    expect(dropSurfaceY(covered, world)).toBe(1.1);
    expect(dropSurfaceY(round.drops[1]!, world)).toBe(3);
  });

  it("has Lillebror's round start by his stand, each drop in reach of the helicopter's signal", () => {
    for (const d of KIOSK_ROUND.drops)
      expect(Math.hypot(d.x - KIOSK_ROUND.pickup.x, d.z - KIOSK_ROUND.pickup.z)).toBeLessThan(110);
  });
});
