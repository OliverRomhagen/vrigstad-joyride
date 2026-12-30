// Rooms you walk into (#2924): the inside of a building as a box at its real place, with its walls and the gaps in them
// for doors. Plain data and pure functions. `openRoom` cuts one out of the buildings' collision, as Skroten's workshop is
// (src/game/skroten-yard.ts), but leaves the rest of its house solid: a shop can be one room of a long house. The game
// stands everyone on its floor (main.ts `floorAt`) and keeps the camera inside it (render/camera-rig.ts). Being in a
// room hides nobody: that is a safehouse's (src/game/places.ts), not a room's.
import type { BuildingIndex } from './buildings';
import { inFrame, pointInPolygon } from './polygon';

/** The four walls of a room, by where they stand in its frame. */
export const RoomWall = {
  /** along u at v = 0, the frame's origin side */
  FRONT: 'front',
  /** along v at u = widthM */
  RIGHT: 'right',
  /** along u at v = depthM */
  BACK: 'back',
  /** along v at u = 0 */
  LEFT: 'left',
} as const;
export type RoomWall = (typeof RoomWall)[keyof typeof RoomWall];

/** A gap in a wall you walk through, from `fromM` to `toM` along it (u for the front and back walls, v for the sides). Windows leave the walls solid, so a room lists only its doors. */
export interface RoomDoor {
  wall: RoomWall;
  fromM: number;
  toM: number;
}

/**
 * A room: the box of its inside, from u 0 to `widthM` and v 0 to `depthM` in a frame (an origin and a turn, as a
 * landmark's: u along (cos angle, sin angle), v along (−sin angle, cos angle); polygon.ts `inFrame`), with a level floor
 * at `floorY` (m, the terrain's heights) and its ceiling `ceilingM` over it. Its walls stand outside the box.
 */
export interface Room {
  x: number;
  z: number;
  angle: number;
  widthM: number;
  depthM: number;
  floorY: number;
  ceilingM: number;
  doors: readonly RoomDoor[];
}

/** how thick a room's walls are, outside its box (m): thick enough that nothing walking or driving passes through in a step */
export const ROOM_WALL_M = 0.2;
/**
 * how far a doorway lets you through the house round the room (m), out from the wall's inner face: past its thickness and
 * the widest person's radius, so you reach the gap before the house's outline stops you. The room's wall should stand on
 * the house's outline, or within this of it.
 */
const DOORWAY_REACH_M = 1.2;

const _uv = { u: 0, v: 0 },
  _at = { x: 0, z: 0 };

// the world point at (u, v) in the room's frame, written to `out`: the inverse of polygon.ts `inFrame`
function roomPoint(room: Room, u: number, v: number, out = { x: 0, z: 0 }) {
  const c = Math.cos(room.angle),
    s = Math.sin(room.angle);
  out.x = room.x + u * c - v * s;
  out.z = room.z + u * s + v * c;
  return out;
}

// `at` kept within `marginM` of 0 and of `size`, or at the middle where `size` is narrower than both margins
function within(at: number, size: number, marginM: number) {
  return size < 2 * marginM ? size / 2 : Math.min(Math.max(at, marginM), size - marginM);
}

/** Whether (x, z) is in the room's box, and, given a height `y` (m, the terrain's), whether it is under its ceiling. */
export function inRoom(room: Room, x: number, z: number, y?: number) {
  // a cheap test first: groundAt asks every step, for every car and person, and nearly every point is far from any room
  const reach = room.widthM + room.depthM;
  if (Math.abs(x - room.x) > reach || Math.abs(z - room.z) > reach) return false;
  if (y !== undefined && y >= room.floorY + room.ceilingM) return false;
  const { u, v } = inFrame(room, x, z, _uv);
  return u >= 0 && u <= room.widthM && v >= 0 && v <= room.depthM;
}

/** The room (x, z) is in, under its ceiling when `y` is given (m, the terrain's heights); null outside every room. */
export function roomAt(rooms: readonly Room[], x: number, z: number, y?: number): Room | null {
  for (const room of rooms) if (inRoom(room, x, z, y)) return room;
  return null;
}

/** The floor under (x, z) in a room (m, the terrain's heights), or null outside every room: main.ts reads it in groundAt. */
export function roomFloorAt(rooms: readonly Room[], x: number, z: number) {
  return roomAt(rooms, x, z)?.floorY ?? null;
}

