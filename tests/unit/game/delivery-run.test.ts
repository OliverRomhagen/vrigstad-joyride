import { describe, expect, it } from 'vitest';
import { DeliveryRun, deliveryRecordId, RoundEvent } from '#game/delivery-run';
import type { MacroStorage } from '#game/macros';
import { RECORDS_KEY, RecordOrder, RecordsStore } from '#game/records-store';
import { type DeliveryRound, type DeliveryWorld, HANG_M, type ParcelCarrier } from '#game/sim/delivery';

const DT = 1 / 60;
// flat ground, no roofs
const world: DeliveryWorld = { groundAt: () => 0, roofAbove: () => -Infinity };
// the parcel at the origin, one table 20 m east
const round: DeliveryRound = {
  id: 'test-round',
  name: 'Test',
  pickup: { x: 0, z: 0 },
  parTimeS: 60,
  drops: [{ x: 20, z: 0, radiusM: 1, upM: 0.8, to: 'the table' }],
};

/** An in-memory stand-in for localStorage. */
function memory(): MacroStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

// a round with the helicopter whole and in hand while `carrier.on`, every event it hears caught in `heard`
function setup(storage = memory()) {
  const at: ParcelCarrier = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 },
    carrier = { on: true, at, pick: 0 },
    heard: RoundEvent[] = [],
    records = new RecordsStore(() => storage),
    run = new DeliveryRun({ carrier, world, records, heard: e => heard.push(e) }, round);
  // hovers with the parcel's bottom `over` m over the ground at (x, z), sinking at `sink` m/s, for `seconds`
  const hover = (x: number, z: number, over: number, seconds: number, sink = 0) => {
    Object.assign(at, { x, y: over + HANG_M, z, vx: 0, vy: -sink, vz: 0 });
    for (let t = 0; t < seconds; t += DT) run.step(DT);
  };
  return { run, carrier, heard, hover, storage };
}

describe('a delivery round run', () => {
  it('ends, and says so, when the carrier goes off with the parcel taken', () => {
    const { run, carrier, heard, hover } = setup();
    hover(0, 0, 0.5, 1);
    expect(heard).toEqual([RoundEvent.STARTED]);
    expect(run.flying).toBe(true);
    carrier.on = false; // a crash, or the remote put down
    run.step(DT);
    expect(run.flying).toBe(false);
    expect(heard).toEqual([RoundEvent.STARTED, RoundEvent.ENDED]);
    expect(run.state.carrying).toBe(false);
  });

  it('starts fresh when the challenge is picked again mid-round', () => {
    const { run, carrier, heard, hover } = setup();
    hover(0, 0, 0.5, 1);
    expect(run.state.carrying).toBe(true);
    carrier.pick++;
    run.step(DT);
    expect(heard).toEqual([RoundEvent.STARTED, RoundEvent.ENDED]);
    expect(run.flying).toBe(true); // on again, for the new pick
    expect(run.state).toMatchObject({ started: false, carrying: false, next: 0, clockS: 0 });
  });

  it('shows the room’s best once in a room, and your own again when you leave it, as a course does', () => {
    const records = new RecordsStore(() => memory()),
      carrier = { on: false, at: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 } },
      run = new DeliveryRun({ carrier, world, records }, round),
      id = deliveryRecordId(round);
    records.offer(id, 60, RecordOrder.LOWER);
    run.step(DT);
    expect(run.state.bestS).toBe(60);
    records.others = { changes: 0, entries: (of: string) => (of === id ? [{ value: 50, who: 'Ada' }] : []) };
    run.step(DT);
    expect(run.state.bestS).toBe(50);
    records.others = null;
    run.step(DT);
    expect(run.state.bestS).toBe(60);
  });

  it('offers a finished round to the records, past a saved best no round could fly', () => {
    const storage = memory();
    // 1 s, under a fifth of the 60 s par: edited into the save
    storage.setItem(RECORDS_KEY, JSON.stringify({ v: 1, records: { [deliveryRecordId(round)]: 1 } }));
    const { run, heard, hover } = setup(storage);
    expect(run.state.bestS).toBeNull();
    hover(0, 0, 0.5, 1);
    hover(20, 0.5, 0.8, DT, 0.5);
    expect(heard).toEqual([RoundEvent.STARTED, RoundEvent.FINISHED]);
    expect(run.result).toMatchObject({ isRecord: true, bestBeforeS: null, broken: 0, parS: 60, kept: true });
    expect(run.result?.bestS).toBe(run.result?.totalS);
    expect(new RecordsStore(() => storage).best(deliveryRecordId(round))).toBe(run.result?.totalS);
  });
});
