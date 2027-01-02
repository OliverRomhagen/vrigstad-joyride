// Nya Gondola, the pizzeria by the main road (#133): the room you walk into behind the low red front of its yellow brick
// house (landmarks.ts PIZZERIA), with its counter, oven, tables, the arcade cabinet and the two gaming machines. Plain data and
// pure functions, in the room's own frame (rooms.ts): u north along the shop front from its south corner, v east into
// the shop. The front runs along the landmark's v, so the room's frame is the house's turned a quarter. The game opens
// it (main.ts) and render/pizzeria.ts draws it.
import type { StandingSolid } from './buildings';
import type { Heightfield } from './heightfield';
import { landmarkPoint, massBase, PIZZERIA } from './landmarks';
import { type DoorLeaf, type Room, RoomWall } from './rooms';

/** The landmark's u of the front wall's inner face (m): the low front's west wall stands at u 1.3, 0.2 m thick. */
export const PIZZERIA_FRONT_U_M = 1.5;
/** The landmark's v of the room's u = 0 (m): its south end, against the plastered south corner. */
export const PIZZERIA_V0_M = 22.8;
/** the room's inside (m): along the front, into the shop, and up to the ceiling. Behind its back wall is the kitchen, not walkable */
export const PIZZERIA_SIZE = { widthM: 13, depthM: 6.3, ceilingM: 2.8 } as const;
/** the door in the front wall (m, along it), and its head over the floor */
export const PIZZERIA_DOOR = { fromM: 0.65, toM: 2.15, headM: 2.2 } as const;
/** The door's glazed leaf (m, in the room's frame), hinged on the doorway's north side, clear of the side lights' frames
 * inside the wall (rooms.ts DoorLeaf). */
export const PIZZERIA_DOOR_LEAF = {
  hingeU: PIZZERIA_DOOR.toM + 0.03,
  v: 0.1,
  thickM: 0.06,
  lengthM: 1.56,
} as const satisfies DoorLeaf;
/** the doorway's step reaches this far under the floor (m), down past the ground outside, closing the hole under it */
export const PIZZERIA_STEP_DOWN_M = 0.4;
/** the glazed side lights beside the door (m, along the front), from the floor to PIZZERIA_SIDE_LIGHT_HEAD_M over it */
export const PIZZERIA_SIDE_LIGHTS = [
  { fromM: 0.05, toM: 0.6 },
  { fromM: 2.15, toM: 3.05 },
] as const;
export const PIZZERIA_SIDE_LIGHT_HEAD_M = 2.3;
/** the shop windows along the front (m): where the landmark draws its row of windows, narrow and wide by turns */
export const PIZZERIA_WINDOWS = [
  { fromM: 3.725, toM: 4.675 },
  { fromM: 5.15, toM: 7.25 },
  { fromM: 7.725, toM: 8.675 },
  { fromM: 9.25, toM: 11.35 },
  { fromM: 11.925, toM: 12.875 },
] as const;
/** the windows' sill and head over the front's base (m, landmark heights), where the house draws its other windows */
export const PIZZERIA_WINDOW_SILL_OVER_BASE_M = 0.75;
export const PIZZERIA_WINDOW_HEAD_OVER_BASE_M = 2.4;
/** the floor stands this far over the highest ground under the room (m), so no terrain shows through it */
const FLOOR_OVER_GROUND_M = 0.03;

/** What stands on the floor, as boxes in the room's frame (m): what render/pizzeria.ts draws there, and what you walk round. */
export const PIZZERIA_FURNITURE = {
  /** the counter across the room with the till: the baker's side, the oven and the bench behind it, is his alone */
  counter: { u0: 8.68, u1: 9.25, v0: 0.6, v1: 5.0, hM: 1.05 },
  /** the brick oven against the north wall, its mouth to the counter */
  oven: { u0: 11.9, u1: 13.0, v0: 2.4, v1: 4.2, hM: 1.75 },
  /** the prep bench along the back wall on the baker's side */
  bench: { u0: 9.6, u1: 11.6, v0: 5.7, v1: 6.3, hM: 0.9 },
  /** the drinks fridge closing the counter's line at the back wall, its glass to the room (−u) */
  fridge: { u0: 8.4, u1: 9.25, v0: 5.6, v1: 6.3, hM: 2.0 },
  /** two tables for two under the windows, a chair at each end */
  windowTableA: { u0: 3.3, u1: 5.1, v0: 0.15, v1: 0.95, hM: 0.9 },
  windowTableB: { u0: 5.3, u1: 7.1, v0: 0.15, v1: 0.95, hM: 0.9 },
  /** two more tables for two in the middle, a chair on the side to the door and one on the side to the booth */
  tableA: { u0: 3.6, u1: 4.8, v0: 2.2, v1: 3.8, hM: 0.9 },
  tableB: { u0: 6.0, u1: 7.2, v0: 2.2, v1: 3.8, hM: 0.9 },
  /** the high-backed booth with its tables along the back wall, under the mural */
  booth: { u0: 4.2, u1: 7.0, v0: 5.0, v1: 6.3, hM: 1.1 },
  /** the coat stand in the corner by the door */
  coatStand: { u0: 0.1, u1: 0.5, v0: 0.2, v1: 0.6, hM: 1.75 },
  /** a potted palm in the back corner by the machines, its pot what you walk round */
  palm: { u0: 0.08, u1: 0.52, v0: 5.82, v1: 6.26, hM: 0.45 },
  /** two gaming machines, Janne Vegas, side by side on the back wall facing the door: E plays them (#2999, janne-vegas.ts) */
  slotsA: { u0: 0.65, u1: 1.3, v0: 5.65, v1: 6.3, hM: 1.85 },
  slotsB: { u0: 1.35, u1: 2.0, v0: 5.65, v1: 6.3, hM: 1.85 },
  /** the arcade cabinet, Polisjakt, beside them, its control ledge included: E will play it (#3002) */
  arcade: { u0: 2.15, u1: 2.9, v0: 5.4, v1: 6.3, hM: 1.8 },
} as const;

