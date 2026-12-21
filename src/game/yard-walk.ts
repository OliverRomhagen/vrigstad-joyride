// Walking about Skroten's yard, for whoever lives there: Bulten (yard-dog.ts) and, next, Plåt-Pelle (#449). A step towards a
// spot, kept out of walls and inside the fence, and a turn that takes a moment rather than a frame. Plain data and
// functions: no three.js or DOM here.
import { clamp, wrap } from '#world/math';

type Point = { x: number; z: number };
/** Someone walking the yard: where they are, which way they face (rad, 0 is north, as the cats' h), and their speed (m/s). */
export interface Walker extends Point {
  h: number;
  /** how fast they moved this step (m/s); 0 standing */
  speed: number;
}
/** The yard as a walker meets it. */
export interface YardGround {
  inYard(x: number, z: number): boolean; // inside Skroten's fence, the workshop included
  collide(o: Point, r: number): boolean; // pushes o out of walls, the fence and the gate; true when it hit one
}
/** How a walker moves: half their width as they collide (m), and how fast they turn (rad/s). */
export interface Gait {
  r: number;
  turnRadS: number;
}

const SLIDE_TURNS = [0, 0.6, -0.6, 1.2, -1.2] as const; // with the fence in the way, the step turned this far, either way (rad)

/**
 * A step towards (x, z), `left` m away, at `speed`, kept out of walls and inside the yard: where the fence or the gate is in
 * the way, the walker slides along it, as far as the step's share along the fence takes them. They look the way they go, or
 * at `look` if given: one heading a step, so two turns don't fight and swing them to and fro.
 */
export function stepTowards(
  w: Walker,
  ground: YardGround,
  gait: Gait,
  x: number,
  z: number,
  speed: number,
  dt: number,
  left: number,
  look?: Point,
) {
  const step = Math.min(left, speed * dt),
    want = Math.atan2(x - w.x, -(z - w.z)),
    ox = w.x,
    oz = w.z;
  for (const turn of SLIDE_TURNS) {
    const a = want + turn,
      s = step * Math.cos(turn);
    w.x = ox + Math.sin(a) * s;
    w.z = oz - Math.cos(a) * s;
    ground.collide(w, gait.r);
    if (ground.inYard(w.x, w.z)) break;
    w.x = ox;
    w.z = oz;
  }
  const moved = Math.hypot(w.x - ox, w.z - oz);
  w.speed = moved / dt;
  if (look) faceTowards(w, gait, look, dt);
  // the way they go: along the fence when they slide, at where they want to be when they can't move at all
  else turnTowards(w, gait, moved > step * 0.2 ? Math.atan2(w.x - ox, -(w.z - oz)) : want, dt);
}

/** Turns the walker towards p. */
export function faceTowards(w: Walker, gait: Gait, p: Point, dt: number) {
  if (Math.hypot(p.x - w.x, p.z - w.z) > 0.01) turnTowards(w, gait, Math.atan2(p.x - w.x, -(p.z - w.z)), dt);
}

/** Turns the walker towards heading h, no faster than their gait's turnRadS: a turn about takes a moment, rather than a frame. */
export function turnTowards(w: Walker, gait: Gait, h: number, dt: number) {
  const most = gait.turnRadS * dt;
  w.h = wrap(w.h + clamp(wrap(h - w.h), -most, most));
}
