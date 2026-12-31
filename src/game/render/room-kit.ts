// What drawing a room you walk into takes (world/rooms.ts), shared by the hair salon (render/salon.ts) and the pizzeria
// (render/pizzeria.ts): boxes and panes in the room's frame, the frame as a matrix, the warm glow its walls and lamps take
// on as it gets dark, and the sky light it lends you while the camera is in it.
import * as THREE from 'three';
import type { Room } from '#world/rooms';
import { col, LEGACY_LIGHT } from '#world/three-legacy';
import type { boxGeo } from './models';

/** the warm glow a room's walls and lamps take on, by day (its lights are on) and added at night (sRGB) */
export const ROOM_GLOW = '#ffd9a0',
  ROOM_GLOW_DAY = 0.05,
  ROOM_GLOW_NIGHT = 0.06;
/** the sky light while the camera is in a room, its lamps on (r128 units, as daylight.ts's; sRGB colours): at night it
 * lights you as the room glows, by day the day's stronger light stays */
const ROOM_FILL_I = 0.5 * LEGACY_LIGHT,
  ROOM_FILL_SKY = col('#ffe6c4'),
  ROOM_FILL_FLOOR = col('#6e5f4e');
// the day's sky light, kept over a draw in a room's: one at a time, as the camera is in one room at most, so the rooms'
// lit() can nest (main.ts) without one overwriting what the other kept
const _sky = new THREE.Color(),
  _ground = new THREE.Color();

export type Box = Parameters<typeof boxGeo>[0][number];
/** A box from (u0, y0, v0) to (u1, y1, v1) in a room's frame, y over its floor (m). */
export const span = (u0: number, u1: number, y0: number, y1: number, v0: number, v1: number, k: string): Box => [
  u1 - u0,
  y1 - y0,
  v1 - v0,
  (u0 + u1) / 2,
  (y0 + y1) / 2,
  (v0 + v1) / 2,
  k,
];

/** A room's frame as a matrix: its (u, y over the floor, v) to the world's (x, y, z). */
export function roomFrame(room: Room) {
  // u along (cos a, sin a) and v along (−sin a, cos a): a turn of −a about y
  return new THREE.Matrix4()
    .makeTranslation(room.x, room.floorY, room.z)
    .multiply(new THREE.Matrix4().makeRotationY(-room.angle));
}

/** An upright pane across the frame's u from u0 to u1 and y0 to y1, at v, facing −v and +v alike (its material's side). */
export function pane(u0: number, u1: number, y0: number, y1: number, v: number) {
  return new THREE.PlaneGeometry(u1 - u0, y1 - y0).translate((u0 + u1) / 2, (y0 + y1) / 2, v);
}

/**
 * Draws with `draw` in a room's light: the world's sky light takes the room's warm fill for the draw, at least as strong
 * as the day's, and gets the day's back after it, also when it throws, so you are lit indoors at night as the room glows.
 * The same light rather than one of its own, as the garage's showroom does (render/showroom.ts lit): three builds each
 * material's shader for the lights that light it, so a light more or less would rebuild them.
 */
export function drawInRoomLight(hemi: THREE.HemisphereLight, dark: number, draw: () => void) {
  const hemiI = hemi.intensity;
  _sky.copy(hemi.color);
  _ground.copy(hemi.groundColor);
  hemi.intensity = Math.max(hemiI, ROOM_FILL_I);
  hemi.color.lerp(ROOM_FILL_SKY, dark);
  hemi.groundColor.lerp(ROOM_FILL_FLOOR, dark);
  try {
    draw();
  } finally {
    hemi.intensity = hemiI;
    hemi.color.copy(_sky);
    hemi.groundColor.copy(_ground);
  }
}