// the world outline (flat [x, z, …]) of the frame's box from (u0, v0) to (u1, v1)
function frameRect(room: Room, u0: number, v0: number, u1: number, v1: number) {
  const out: number[] = [];
  for (const [u, v] of [
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ] as const) {
    const p = roomPoint(room, u, v, _at);
    out.push(p.x, p.z);
  }
  return out;
}

/** The pieces a wall's run from `from` to `to` (m along it) is cut into by its doors: each [from, to] of wall that stands. */
function wallPieces(room: Room, wall: RoomWall, from: number, to: number) {
  const gaps = room.doors.filter(d => d.wall === wall).sort((a, b) => a.fromM - b.fromM),
    pieces: [number, number][] = [];
  let at = from;
  for (const d of gaps) {
    if (d.fromM > at) pieces.push([at, d.fromM]);
    at = Math.max(at, d.toM);
  }
  if (to > at) pieces.push([at, to]);
  return pieces;
}

/**
 * The room's walls as world outlines (flat [x, z, …]) for BuildingIndex.addSolid, ROOM_WALL_M thick outside its box, with
 * a gap at each door. The front and back walls run past the corners, so the corners are closed.
 */
export function roomWalls(room: Room): number[][] {
  const { widthM: w, depthM: d } = room,
    t = ROOM_WALL_M,
    walls: number[][] = [];
  for (const [a, b] of wallPieces(room, RoomWall.FRONT, -t, w + t)) walls.push(frameRect(room, a, -t, b, 0));
  for (const [a, b] of wallPieces(room, RoomWall.BACK, -t, w + t)) walls.push(frameRect(room, a, d, b, d + t));
  for (const [a, b] of wallPieces(room, RoomWall.LEFT, 0, d)) walls.push(frameRect(room, -t, a, 0, b));
  for (const [a, b] of wallPieces(room, RoomWall.RIGHT, 0, d)) walls.push(frameRect(room, w, a, w + t, b));
  return walls;
}

/**
 * Where a centre may stand inside the house round the room without the house's outline stopping it (BuildingIndex.letThrough):
 * the room's box, and each doorway out to DOORWAY_REACH_M past the wall. Everywhere else the house stays solid.
 */
export function roomOpenings(room: Room): number[][] {
  const { widthM: w, depthM: d } = room,
    out = DOORWAY_REACH_M;
  const openings = [frameRect(room, 0, 0, w, d)];
  for (const { wall, fromM: a, toM: b } of room.doors)
    openings.push(
      wall === RoomWall.FRONT
        ? frameRect(room, a, -out, b, 0)
        : wall === RoomWall.BACK
          ? frameRect(room, a, d, b, d + out)
          : wall === RoomWall.LEFT
            ? frameRect(room, -out, a, 0, b)
            : frameRect(room, w, a, w + out, b),
    );
  return openings;
}

/**
 * Cuts the room out of the buildings' collision: the footprints its box's middle stands in let you into it, through its
 * doors only, and its walls collide as solids, which crowds and cats don't take for houses. What reads the buildings
 * otherwise (sight, noise, roofs) still takes the room for part of its house.
 */
export function openRoom(
  buildings: Pick<BuildingIndex, 'footprints' | 'footprintsAt' | 'letThrough' | 'addSolid'>,
  room: Room,
) {
  const { x: mx, z: mz } = roomPoint(room, room.widthM / 2, room.depthM / 2),
    openings = roomOpenings(room);
  for (const i of buildings.footprintsAt(mx, mz) ?? [])
    if (pointInPolygon(buildings.footprints[i]!.p, mx, mz)) buildings.letThrough(i, openings);
  for (const p of roomWalls(room)) buildings.addSolid(p);
}

/**
 * Moves `p` (m, the terrain's heights) inside the room's box, at least `marginM` from its walls, floor and ceiling: the
 * camera's spot, so its near plane doesn't cut through a wall. A box narrower than twice the margin keeps `p` at its
 * middle. True when it moved `p`.
 */
export function clampIntoRoom(room: Room, p: { x: number; y: number; z: number }, marginM: number) {
  const { u, v } = inFrame(room, p.x, p.z, _uv),
    cu = within(u, room.widthM, marginM),
    cv = within(v, room.depthM, marginM),
    cy = room.floorY + within(p.y - room.floorY, room.ceilingM, marginM);
  if (cu === u && cv === v && cy === p.y) return false;
  roomPoint(room, cu, cv, _at);
  p.x = _at.x;
  p.z = _at.z;
  p.y = cy;
  return true;
}
