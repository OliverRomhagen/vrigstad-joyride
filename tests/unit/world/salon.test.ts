import { describe, expect, it } from 'vitest';
import { TORGET_9 } from '#world/landmarks';
import { inFrame, pointInPolygon } from '#world/polygon';
import { inRoom, ROOM_WALL_M, roomWalls } from '#world/rooms';
import {
  BARBER_CHAIR,
  CHAIR_BEHIND,
  CHAIR_SIDE,
  CLOSET_FRONT,
  SALON_DOOR,
  SALON_SIZE,
  SALON_WINDOW,
  SEAT_FLOOR_M,
  salonPoint,
  salonRoom,
  salonSolids,
  seatFloorAt,
} from '#world/salon';

// a slope rising 1 m in 100 m to the east: the floor stands over the room's highest corner
const SLOPE = { heightAt: (x: number) => 10 + x / 100 };
const room = salonRoom(SLOPE);
const { beige } = TORGET_9.masses;

describe('the salon', () => {
  it('is in the beige house of Torget 9, its front wall on the house front', () => {
    for (const wall of roomWalls(room))
      for (let i = 0; i < wall.length; i += 2) {
        const { u, v } = inFrame(TORGET_9, wall[i]!, wall[i + 1]!, { u: 0, v: 0 });
        expect(u).toBeGreaterThanOrEqual(beige.u0);
        expect(u).toBeLessThanOrEqual(beige.u1);
        expect(v).toBeGreaterThanOrEqual(beige.v0 - ROOM_WALL_M - 1e-9);
        expect(v).toBeLessThanOrEqual(beige.v1);
      }
    const front = inFrame(TORGET_9, room.x, room.z, { u: 0, v: 0 });
    expect(front.v).toBeCloseTo(beige.v0, 6); // the inner face where the house's own wall is
  });

  it('has its window and door in the front wall, the door past the window', () => {
    expect(SALON_WINDOW.toM).toBeLessThan(SALON_DOOR.fromM);
    expect(SALON_DOOR.toM).toBeLessThan(SALON_SIZE.widthM);
    expect(room.doors).toEqual([{ wall: 'front', fromM: SALON_DOOR.fromM, toM: SALON_DOOR.toM }]);
  });

  it('stands its floor over the highest ground under it', () => {
    const east = salonPoint(SALON_SIZE.widthM, SALON_SIZE.depthM);
    expect(room.floorY).toBeGreaterThan(SLOPE.heightAt(east.x));
    expect(room.floorY - SLOPE.heightAt(east.x)).toBeLessThan(0.1);
  });

  it('keeps its furniture and the spots you stand at inside the room', () => {
    for (const { p } of salonSolids())
      for (let i = 0; i < p.length; i += 2) expect(inRoom(room, p[i]!, p[i + 1]!, undefined, 1e-6)).toBe(true); // against the walls, at most
    for (const { u, v } of [BARBER_CHAIR, CHAIR_SIDE, CHAIR_BEHIND, CLOSET_FRONT]) {
      const p = salonPoint(u, v);
      expect(inRoom(room, p.x, p.z)).toBe(true);
      // and clear of the furniture you walk round
      for (const s of salonSolids()) expect(pointInPolygon(s.p, p.x, p.z)).toBe(false);
    }
  });

  it('stands you on the barber chair seat only on it', () => {
    const chair = salonPoint(BARBER_CHAIR.u, BARBER_CHAIR.v),
      side = salonPoint(CHAIR_SIDE.u, CHAIR_SIDE.v);
    expect(seatFloorAt(room, chair.x, chair.z)).toBe(room.floorY + SEAT_FLOOR_M);
    expect(seatFloorAt(room, side.x, side.z)).toBeNull();
  });
});
