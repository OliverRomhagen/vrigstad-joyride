// How a four-legged animal's legs step: a walk, a trot and a gallop, each a stride its legs swing through at their own
// places, crossfaded by speed. Made for the cats (cat-pose.ts, #1151). Rendering only: angles are radians about each leg's
// hip, +x swinging it forward.
import { clamp } from '#world/math';

export const TAU = Math.PI * 2;

/** 0 below `a`, 1 above `b`, eased between (smoothstep). */
export const ramp = (v: number, a: number, b: number) => {
  const u = clamp((v - a) / (b - a), 0, 1);
  return u * u * (3 - 2 * u);
};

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
