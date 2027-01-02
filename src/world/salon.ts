// The hair salon at Torget 11 (#2924): the room you walk into at the west end of the beige house, Torget 11, which the
// TORGET_9 landmark draws beside Torget 9's white one (landmarks.ts), where its shop window and door are, and where its
// furniture stands. Plain data and pure functions, in the room's own frame (rooms.ts): u east along the shop front from
// its west wall, v south into the shop. The game opens it (main.ts), render/salon.ts draws it and src/game/salon.ts
// seats you in its barber chair.
import type { StandingSolid } from './buildings';
import type { Poi, WorldData } from './data';
import type { Heightfield } from './heightfield';
import { landmarkPoint, TORGET_9 } from './landmarks';
import { type Room, RoomWall } from './rooms';
import { TradeWord } from './sign-names';
import { SIGN_DEPTH_M, type Sign, SignFace, SignLayout, TradeMark } from './signage';

/**
 * Where the room's frame starts along the house's front (m, TORGET_9's u): its west wall, this far in from the gable.
 * The frame is the house's own, shifted, so the room's front wall stands on the beige house's wall to the square.
 */
export const SALON_U0_M = 3.8;
/** the room's inside (m): along the front, into the shop, and up to the ceiling. Behind its back wall is the stock room, not walkable */
export const SALON_SIZE = { widthM: 11, depthM: 8, ceilingM: 2.8 } as const;
/** the shop window in the front wall (m): along it, and its sill and head over the floor */
export const SALON_WINDOW = { fromM: 0.8, toM: 7.2, sillM: 0.8, headM: 2.4 } as const;
/** the door in the front wall (m), along it, and its head over the floor */
export const SALON_DOOR = { fromM: 7.6, toM: 8.8, headM: 2.2 } as const;
/**
 * The door's leaf (m, in the room's frame): hinged on the doorway's east side, just inside the front wall, `lengthM` long
 * and `thickM` thick, a few centimetres wider than the doorway each side, over the frame, so no glow shows past it at night. Shut, it lies across the doorway along u, at v from `v - thickM / 2` to `v + thickM / 2`; it opens
 * into the shop, towards +v, a quarter turn. Drawn by render/salon.ts, a barrier while shut (src/game/salon-door.ts).
 */
export const SALON_DOOR_LEAF = { hingeU: SALON_DOOR.toM + 0.03, v: 0.1, thickM: 0.06, lengthM: 1.26 } as const;
/** the doorway's stone step reaches this far under the floor (m), down past the ground outside, closing the hole under it */
export const SALON_STEP_DOWN_M = 0.4;
/** the floor stands this far over the highest ground under the room (m), so no terrain shows through it */
const FLOOR_OVER_GROUND_M = 0.03;

/** The barber chair at the mirror, and the second chair beside it, each facing the back wall (+v) (m, in the room's frame). */
export const BARBER_CHAIR = { u: 5.5, v: 6 } as const;
export const SECOND_CHAIR = { u: 3, v: 6 } as const;
/** the mirror on the back wall in front of the barber chair (m): along the wall, and its foot and top over the floor */
export const SALON_MIRROR = { fromM: 4.8, toM: 6.2, footM: 0.95, topM: 2.15 } as const;
/** while you sit in the chair, the floor under you is this high over the room's (m): the seat, under the sit emote's hips */
export const SEAT_FLOOR_M = 0.4;
/** how far from the chair's middle you count as on it (m), while you sit */
const SEAT_R_M = 0.35;

/** What stands on the floor, as boxes in the room's frame (m): what render/salon.ts draws at these places, and what you walk round. */
export const SALON_FURNITURE = {
  /** the counter with the till, by the door: the hairdresser stands behind it, east of it */
  counter: { u0: 9.6, u1: 10.2, v0: 1, v1: 3.4, hM: 1.05 },
  /** the wash basin's cabinet against the back wall, east of the chairs */
  basin: { u0: 7.55, u1: 8.25, v0: 7.4, v1: 8, hM: 0.85 },
  /** the shelf under the mirrors along the back wall, for both chairs */
  shelf: { u0: 2.2, u1: 6.8, v0: 7.65, v1: 8, hM: 0.8 },
  /** the three waiting chairs and the magazine table, in a row under the window, their backs to it */
  waiting: { u0: 1.1, u1: 4.6, v0: 0.15, v1: 0.95, hM: 0.85 },
  /** the staff's closet in the back corner east of the basin, marked Personal: it opens the character picker (#2925) */
  closet: { u0: 9.8, u1: 10.8, v0: 7.45, v1: 8, hM: 2.1 },
} as const;
/** the waiting chairs' middles along the window (m, u), and the magazine table's */
export const WAITING_CHAIRS_U = [1.5, 2.3, 3.1] as const;
export const MAGAZINE_TABLE_U = 4.15;

/** A point of the room's frame in the world (m). */
export function salonPoint(u: number, v: number) {
  return landmarkPoint(TORGET_9, SALON_U0_M + u, v);
}

// the barber chair's middle in the world, worked out once: seatFloorAt runs every step while you sit
const CHAIR_AT = salonPoint(BARBER_CHAIR.u, BARBER_CHAIR.v);

