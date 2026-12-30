import { describe, expect, it } from 'vitest';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind } from '#world/data';
import {
  clampIntoRoom,
  inRoom,
  openRoom,
  ROOM_WALL_M,
  type Room,
  RoomWall,
  roomAt,
  roomFloorAt,
  roomOpenings,
  roomWalls,
} from '#world/rooms';
import { makeWorld } from './fixture';

// a room 10 m wide (east) and 6 m deep (south) from (0, 0), unturned, 2.8 m high on a floor at 3 m, with a door from
// 4 to 5.2 m along its front (north) wall
const ROOM: Room = {
  x: 0,
  z: 0,
  angle: 0,
  widthM: 10,
  depthM: 6,
  floorY: 3,
  ceilingM: 2.8,
  doors: [{ wall: RoomWall.FRONT, fromM: 4, toM: 5.2 }],
};
// a long house the room is one end of: its north wall is the room's front wall's outer face, and it runs on 20 m east
const HOUSE = [-ROOM_WALL_M, -ROOM_WALL_M, 30, -ROOM_WALL_M, 30, 6 + ROOM_WALL_M, -ROOM_WALL_M, 6 + ROOM_WALL_M];
const R = 0.5; // the player's radius against walls (player.ts WALL_R_M)

function houseWithRoom(room = ROOM) {
  const index = new BuildingIndex(makeWorld({ b: [{ p: HOUSE, h: 8, k: BuildingKind.OTHER }] }));
  openRoom(index, room);
  return index;
}

/** walks a circle from `from` to `to` in small steps, colliding after each, as the loop does; where it ends up */
function walk(index: BuildingIndex, from: { x: number; z: number }, to: { x: number; z: number }) {
  const o = { ...from },
    steps = 400;
  for (let i = 1; i <= steps; i++) {
    o.x += (to.x - from.x) / steps;
    o.z += (to.z - from.z) / steps;
    index.collide(o, R);
  }
  return o;
}

describe('inRoom and roomAt', () => {
  it('finds a point in the box, and none outside it', () => {
    expect(inRoom(ROOM, 5, 3)).toBe(true);
    expect(inRoom(ROOM, 11, 3)).toBe(false);
    expect(inRoom(ROOM, 5, -0.1)).toBe(false);
    expect(roomAt([ROOM], 5, 3)).toBe(ROOM);
    expect(roomAt([ROOM], 50, 3)).toBeNull();
    expect(roomAt([], 5, 3)).toBeNull();
  });

  it('counts only what is under the ceiling, given a height', () => {
    expect(inRoom(ROOM, 5, 3, 3)).toBe(true);
    expect(inRoom(ROOM, 5, 3, 5.7)).toBe(true);
    expect(inRoom(ROOM, 5, 3, 5.8)).toBe(false); // up on the roof over it
  });

  it('turns with its frame', () => {
    const turned = { ...ROOM, angle: Math.PI / 2 }; // u runs south, v west
    expect(inRoom(turned, -3, 5)).toBe(true);
    expect(inRoom(turned, 3, 5)).toBe(false);
  });
});

describe('roomFloorAt', () => {
  it('gives the floor in the room and nothing outside it', () => {
    expect(roomFloorAt([ROOM], 5, 3)).toBe(3);
    expect(roomFloorAt([ROOM], 15, 3)).toBeNull();
  });
});

describe('roomWalls', () => {
  it('gives four walls, the front cut in two at its door', () => {
    expect(roomWalls(ROOM)).toHaveLength(5);
    expect(roomWalls({ ...ROOM, doors: [] })).toHaveLength(4);
  });

  it('gives an opening for the box and one for each door', () => {
    expect(roomOpenings(ROOM)).toHaveLength(2);
  });
});

describe('openRoom', () => {
  it('lets you walk in through the door', () => {
    const o = walk(houseWithRoom(), { x: 4.6, z: -3 }, { x: 4.6, z: 3 });
    expect(o.x).toBeCloseTo(4.6);
    expect(o.z).toBeCloseTo(3);
  });

  it('keeps you out through a wall', () => {
    const o = walk(houseWithRoom(), { x: 2, z: -3 }, { x: 2, z: 3 });
    expect(o.z).toBeLessThan(-ROOM_WALL_M);
  });

  it('keeps the rest of the house solid, from outside and from the room', () => {
    const outside = walk(houseWithRoom(), { x: 20, z: -3 }, { x: 20, z: 3 }),
      fromRoom = walk(houseWithRoom(), { x: 5, z: 3 }, { x: 15, z: 3 });
    expect(outside.z).toBeLessThan(-ROOM_WALL_M);
    expect(fromRoom.x).toBeLessThanOrEqual(10 - R + 1e-6);
  });

  it('stands you anywhere in the room, clear of its walls', () => {
    const index = houseWithRoom(),
      o = { x: 7, z: 2 };
    expect(index.collide(o, R)).toBe(false);
    expect(o).toEqual({ x: 7, z: 2 });
  });

  it('leaves a house with no room in it alone', () => {
    const index = new BuildingIndex(makeWorld({ b: [{ p: HOUSE, h: 8, k: BuildingKind.OTHER }] }));
    openRoom(index, { ...ROOM, x: 100, z: 100 });
    const o = walk(index, { x: 4.6, z: -3 }, { x: 4.6, z: 3 });
    expect(o.z).toBeLessThan(-ROOM_WALL_M);
  });
});

describe('clampIntoRoom', () => {
  it('leaves a point well inside alone', () => {
    const p = { x: 5, y: 4.5, z: 3 };
    expect(clampIntoRoom(ROOM, p, 0.4)).toBe(false);
    expect(p).toEqual({ x: 5, y: 4.5, z: 3 });
  });

  it('pulls a point behind a wall and over the ceiling back inside, the margin from each', () => {
    const p = { x: -2, y: 9, z: 3 };
    expect(clampIntoRoom(ROOM, p, 0.4)).toBe(true);
    expect(p.x).toBeCloseTo(0.4);
    expect(p.y).toBeCloseTo(3 + 2.8 - 0.4);
    expect(p.z).toBeCloseTo(3);
  });

  it('clamps in the turned frame', () => {
    const turned = { ...ROOM, angle: Math.PI / 2 },
      p = { x: -3, y: 4, z: 20 }; // past the far end of u, which runs south
    clampIntoRoom(turned, p, 0.4);
    expect(p.x).toBeCloseTo(-3);
    expect(p.z).toBeCloseTo(9.6);
  });

  it('keeps a point in the middle of a box narrower than both margins', () => {
    const p = { x: 5, y: 4, z: 0.1 };
    clampIntoRoom({ ...ROOM, depthM: 0.6 }, p, 0.4);
    expect(p.z).toBeCloseTo(0.3);
  });
});