/** Where you stand to play each machine (m, in the room's frame): in front of its screen, facing it (PIZZERIA_FACING_IN). */
export const SLOTS_A_FRONT = { u: 0.975, v: 4.95 } as const;
export const SLOTS_B_FRONT = { u: 1.675, v: 4.95 } as const;
export const ARCADE_FRONT = { u: 2.525, v: 4.6 } as const;
/** Where the `pizzeria` mode stands you: a couple of steps in from the door, with room behind you for the camera,
 * looking in at the machines. */
export const PIZZERIA_ENTRANCE = { u: 1.4, v: 2.1 } as const;

/** A point of the room's frame in the world (m). */
export function pizzeriaPoint(u: number, v: number) {
  return landmarkPoint(PIZZERIA, PIZZERIA_FRONT_U_M + v, PIZZERIA_V0_M - u);
}

/** The room's frame turn (rad): the landmark's, a quarter back, so u runs north along the front. */
const PIZZERIA_ANGLE = PIZZERIA.angle - Math.PI / 2;
/** The heading (rad, as player.h: you face (sin h, −cos h)) that faces into the shop, towards the back wall: +v in the frame. */
export const PIZZERIA_FACING_IN = PIZZERIA.angle + Math.PI / 2;

/** The front's base (m): the highest ground at its corners, which the house's windows and boards count from. */
export function pizzeriaFrontBase(heightfield: Pick<Heightfield, 'heightAt'>) {
  return massBase(PIZZERIA, PIZZERIA.masses.front, heightfield);
}

/** The pizzeria's room, its floor at the highest ground under its box and its doorway, a little over it. */
export function pizzeriaRoom(heightfield: Pick<Heightfield, 'heightAt'>): Room {
  const { widthM, depthM, ceilingM } = PIZZERIA_SIZE,
    origin = pizzeriaPoint(0, 0);
  let hi = -Infinity;
  for (const [u, v] of [
    [0, 0],
    [widthM, 0],
    [widthM, depthM],
    [0, depthM],
    [(PIZZERIA_DOOR.fromM + PIZZERIA_DOOR.toM) / 2, 0],
  ] as const) {
    const p = pizzeriaPoint(u, v);
    hi = Math.max(hi, heightfield.heightAt(p.x, p.z));
  }
  return {
    x: origin.x,
    z: origin.z,
    angle: PIZZERIA_ANGLE,
    widthM,
    depthM,
    floorY: hi + FLOOR_OVER_GROUND_M,
    ceilingM,
    doors: [{ wall: RoomWall.FRONT, fromM: PIZZERIA_DOOR.fromM, toM: PIZZERIA_DOOR.toM }],
  };
}

// the world outline (flat [x, z, …]) of a box of the room's frame
function outline({ u0, u1, v0, v1 }: { u0: number; u1: number; v0: number; v1: number }) {
  return [pizzeriaPoint(u0, v0), pizzeriaPoint(u1, v0), pizzeriaPoint(u1, v1), pizzeriaPoint(u0, v1)].flatMap(p => [
    p.x,
    p.z,
  ]);
}

/** The furniture you walk round, as world outlines for BuildingIndex.addSolid, each standing its height over the ground. */
export function pizzeriaSolids(): StandingSolid[] {
  return Object.values(PIZZERIA_FURNITURE).map(f => ({ p: outline(f), heightM: f.hM }));
}
