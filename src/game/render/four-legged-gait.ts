// How a four-legged animal's legs step: a walk, a trot and a gallop, each a stride its legs swing through at their own
// places, crossfaded by speed. Made for the cats (cat-pose.ts, #1151); Bulten and the horses swing theirs with swingFourLegs.
// Rendering only: angles are radians about each leg's hip, +x swinging it forward.
import { smoothstep } from '#world/math';

export const TAU = Math.PI * 2;

/** 0 below `a`, 1 above `b`, eased between (smoothstep). */
export const ramp = (v: number, a: number, b: number) => smoothstep(a, b, v);

/** one gait: how far a stride carries the animal (m), each leg's place in the stride (front left, front right, hind left, hind right; a share of it), how far the legs swing (rad), and how high the body bobs (m) and how often in a stride */
export interface Gait {
  strideM: number;
  legs: readonly [number, number, number, number];
  swing: number;
  bobM: number;
  bobsPerStride: number;
}

/** Leg `leg`'s swing (rad) at `stride` (rad) through gait `g`. */
export const gaitAngle = (g: Gait, stride: number, leg: number) => g.swing * Math.sin(stride + TAU * g.legs[leg]);
/** How high gait `g` lifts the body (m) at `stride` (rad). */
export const gaitBob = (g: Gait, stride: number) => g.bobM * (0.5 - 0.5 * Math.cos(stride * g.bobsPerStride));

/** Where an animal changes gait: a walk becomes a trot at `trotFromMs` (m/s) and a trot a gallop at `gallopFromMs`, each
 * crossfaded over `blendMs` either side. */
export interface GaitSpeeds {
  trotFromMs: number;
  gallopFromMs: number;
  blendMs: number;
}

/** How much of each gait an animal uses: shares that add up to 1. */
export interface GaitMix {
  walk: number;
  trot: number;
  gallop: number;
}

/** Fills `out` with how much of each gait an animal moving at `ms` (m/s) uses, and gives it: written into, not made, as
 * it runs for every animal every frame. */
export function gaitMix({ trotFromMs, gallopFromMs, blendMs }: GaitSpeeds, ms: number, out: GaitMix): GaitMix {
  const trot = ramp(ms, trotFromMs - blendMs, trotFromMs + blendMs),
    gallop = ramp(ms, gallopFromMs - blendMs, gallopFromMs + blendMs);
  out.walk = 1 - trot;
  out.trot = trot - gallop;
  out.gallop = gallop;
  return out;
}

/** An animal's three gaits, and the speeds it changes between them at. */
export interface Gaits {
  walk: Gait;
  trot: Gait;
  gallop: Gait;
  speeds: GaitSpeeds;
}

/** A leg as swingFourLegs swings it: turned about x at its hip, which stands this high above its foot at rest (m). */
export interface SwungLeg {
  rotation: { x: number };
  readonly position: { readonly y: number };
}

/** One animal's legs in their stride: kept from frame to frame, and filled each frame by swingFourLegs. */
export interface LegSwing {
  /** where in its stride it is (rad) */
  stride: number;
  /** how far its steps lift its body this frame (m) */
  bob: number;
  /** how far to lower its body this frame so a walking foot stays on the ground (m) */
  drop: number;
  /** how much of each gait it used this frame */
  readonly mix: GaitMix;
}

/** A stride at its start, standing. */
export const legSwing = (): LegSwing => ({ stride: 0, bob: 0, drop: 0, mix: { walk: 1, trot: 0, gallop: 0 } });

/**
 * Swings `legs` (front left, front right, hind left, hind right) through `gaits` for moving at `ms` (m/s), `dt` s after
 * the last frame, `moving` (0 to 1) of the way from standing, and fills `s` with where its stride is and what its steps
 * do to its body. Only a walk keeps a foot on the ground: its body is lowered as its legs swing out. A trot's spring and
 * a gallop's bound would flatten into a dip, or pump it up and down, so a trotting or galloping leg keeps its length.
 * Written into, not made, as it runs for every animal every frame.
 */
export function swingFourLegs(
  gaits: Gaits,
  legs: readonly SwungLeg[],
  ms: number,
  moving: number,
  dt: number,
  s: LegSwing,
): LegSwing {
  const { walk: W, trot: T, gallop: G } = gaits,
    { walk, trot, gallop } = gaitMix(gaits.speeds, ms, s.mix),
    strideM = W.strideM * walk + T.strideM * trot + G.strideM * gallop;
  s.stride = (s.stride + (dt * TAU * ms) / strideM) % TAU;
  let reach = 0; // the share of a leg's length the most upright one reaches down
  for (let i = 0; i < legs.length; i++) {
    const a =
      (gaitAngle(W, s.stride, i) * walk + gaitAngle(T, s.stride, i) * trot + gaitAngle(G, s.stride, i) * gallop) *
      moving;
    legs[i].rotation.x = a;
    reach = Math.max(reach, Math.cos(a));
  }
  s.bob = (gaitBob(W, s.stride) * walk + gaitBob(T, s.stride) * trot + gaitBob(G, s.stride) * gallop) * moving;
  s.drop = legs[0].position.y * (1 - reach) * walk;
  return s;
}
