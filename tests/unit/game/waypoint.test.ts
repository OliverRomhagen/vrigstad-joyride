import { describe, expect, it } from 'vitest';
import { Commands, REFUSAL } from '#game/commands';
import { ARRIVE_M, minimapOffset, registerWaypointCommand, Waypoint } from '#game/waypoint';
import type { WorldBounds } from '#world/data';

const BOUNDS: WorldBounds = [-1100, -1100, 1500, 1100];

describe('Waypoint', () => {
  it('starts with none, sets a spot, and clears it', () => {
    const w = new Waypoint(BOUNDS);
    expect(w.current).toBeNull();
    w.set(120, -40);
    expect(w.current).toEqual({ x: 120, z: -40 });
    w.clear();
    expect(w.current).toBeNull();
  });

  it('keeps a point in the east of the world where it is', () => {
    const w = new Waypoint(BOUNDS);
    w.set(1400, 50);
    expect(w.current).toEqual({ x: 1400, z: 50 });
  });

  it('keeps a spot inside the world, so it cannot point off the map', () => {
    const w = new Waypoint(BOUNDS);
    w.set(5000, -5000);
    expect(w.current).toEqual({ x: 1500, z: -1100 });
  });
});

describe('Waypoint arrival', () => {
  it('stays set while the player is further than ARRIVE_M', () => {
    const w = new Waypoint(BOUNDS);
    w.set(100, 100);
    expect(w.arrive(100 + ARRIVE_M + 1, 100)).toBe(false);
    expect(w.current).toEqual({ x: 100, z: 100 });
  });

  it('clears once, within ARRIVE_M, and counts it as a change', () => {
    const w = new Waypoint(BOUNDS);
    w.set(100, 100);
    w.arrive(100 + ARRIVE_M + 1, 100);
    const v = w.version;
    expect(w.arrive(100 + ARRIVE_M, 100)).toBe(true);
    expect(w.current).toBeNull();
    expect(w.version).toBe(v + 1);
    expect(w.arrive(100, 100)).toBe(false);
  });

  it('keeps a spot set right beside you until you have been away from it', () => {
    const w = new Waypoint(BOUNDS);
    w.set(100, 100);
    expect(w.arrive(103, 100)).toBe(false);
    expect(w.current).toEqual({ x: 100, z: 100 });
    expect(w.arrive(100 + ARRIVE_M + 1, 100)).toBe(false);
    expect(w.arrive(103, 100)).toBe(true);
  });

  it('waits again for each new spot', () => {
    const w = new Waypoint(BOUNDS);
    w.set(100, 100);
    w.arrive(200, 100);
    w.set(200, 100);
    expect(w.arrive(200, 100)).toBe(false);
  });
});

describe('the waypoint command', () => {
  const setup = () => {
    const commands = new Commands(),
      w = new Waypoint(BOUNDS);
    registerWaypointCommand(commands, w);
    return { commands, w };
  };

  it('sets the waypoint and says where, inside the world', () => {
    const { commands, w } = setup();
    expect(commands.execute('waypoint 25 -43')).toEqual({ ok: true, text: 'Waypoint set at 25, -43.' });
    expect(w.current).toEqual({ x: 25, z: -43 });
    expect(commands.run('waypoint 5000 0')).toBe('Waypoint set at 1500, 0.');
  });

  it('needs both numbers', () => {
    const { commands, w } = setup();
    expect(commands.execute('waypoint 25')).toMatchObject({ ok: false, code: REFUSAL.USAGE });
    expect(w.current).toBeNull();
  });
});

describe('minimapOffset', () => {
  it('leaves a point inside the edge where it is', () => {
    // range 210 m, edge 0.88 × 210 = 184.8 m; a point 100 m east stays put
    expect(minimapOffset(100, 0, 210)).toEqual({ dx: 100, dz: 0, onRim: false });
  });

  it('pins a point past the edge to the rim, in the same direction', () => {
    // 300 m east: pinned to 184.8 m east
    const o = minimapOffset(300, 0, 210);
    expect(o.onRim).toBe(true);
    expect(o.dx).toBeCloseTo(184.8);
    expect(o.dz).toBeCloseTo(0);
  });

  it('keeps the bearing when it pins a diagonal point', () => {
    const o = minimapOffset(300, 400, 210);
    expect(Math.hypot(o.dx, o.dz)).toBeCloseTo(184.8);
    expect(o.dx / o.dz).toBeCloseTo(300 / 400);
  });
});
