import { describe, expect, it } from 'vitest';
import { PIZZERIA } from '#world/landmarks';
import {
  ARCADE_FRONT,
  PIZZERIA_DOOR,
  PIZZERIA_ENTRANCE,
  PIZZERIA_FACING_IN,
  PIZZERIA_FRONT_U_M,
  PIZZERIA_SIDE_LIGHTS,
  PIZZERIA_SIZE,
  PIZZERIA_WINDOWS,
  pizzeriaPoint,
  pizzeriaRoom,
  pizzeriaSolids,
  SLOTS_A_FRONT,
  SLOTS_B_FRONT,
} from '#world/pizzeria';
import { inFrame, pointInPolygon, segmentDistance } from '#world/polygon';
import { inRoom, ROOM_WALKER_R_M, ROOM_WALL_M, roomWalls } from '#world/rooms';

// a slope rising 1 m in 100 m to the east: the floor stands over the room's highest corner
const SLOPE = { heightAt: (x: number) => 10 + x / 100 };
const room = pizzeriaRoom(SLOPE);
const { front } = PIZZERIA.masses;

describe('the pizzeria', () => {
  it('is in the low front of Nya Gondola, its front wall in the front to the car park', () => {
    for (const wall of roomWalls(room))
      for (let i = 0; i < wall.length; i += 2) {
        const { u, v } = inFrame(PIZZERIA, wall[i]!, wall[i + 1]!, { u: 0, v: 0 });
        expect(u).toBeGreaterThanOrEqual(front.u0 - 1e-9);
        expect(u).toBeLessThanOrEqual(front.u1);
        expect(v).toBeGreaterThanOrEqual(front.v0);
        expect(v).toBeLessThanOrEqual(front.v1);
      }
    const origin = inFrame(PIZZERIA, room.x, room.z, { u: 0, v: 0 });
    expect(origin.u).toBeCloseTo(PIZZERIA_FRONT_U_M, 6);
    expect(PIZZERIA_FRONT_U_M - ROOM_WALL_M).toBeCloseTo(front.u0, 6); // the wall's outer face is the house's
  });

  it('faces you into the shop, away from its front', () => {
    const at = pizzeriaPoint(1, 1),
      ahead = { x: at.x + Math.sin(PIZZERIA_FACING_IN), z: at.z - Math.cos(PIZZERIA_FACING_IN) },
      { v: v0 } = inFrame(room, at.x, at.z, { u: 0, v: 0 }),
      { v: v1 } = inFrame(room, ahead.x, ahead.z, { u: 0, v: 0 });
    expect(v1 - v0).toBeCloseTo(1, 6);
  });

  it('has its door, side lights and windows in the front wall, none overlapping', () => {
    const holes = [PIZZERIA_DOOR, ...PIZZERIA_SIDE_LIGHTS, ...PIZZERIA_WINDOWS].sort((a, b) => a.fromM - b.fromM);
    for (let i = 1; i < holes.length; i++) expect(holes[i]!.fromM).toBeGreaterThanOrEqual(holes[i - 1]!.toM);
    expect(holes[0]!.fromM).toBeGreaterThanOrEqual(0);
    expect(holes.at(-1)!.toM).toBeLessThanOrEqual(PIZZERIA_SIZE.widthM);
    expect(room.doors).toEqual([{ wall: 'front', fromM: PIZZERIA_DOOR.fromM, toM: PIZZERIA_DOOR.toM }]);
  });

  it('keeps its furniture inside the room, and the spots you stand at clear of it', () => {
    const solids = pizzeriaSolids();
    for (const { p } of solids)
      for (let i = 0; i < p.length; i += 2) expect(inRoom(room, p[i]!, p[i + 1]!, undefined, 1e-6)).toBe(true);
    for (const { u, v } of [SLOTS_A_FRONT, SLOTS_B_FRONT, ARCADE_FRONT, PIZZERIA_ENTRANCE]) {
      const p = pizzeriaPoint(u, v);
      expect(inRoom(room, p.x, p.z)).toBe(true);
      for (const s of solids) {
        expect(pointInPolygon(s.p, p.x, p.z)).toBe(false);
        // room for the widest walker to stand there
        for (let i = 0; i < s.p.length; i += 2) {
          const j = (i + 2) % s.p.length;
          expect(segmentDistance(p.x, p.z, s.p[i]!, s.p[i + 1]!, s.p[j]!, s.p[j + 1]!)).toBeGreaterThan(
            ROOM_WALKER_R_M - 0.05,
          );
        }
      }
    }
  });

  it('leaves the doorway clear for the widest walker, all the way through', () => {
    expect(PIZZERIA_DOOR.toM - PIZZERIA_DOOR.fromM).toBeGreaterThan(2 * ROOM_WALKER_R_M);
    const mid = (PIZZERIA_DOOR.fromM + PIZZERIA_DOOR.toM) / 2;
    // from the doorway in to where the mode stands you, a walker's centre stays its radius off every solid
    for (let v = 0; v <= PIZZERIA_ENTRANCE.v; v += 0.1) {
      const p = pizzeriaPoint(mid, v);
      for (const s of pizzeriaSolids())
        for (let i = 0; i < s.p.length; i += 2) {
          const j = (i + 2) % s.p.length;
          expect(segmentDistance(p.x, p.z, s.p[i]!, s.p[i + 1]!, s.p[j]!, s.p[j + 1]!)).toBeGreaterThan(
            ROOM_WALKER_R_M,
          );
        }
    }
  });
});