/** The heading (rad, as player.h: you face (sin h, −cos h)) that faces into the shop, towards the back wall: +v in the frame. */
export const SALON_FACING_BACK = TORGET_9.angle + Math.PI;

/** The salon's room, its floor at the highest ground under its box and its doorway, a little over it. */
export function salonRoom(heightfield: Pick<Heightfield, 'heightAt'>): Room {
  const { widthM, depthM, ceilingM } = SALON_SIZE,
    origin = salonPoint(0, 0);
  let hi = -Infinity;
  for (const [u, v] of [
    [0, 0],
    [widthM, 0],
    [widthM, depthM],
    [0, depthM],
    [(SALON_DOOR.fromM + SALON_DOOR.toM) / 2, 0],
  ] as const) {
    const p = salonPoint(u, v);
    hi = Math.max(hi, heightfield.heightAt(p.x, p.z));
  }
  return {
    x: origin.x,
    z: origin.z,
    angle: TORGET_9.angle,
    widthM,
    depthM,
    floorY: hi + FLOOR_OVER_GROUND_M,
    ceilingM,
    doors: [{ wall: RoomWall.FRONT, fromM: SALON_DOOR.fromM, toM: SALON_DOOR.toM }],
  };
}

// the world outline (flat [x, z, …]) of a box of the room's frame
function outline({ u0, u1, v0, v1 }: { u0: number; u1: number; v0: number; v1: number }) {
  return [salonPoint(u0, v0), salonPoint(u1, v0), salonPoint(u1, v1), salonPoint(u0, v1)].flatMap(p => [p.x, p.z]);
}

/** The furniture you walk round, as world outlines for BuildingIndex.addSolid, each standing its height over the ground
 * (the floor is a few centimetres over it). The chairs you sit in aren't: the barber chair seats you. */
export function salonSolids(): StandingSolid[] {
  return Object.values(SALON_FURNITURE).map(f => ({ p: outline(f), heightM: f.hM }));
}

/** Where you stand to sit down in the barber chair, and stand up again: beside it, in the aisle, facing into the shop. */
export const CHAIR_SIDE = { u: BARBER_CHAIR.u + 0.85, v: BARBER_CHAIR.v - 0.3 } as const;
/** Where E opens the closet (m, in the room's frame): in front of its doors, clear of the side wall and the basin. */
export const CLOSET_FRONT = { u: 10.2, v: 6.6 } as const;
/** The heading that faces out of the shop, towards the front wall (−v): your back to the closet. */
export const SALON_FACING_FRONT = TORGET_9.angle;
/** Where the frisor mode stands you: in the aisle behind the barber chair, facing it and the mirror. */
export const CHAIR_BEHIND = { u: BARBER_CHAIR.u, v: BARBER_CHAIR.v - 1.15 } as const;

/** The floor under (x, z) while you sit in the barber chair (m, the terrain's heights), or null off its seat. */
export function seatFloorAt(room: Pick<Room, 'floorY'>, x: number, z: number): number | null {
  const c = CHAIR_AT;
  return Math.hypot(x - c.x, z - c.z) <= SEAT_R_M ? room.floorY + SEAT_FLOOR_M : null;
}

/**
 * The OSM node id of the real salon, rättSTiL, which the map data puts where the beige house meets the white one, with
 * the address it had before it moved: Vrigstads hembygdsförening says it moved to Torget 11, the beige house, in spring
 * 2021. The room is its shop.
 */
const SALON_POI_ID = 619250561;

// the real salon's POI: its node, as a way can carry the same id (`Poi.i` is unique only with `e`, which a node leaves out)
const isRealSalon = (p: Poi | undefined) => p?.i === SALON_POI_ID && p.e === undefined;

/**
 * `planned` without the sign signage.ts plans for the real salon, and with the salon's own over its window. The salon's
 * keeps the name the planned one had (sign-names.ts), so no other hairdresser can have it too; with none planned, the
 * trade's word.
 */
export function withSalonSign(planned: readonly Sign[], pois: WorldData['poi'], room: Pick<Room, 'floorY'>): Sign[] {
  const real = planned.find(s => isRealSalon(pois?.[s.poi])),
    name = real ? { text: real.text, small: real.small } : { text: TradeWord.HAIRDRESSER, small: null };
  return [...planned.filter(s => !isRealSalon(pois?.[s.poi])), salonSign(room, name)];
}

// the salon's sign over its window: the invented name its house has, and the scissors, never the real business's name
function salonSign(room: Pick<Room, 'floorY'>, name: Pick<Sign, 'text' | 'small'>): Sign {
  const mid = (SALON_WINDOW.fromM + SALON_WINDOW.toM) / 2,
    at = salonPoint(mid, -SIGN_DEPTH_M),
    c = Math.cos(TORGET_9.angle),
    s = Math.sin(TORGET_9.angle);
  return {
    poi: -1,
    building: -1,
    ...name,
    look: {
      board: 0x2c6e78,
      text: 0xfff6e2,
      layout: SignLayout.MARK,
      face: SignFace.ROUND,
      mark: TradeMark.SCISSORS,
      stripes: [],
    },
    x: at.x,
    y: room.floorY + SALON_WINDOW.headM + 0.45,
    z: at.z,
    // the wall's outward normal: −v in the frame
    nx: s,
    nz: -c,
    w: 3,
    h: 0.6,
  };
}
