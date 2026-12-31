import { describe, expect, it } from 'vitest';
import { PEDESTRIAN_WALL_R_M } from '#game/pedestrians';
import { WALL_R_M } from '#game/player';
import { BuildingIndex } from '#world/buildings';
import { BuildingKind } from '#world/data';
import {
  clampIntoRoom,
  depthInRoom,
  inRoom,
  openRoom,
  ROOM_OUTLINE_MAX_M,
  ROOM_WALKER_R_M,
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

// the same house, its north outline lying as far out from the room's front wall's inner face as a room allows
const OUT = ROOM_OUTLINE_MAX_M;
const WIDE_HOUSE = [-ROOM_WALL_M, -OUT, 30, -OUT, 30, 6 + ROOM_WALL_M, -ROOM_WALL_M, 6 + ROOM_WALL_M];

function houseWithRoom(room = ROOM, house = HOUSE) {
  const index = new BuildingIndex(makeWorld({ b: [{ p: house, h: 8, k: BuildingKind.OTHER }] }));
  openRoom(index, room);
  return index;
}

/** walks a circle from `from` to `to` in small steps, colliding after each from where it stood, as the loop does; where it ends up */
function walk(index: BuildingIndex, from: { x: number; z: number }, to: { x: number; z: number }) {
  const o = { ...from },
    stood = { ...from },
    steps = 400;
  for (let i = 1; i <= steps; i++) {
    stood.x = o.x;
    stood.z = o.z;
    o.x += (to.x - from.x) / steps;
    o.z += (to.z - from.z) / steps;
    index.collide(o, R, undefined, stood);
  }
  return o;
}

/** collides a circle at `from`, then moves it to `to` in one step, as a shove does, and collides it again from there; where it ends up */
function shove(index: BuildingIndex, from: { x: number; z: number }, to: { x: number; z: number }) {
  const o = { ...from };
  index.collide(o, R);
  const stood = { ...o };
  o.x = to.x;
  o.z = to.z;
  index.collide(o, R, undefined, stood);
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

  it('grows the box by a margin', () => {
    expect(inRoom(ROOM, 5, -0.4)).toBe(false);
    expect(inRoom(ROOM, 5, -0.4, undefined, 0.5)).toBe(true);
    expect(roomAt([ROOM], 10.4, 3, 4, 0.5)).toBe(ROOM);
  });

  it('turns with its frame', () => {
    const turned = { ...ROOM, angle: Math.PI / 2 }; // u runs south, v west
    expect(inRoom(turned, -3, 5)).toBe(true);
    expect(inRoom(turned, 3, 5)).toBe(false);
  });
});

describe('depthInRoom', () => {
  it('measures from the nearest wall, negative outside, as in the doorway', () => {
    expect(depthInRoom(ROOM, 5, 3)).toBeCloseTo(3);
    expect(depthInRoom(ROOM, 1, 3)).toBeCloseTo(1);
    expect(depthInRoom(ROOM, 4.6, -0.4)).toBeCloseTo(-0.4);
    expect(depthInRoom({ ...ROOM, angle: Math.PI / 2 }, -3, 0.5)).toBeCloseTo(0.5); // turned, u runs south: half a metre in from z = 0
  });
});

