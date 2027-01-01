// What drawing a room you walk into takes (world/rooms.ts), shared by the hair salon (render/salon.ts) and the pizzeria
// (render/pizzeria.ts): boxes and panes in the room's frame, the frame as a matrix, the warm glow its walls and lamps take
// on as it gets dark, the sky light it lends you while the camera is in it, and its door's glazed leaf on its hinge.
import * as THREE from 'three';
import type { DoorLeaf, Room } from '#world/rooms';
import { col, LEGACY_LIGHT } from '#world/three-legacy';
import { INK_FLAG } from './ink-flag';
import type { boxGeo } from './models';
import { smooth } from './pose-blend';

/** the warm glow a room's walls and lamps take on, by day (its lights are on) and added at night (sRGB) */
export const ROOM_GLOW = '#ffd9a0',
  ROOM_GLOW_DAY = 0.05,
  ROOM_GLOW_NIGHT = 0.06;
/** a room's lamp shades with the bulbs out, by day (sRGB): they darken with the night, as nothing lights them */
export const ROOM_LAMP_OFF = '#b8b2a6',
  ROOM_LAMP_OFF_NIGHT_K = 0.8, // how much of it the night takes
  ROOM_UNLIT_NIGHT_K = 0.85; // how much darker a room's paint is at night with its lamps out, in linear colour (about 60 % to the eye): pale walls would read as lit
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

/** the leaf's frame, 0.12 m wide round its glass, with a handle each side 0.2 m in from its free end (sRGB colours) */
export function leafBoxes(leaf: DoorLeaf, headM: number, paint: string, handle: string): Box[] {
  const { lengthM: l, thickM: t } = leaf;
  return [
    span(-l, 0, 0.02, 0.4, -t / 2, t / 2, paint),
    span(-l, 0, headM - 0.25, headM - 0.02, -t / 2, t / 2, paint),
    span(-0.12, 0, 0.4, headM - 0.25, -t / 2, t / 2, paint),
    span(-l, -l + 0.12, 0.4, headM - 0.25, -t / 2, t / 2, paint),
    span(-l + 0.2, -l + 0.26, 1.02, 1.06, t / 2, t / 2 + 0.05, handle), // on the room's side
    span(-l + 0.2, -l + 0.26, 1.02, 1.06, -t / 2 - 0.05, -t / 2, handle), // and outside
  ];
}

/** the leaf's glass, in its frame: one pane, drawn from both sides */
export function leafGlassPane(leaf: DoorLeaf, headM: number) {
  return pane(-leaf.lengthM + 0.12, -0.12, 0.4, headM - 0.25, 0);
}

/**
 * Hangs a leaf's frame and glass (in the leaf's own frame, the hinge at its origin) under `parent` at its hinge in the
 * room whose frame is `frame`, and gives back the group that turns: `swingLeaf` turns it.
 */
export function hangLeaf(
  parent: THREE.Object3D,
  frame: THREE.Matrix4,
  leaf: DoorLeaf,
  paint: THREE.Mesh,
  glass: THREE.Mesh,
) {
  // the hinge placed once (the scene updates no matrix that isn't marked); the leaf turns in it
  const at = new THREE.Group();
  at.matrixAutoUpdate = false;
  at.matrix.copy(frame).multiply(new THREE.Matrix4().makeTranslation(leaf.hingeU, 0, leaf.v));
  at.matrixWorldNeedsUpdate = true;
  const turning = new THREE.Group(),
    inked = new THREE.Group();
  inked.userData[INK_FLAG] = true;
  inked.add(paint);
  turning.add(inked, glass);
  at.add(turning);
  parent.add(at);
  return turning;
}

/** Turns a hung leaf (hangLeaf) `openShare` of the way open, 0 shut to 1 (game/shop-door.ts): its free end from −u round to +v. */
export function swingLeaf(turning: THREE.Object3D, openShare: number) {
  turning.rotation.y = (Math.PI / 2) * smooth(openShare);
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
