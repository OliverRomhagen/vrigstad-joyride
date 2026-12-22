import { describe, expect, it } from 'vitest';
import {
  blankSnapshot,
  COAST_MS,
  fromCarFrame,
  type Snapshot,
  SnapshotBuffer,
  sentSnapshot,
  toCarFrame,
} from '#game/net/snapshots';

const at = (t: number, over: Partial<Snapshot> = {}): Snapshot => ({ ...blankSnapshot(), t, ...over });
const volvo = { id: 'p3', since: 0, dmg: 0, look: { type: 'volvo', model: null, color: '#b3261e' } } as const;

describe('SnapshotBuffer', () => {
  it('has nothing to show before the first snapshot', () => {
    expect(new SnapshotBuffer().sample(100, blankSnapshot())).toBe(false);
  });

  it('is halfway between two snapshots at the time halfway between them', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot();
    buffer.push(at(1000, { x: 0, z: 10 }));
    buffer.push(at(1100, { x: 4, z: 20 }));
    expect(buffer.sample(1050, out)).toBe(true);
    expect(out.x).toBeCloseTo(2);
    expect(out.z).toBeCloseTo(15);
  });

  it('turns the short way round across north', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot();
    buffer.push(at(0, { h: Math.PI - 0.1 }));
    buffer.push(at(100, { h: -Math.PI + 0.1 }));
    buffer.sample(50, out);
    expect(Math.abs(out.h)).toBeCloseTo(Math.PI);
  });

  it('coasts along the line of travel after the newest snapshot, then stands still', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot();
    buffer.push(at(1000, { v: 10, vh: Math.PI / 2 })); // 10 m/s east
    buffer.sample(1100, out);
    expect(out.x).toBeCloseTo(1);
    expect(out.z).toBeCloseTo(0);
    expect(out.v).toBe(10);
    buffer.sample(1000 + COAST_MS + 5000, out);
    expect(out.x).toBeCloseTo((10 * COAST_MS) / 1000);
    expect(out.v).toBe(0);
  });

  it('holds the first of two snapshots a long gap apart, rather than blending across a suspended page', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot();
    buffer.push(at(1000, { x: 0 }));
    buffer.push(at(2000, { x: 50 })); // a second apart: the sender's page was suspended between them
    buffer.sample(1500, out);
    expect(out.x).toBe(0);
    buffer.sample(2000, out);
    expect(out.x).toBe(50);
  });

  it('drops a snapshot that arrives after a newer one', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot();
    buffer.push(at(200, { x: 2 }));
    buffer.push(at(100, { x: 99 }));
    buffer.sample(150, out);
    expect(out.x).toBe(2);
    expect(buffer.newest).toBe(200);
  });

  it('does not blend a walk into a car: it stays on foot until the snapshot in the car', () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot();
    buffer.push(at(0, { x: 0 }));
    buffer.push(at(100, { x: 6, car: volvo }));
    buffer.sample(50, out);
    expect(out.car).toBeNull();
    expect(out.x).toBe(0);
    buffer.sample(100, out);
    expect(out.car).toEqual(volvo);
    expect(out.x).toBe(6);
  });

  it("blends a rider's place on the car they stay on, and leaves the snapshots it read as they were", () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot(),
      first = at(0, { on: { id: 'p0', x: 0, z: 0, y: 0, h: 0 } });
    buffer.push(first);
    buffer.push(at(100, { on: { id: 'p0', x: 0, z: 2, y: 0, h: 0.4 } }));
    buffer.sample(50, out);
    expect(out.on).toEqual({ id: 'p0', x: 0, z: 1, y: 0, h: 0.2 });
    expect(first.on).toEqual({ id: 'p0', x: 0, z: 0, y: 0, h: 0 });
  });

  it("keeps the first car's place when a rider steps onto another", () => {
    const buffer = new SnapshotBuffer(),
      out = blankSnapshot();
    buffer.push(at(0, { on: { id: 'p0', x: 0, z: 1, y: 0, h: 0 } }));
    buffer.push(at(100, { on: { id: 'p1', x: 0, z: 5, y: 0, h: 0 } }));
    buffer.sample(50, out);
    expect(out.on).toEqual({ id: 'p0', x: 0, z: 1, y: 0, h: 0 });
    buffer.sample(100, out);
    expect(out.on?.id).toBe('p1');
  });
});

describe('a place on a car', () => {
  it("measures it in the car's frame: right of it and ahead of it", () => {
    const east = { x: 10, z: 5, h: Math.PI / 2 }; // nose to +x, right to +z
    const ahead = toCarFrame({ x: 12, z: 5, h: Math.PI / 2 }, east, 'p0', 0);
    expect(ahead.x).toBeCloseTo(0);
    expect(ahead.z).toBeCloseTo(2);
    expect(ahead.h).toBeCloseTo(0);
    const right = toCarFrame({ x: 10, z: 6, h: 0 }, east, 'p0', 0.5);
    expect(right.x).toBeCloseTo(1);
    expect(right.z).toBeCloseTo(0);
    expect(right.y).toBe(0.5);
    expect(right.h).toBeCloseTo(-Math.PI / 2);
  });

  it('puts the player back where they were on the car, and moves them with it', () => {
    const car = { x: -3, z: 7, h: 1.1 },
      on = toCarFrame({ x: -1, z: 8.5, h: 2 }, car, 'p0', 0),
      out = blankSnapshot();
    fromCarFrame(on, car, out);
    expect(out.x).toBeCloseTo(-1);
    expect(out.z).toBeCloseTo(8.5);
    expect(out.h).toBeCloseTo(2);
    fromCarFrame(on, { ...car, x: car.x + 4 }, out); // the car drove 4 m east
    expect(out.x).toBeCloseTo(3);
    expect(out.z).toBeCloseTo(8.5);
  });
});

describe('a snapshot as sent', () => {
  it('rounds the copy to the centimetre and the milliradian, and leaves the snapshot as it was', () => {
    const s = at(1234.5678, {
        x: -312.45678912345,
        z: 87.6543219876,
        h: 2.468013579,
        vh: -1.29876543,
        v: 13.3333333,
        y: 0.987654,
        phase: 41.123456,
        on: { id: 'p0', x: 0.333333, z: -1.666666, y: 0.25, h: 3.01234567 },
      }),
      was = structuredClone(s);
    expect(sentSnapshot(s)).toEqual({
      ...s,
      t: 1235,
      x: -312.46,
      z: 87.65,
      h: 2.468,
      vh: -1.299,
      v: 13.33,
      y: 0.99,
      phase: 41.123,
      on: { id: 'p0', x: 0.33, z: -1.67, y: 0.25, h: 3.012 },
    });
    expect(s).toEqual(was);
  });
});