describe('roomFloorAt', () => {
  it('gives the floor in the room and nothing outside it', () => {
    expect(roomFloorAt([ROOM], 5, 3)).toBe(3);
    expect(roomFloorAt([ROOM], 15, 3)).toBeNull();
  });

  it('given a height, only between just under the floor and the ceiling', () => {
    expect(roomFloorAt([ROOM], 5, 3, 3)).toBe(3);
    expect(roomFloorAt([ROOM], 5, 3, 2.8)).toBe(3); // stepping up onto it
    expect(roomFloorAt([ROOM], 5, 3, 1)).toBeNull(); // well under it
    expect(roomFloorAt([ROOM], 5, 3, 7)).toBeNull(); // up on the roof over it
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

  it('keeps you in through a wall', () => {
    const o = walk(houseWithRoom(), { x: 2, z: 3 }, { x: 2, z: -3 });
    expect(o.z).toBeCloseTo(R);
  });

  it('lets you in through the door of a house whose outline lies out past the wall', () => {
    const o = walk(houseWithRoom(ROOM, WIDE_HOUSE), { x: 4.6, z: -4 }, { x: 4.6, z: 3 });
    expect(o.x).toBeCloseTo(4.6);
    expect(o.z).toBeCloseTo(3);
  });

  it('reaches out far enough for everyone who walks', () => {
    expect(ROOM_WALKER_R_M).toBeGreaterThanOrEqual(Math.max(WALL_R_M, PEDESTRIAN_WALL_R_M));
  });

  it('lets no shove through a wall, in or out', () => {
    const inward = shove(houseWithRoom(), { x: 2, z: -0.8 }, { x: 2, z: 1.2 }),
      outward = shove(houseWithRoom(), { x: 2, z: 1.2 }, { x: 2, z: -1.5 });
    expect(inward.z).toBeLessThan(-ROOM_WALL_M);
    expect(outward.z).toBeGreaterThan(0);
  });

  it('lets no shove through a wall of a house whose outline lies inside the room', () => {
    // the house's north outline mapped 0.5 m south of the room's front wall, so a shove from in front of the wall to
    // just behind it starts and ends outside the house's box
    const SHORT_HOUSE = [-ROOM_WALL_M, 0.5, 30, 0.5, 30, 6 + ROOM_WALL_M, -ROOM_WALL_M, 6 + ROOM_WALL_M];
    const o = shove(houseWithRoom(ROOM, SHORT_HOUSE), { x: 2, z: -0.8 }, { x: 2, z: 0.3 });
    expect(o.z).toBeLessThan(-ROOM_WALL_M);
  });

  it('lets a shove through the door, and in a room', () => {
    const throughDoor = shove(houseWithRoom(), { x: 4.6, z: -0.8 }, { x: 4.6, z: 1.2 }),
      inside = shove(houseWithRoom(), { x: 2, z: 2 }, { x: 6, z: 3 });
    expect(throughDoor).toEqual({ x: 4.6, z: 1.2 });
    expect(inside).toEqual({ x: 6, z: 3 });
  });

  it('puts you where you were sent, from far off', () => {
    const o = shove(houseWithRoom(), { x: 2, z: -8 }, { x: 5, z: 3 });
    expect(o).toEqual({ x: 5, z: 3 });
  });

  it('lets a probe test one spot after another, with no history', () => {
    // one scratch point reused for unrelated spots, as a ragdoll's joints or a shot's probe are: no step between them
    const index = houseWithRoom(),
      probe = { x: 2, z: -1 };
    index.collide(probe, R);
    probe.x = 2;
    probe.z = 2;
    expect(index.collide(probe, R)).toBe(false);
    expect(probe).toEqual({ x: 2, z: 2 });
  });

  it('keeps each of two rooms side by side to its own doors', () => {
    // a house that is only the room, and another 2.6 m east of it with the same room: a shove into the second, at its
    // west end, near the first house too
    const SMALL = [
        -ROOM_WALL_M,
        -ROOM_WALL_M,
        10 + ROOM_WALL_M,
        -ROOM_WALL_M,
        10 + ROOM_WALL_M,
        6 + ROOM_WALL_M,
        -ROOM_WALL_M,
        6 + ROOM_WALL_M,
      ],
      east = 13,
      index = new BuildingIndex(
        makeWorld({
          b: [
            { p: SMALL, h: 8, k: BuildingKind.OTHER },
            { p: SMALL.map((c, i) => (i % 2 ? c : c + east)), h: 8, k: BuildingKind.OTHER },
          ],
        }),
      );
    openRoom(index, ROOM);
    openRoom(index, { ...ROOM, x: east });
    const o = shove(index, { x: east + 0.5, z: -0.8 }, { x: east + 0.5, z: 1.2 });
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
