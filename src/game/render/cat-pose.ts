// A cat's pose (#1151): its legs step, trot and gallop, its tail shows its mood, its head turns to you, and it sits, cowers,
// stalks and leaps. Rendering only: reads the cat (src/game/cats.ts) and writes the bones of its skeleton (CatBone in
// cat-coats.ts), never the cat. Angles are radians about each bone's pivot, as three.js turns them: +x swings what hangs
// down forward and what stands up back, so a leg turned +x steps forward and the tail turned +x leans back; the body
// turned +x lifts its front, and the head turned +y looks to the cat's left.
import * as THREE from 'three';
import { CAT_BONES, CatBone } from '#game/cat-coats';
import { PetMove } from '#game/cat-petting';
import { WAND_STALK_MS } from '#game/cat-wand';
import { type Cat, CatState } from '#game/cats';
import { clamp, wrap } from '#world/math';
import { type Gait, type GaitMix, gaitAngle, gaitBob, gaitMix, ramp, TAU } from './four-legged-gait';
import { HUG_PITCH_RAD } from './petting';

const X_AXIS = new THREE.Vector3(1, 0, 0),
  Y_AXIS = new THREE.Vector3(0, 1, 0),
  _level = new THREE.Quaternion(),
  _turn = new THREE.Quaternion(),
  _tilt = new THREE.Quaternion(),
  _roll = new THREE.Quaternion();
const Z_AXIS = new THREE.Vector3(0, 0, 1);
/** `from` moved toward `to` at `rate` per second. */
const ease = (from: number, to: number, rate: number, dt: number) => from + (to - from) * Math.min(1, dt * rate);

// ---------- gaits ----------
const SPEED_EASE = 5; // the legs catch up with the cat's speed at this rate (per s): only the drawing eases, not where it is
// a walk becomes a trot above 1 m/s, and a trot a gallop above 2.5, each crossfaded over 0.2 m/s either side
const GAIT_SPEEDS = { trotFromMs: 1, gallopFromMs: 2.5, blendMs: 0.2 };
const _mix: GaitMix = { walk: 1, trot: 0, gallop: 0 };
const WALK: Gait = { strideM: 0.4, legs: [0.25, 0.75, 0, 0.5], swing: 0.35, bobM: 0.008, bobsPerStride: 2 },
  TROT: Gait = { strideM: 0.6, legs: [0, 0.5, 0.5, 0], swing: 0.5, bobM: 0.015, bobsPerStride: 2 },
  GALLOP: Gait = { strideM: 1.5, legs: [0.5, 0.6, 0, 0.1], swing: 0.9, bobM: 0.04, bobsPerStride: 1 };
// a galloping cat's back bunches as its paws gather under it and stretches as they reach out: its hips tip front up this
// far (rad), and its chest bends this far against them (rad), so it tips 0.12 the other way
const GALLOP_FLEX_HIPS = 0.08,
  GALLOP_FLEX_CHEST = 0.2,
  GALLOP_STRETCH = 0.4; // stretched out, its back stays nearly flat: this share of the bunching's bend
const MOVING_FROM_MS = 0.3; // below this speed the legs settle into the pose of what it's doing (m/s)
const TURN_ROLL = 0.05, // it leans into a turn by its turn still to make (rad) times its speed (m/s) times this,
  TURN_ROLL_MAX = 0.15; // at most this far (rad)

// ---------- poses: the hips' pitch and the chest's on top of it (rad), how far it drops (m, in the cat's own size), and
// its legs (front, hind; rad) ----------
const SIT_PITCH = 1, // its hips steep above the rump on the ground
  SIT_CHEST = -0.3, // and its chest leaning forward of them: its back one rounded curve, bulging out, never a dip
  SIT_DROP_M = 0.055, // its rump on the ground
  SIT_FRONT = -(SIT_PITCH + SIT_CHEST), // straight down under the raised chest
  SIT_HIND = 0.6; // folded forward along the ground, into the haunches
// a posed cat's legs reach from its hips to the ground (m, standing): a raised chest lifts the front hips higher, so the
// front legs stretch, as a sitting cat's legs look long, and a crouch lowers the hips, so the legs shorten, as if bent. A
// leg pointing more than this far from straight down (rad) is folded, and keeps its length; nearer straight down by
// LEG_FOLD_BLEND of the cosine it reaches fully. Where the hips are, from the
// body's pivot at the hind hips, and the front hips from the chest's pivot at the middle of the back (y, z; m):
const LEG_M = CAT_BONES[CatBone.LEG_FRONT_LEFT].at[1],
  LEG_REACH_MIN = 0.5,
  LEG_REACH_MAX = 2.5,
  LEG_FOLDED = Math.PI / 3,
  LEG_FOLD_BLEND = 0.3,
  CHEST_FROM_HIPS = [
    CAT_BONES[CatBone.CHEST].at[1] - CAT_BONES[CatBone.BODY].at[1],
    CAT_BONES[CatBone.CHEST].at[2] - CAT_BONES[CatBone.BODY].at[2],
  ],
  FRONT_HIPS_FROM_CHEST = [
    CAT_BONES[CatBone.LEG_FRONT_LEFT].at[1] - CAT_BONES[CatBone.CHEST].at[1],
    CAT_BONES[CatBone.LEG_FRONT_LEFT].at[2] - CAT_BONES[CatBone.CHEST].at[2],
  ];
/** how high a point (y, z) rises when turned `a` about x */
const turnedY = ([y, z]: readonly number[], a: number) => y * Math.cos(a) - z * Math.sin(a);
// a cat that has sat this long (s) settles, slowly, into a loaf: down on its belly, its paws folded under it, front
// paws back and hind paws forward (rad). It gets up at the usual rate
const LOAF_AFTER_S = 6,
  LOAF_DROP_M = 0.085, // its belly on the ground
  LOAF_FRONT = -1.5,
  LOAF_HIND = 1.5,
  LOAF_EASE = 1.5; // per s
// crouched, cowering or ready to leap: the legs tucked under the belly; a cower's squash itself is cat-meshes.ts's
const CROUCH_FRONT = -0.5,
  CROUCH_HIND = 0.6;
const STALK_PITCH = -0.05,
  STALK_CHEST = -0.12, // its chest low, its rear up
  STALK_DROP_M = 0.04,
  STALK_FRONT = 0.5; // reaching
const POSE_EASE = 6; // it sits, stands, crouches and gets up at this rate (per s)
// the butt wiggle before a pounce at Bulten: this long before it (s), the hind legs stamp in turn (rad) and the rump
// shimmies side to side (m) while the head holds still; it starts and stops at WIGGLE_EASE (per s), so it never pops
const WIGGLE_LEAD_S = 0.35,
  WIGGLE_HZ = 7,
  WIGGLE_LEG = 0.25,
  WIGGLE_SHIFT_M = 0.012,
  WIGGLE_EASE = 20,
  HEAD_FROM_CHEST_M = CAT_BONES[CatBone.CHEST].at[2] - CAT_BONES[CatBone.HEAD].at[2]; // its turn holds the head
// a leap (every hop): crouched until this share of it, then stretched out, front legs reaching, hind legs kicked back,
// and readied to land from LEAP_LAND_FROM
const LEAP_CROUCH_TO = 0.15,
  LEAP_CROUCH_DROP_M = 0.04,
  LEAP_CROUCH_CHEST = -0.2, // its back bunched to spring
  LEAP_PITCH = 0.3,
  LEAP_CHEST = 0.15, // and stretched long in the air
  LEAP_FRONT = 1.1,
  LEAP_HIND = -0.9,
  LEAP_LAND_FROM = 0.8,
  LEAP_LAND_FRONT = 0.4;

// ---------- petted (#2670) ----------
// stroked, it stands and pushes its back up into your hand: the hips tipped front up and the chest bent down against
// them, a hump at the middle of the back (rad)
const STROKED_PITCH = 0.12,
  STROKED_CHEST = -0.24;
// its head scratched, it sits and leans its head into your fingers: rolled to its side, dipped (rad)
const SCRATCHED_ROLL = 0.35,
  SCRATCHED_DIP = -0.2;
// swiping at your hand: it sits up on its haunches as your hand comes, its right paw cocked high, and bats at it three
// times, after your hand as it jerks back too (s). The paws' angles are in the world, from straight down towards you (rad),
// so they read the same however far it has reared
const SWIPE_FROM_S = -0.35,
  SWIPES = 3,
  SWIPE_EACH_S = 0.26,
  SWIPE_SLASH_SHARE = 0.35, // of a swat, the share it takes to slash down at your hand; the rest it cocks the paw again
  SWIPE_DOWN_S = 0.2, // the paw put down after the last swat (s)
  SWIPE_CHEST = 0.25, // its chest reared past sitting (rad)
  SWIPE_COCKED_RAD = 2.5, // the paw raised high above your hand
  SWIPE_SLASH_RAD = 1.3, // slashed down to it
  SWIPE_OUT_RAD = 1, // cocked out to its side
  SWIPE_ACROSS_RAD = -0.6, // and slashed in across your hand
  SWIPE_GUARD_RAD = 1.4, // its other paw held up in front of it
  SWIPE_HEAD_UP = 0.3; // its head pulled back (rad)
const SWIPE_END_S = SWIPES * SWIPE_EACH_S + SWIPE_DOWN_S; // its paws down again; it stalks you after, its tail lashing
// held over your shoulder (render/petting.ts): its front legs reaching over it, its hind legs tucked against you (rad)
const HELD_FRONT = 1.1,
  HELD_HIND = -0.1;

// ---------- head ----------
const HEAD_LOOK_M = 5, // it looks at you from this close (m)
  HEAD_LOOK_MAX_MS = 1.5, // while slower than this (m/s)
  HEAD_YAW_MAX = 1, // at most this far round (rad)
  HEAD_TILT_UP = 0.35, // and tips its head up to you this far when you're right by it (rad)
  HEAD_LEAD = 0.6, // otherwise it looks into its turns: this share of the turn still to make,
  HEAD_LEAD_MAX = 0.6, // at most this far (rad)
  HEAD_BEHIND = 2.2, // you're behind it past this (rad): it looks into its turns, rather than whip round for you
  HEAD_EASE = 6; // per s

// ---------- tail: four bones from the root to the hook (rad), its sway, and its puff ----------
/** What a cat's tail says. */
export const CatMood = {
  NEUTRAL: 'neutral', // a stray about its business: tail out behind, its end up
  FRIENDLY: 'friendly', // your own cat, or one at play: tail up, as modelled
  STALKING: 'stalking', // crouched for a pounce at Bulten: low, its end twitching
  SCARED: 'scared', // running, cowering or hiding: puffed up
} as const;
export type CatMood = (typeof CatMood)[keyof typeof CatMood];

/**
 * a tail's shape, root to hook: each bone's bend back (rad) and to the cat's left (rad), and its sway: how far (rad), how
 * often (Hz). As modelled, at 0, the root points straight back, the riser's two bones up and the hook forward: the root
 * bent back points down, the riser bent back lies out behind, and the hook bent back by π/2 carries on straight
 */
interface TailPose {
  back: readonly [number, number, number, number];
  left: readonly [number, number, number, number];
  sway: number;
  hz: number;
}
const STRAIGHT = Math.PI / 2; // the hook bent back this far carries the riser on, straight
const NO_BEND = [0, 0, 0, 0] as const;
const TAIL_FRIENDLY: TailPose = { back: [0.1, 0, 0, 0], left: NO_BEND, sway: 0.15, hz: 0.7 },
  TAIL_NEUTRAL: TailPose = { back: [0.4, 1, -0.6, -0.3], left: NO_BEND, sway: 0.2, hz: 1 }, // out behind, its end up
  TAIL_STALKING: TailPose = { back: [0.3, 1.3, 0.1, 1.2], left: NO_BEND, sway: 0.12, hz: 3 }, // low and flat, twitching
  TAIL_FLEEING: TailPose = { back: [0.2, 1.3, 0, STRAIGHT], left: NO_BEND, sway: 0, hz: 1 }, // straight out
  TAIL_COWERING: TailPose = { back: [1.2, 0.4, 0.2, STRAIGHT], left: [0.3, 0.8, 0.8, 0], sway: 0, hz: 1 }, // tucked round
  // out behind the rump along the ground, then curled round its left side toward its front paws
  TAIL_SITTING: TailPose = { back: [-0.4, 1.5, 1.2, STRAIGHT], left: [0.3, 1.5, 0.9, 0], sway: 0.1, hz: 0.5 },
  TAIL_LOAF: TailPose = { back: [0.9, 1.5, 0.3, STRAIGHT], left: [0.3, 1.2, 1, 1], sway: 0.05, hz: 0.3 }, // along its side
  TAIL_LEAPING: TailPose = { back: [0.3, 1.2, 0.1, STRAIGHT], left: NO_BEND, sway: 0, hz: 1 }, // streaming out behind
  TAIL_HELD: TailPose = { back: [0.3, 1.4, 0.1, STRAIGHT], left: NO_BEND, sway: 0.1, hz: 0.6 }; // hanging down from its tipped-up rump, held
// how a bone bends to the cat's left: the riser's bones stand along y, so they turn +z; the hook lies forward along −z,
// so it turns +y; the root tips to the side after it bends back, so it can point down and out (−z, after x)
const TAIL_SIDE_ON_Z = [true, true, true, false],
  TAIL_LEFT_SIGN = [-1, 1, 1, 1];
const TAIL_SWAY_SHARE = [0.3, 0.6, 0.9, 1], // each bone's share of the sway, root to hook: a wave that grows down the tail,
  TAIL_SWAY_LAG = 0.7; // each a little behind the one before (rad of the sway's cycle)
const TAIL_PUFF = 1.3, // a scared cat's tail is this many times as thick (and long)
  TAIL_EASE = 6, // its shape changes at this rate (per s)
  PUFF_EASE = 12, // it puffs up at this rate (per s)
  UNPUFF_EASE = 1.5; // and goes down this slowly

/** What a cat's tail says, from what it is doing. */
export function catMood(k: Pick<Cat, 'state' | 'speed' | 'owned' | 'ride' | 'dog' | 'pounce'>): CatMood {
  if (k.pounce) return CatMood.STALKING; // crouched to pounce when you play with it
  switch (k.state) {
    case CatState.FREEZE: // startled, before it bolts
    case CatState.FLEE:
    case CatState.COWER:
    case CatState.UNDER:
      return CatMood.SCARED;
    case CatState.ROMP:
      return k.dog.chasing || k.speed ? CatMood.FRIENDLY : CatMood.STALKING;
    case CatState.EPA:
      return CatMood.FRIENDLY;
    case CatState.PLAY:
      return k.speed > WAND_STALK_MS ? CatMood.FRIENDLY : CatMood.STALKING; // after the feather on your wand: creeping up on it, or running after it dragged behind you (#1906)
    case CatState.PET:
      return CatMood.FRIENDLY; // coming to you to be petted, and petted
    default:
      return k.owned || k.ride ? CatMood.FRIENDLY : CatMood.NEUTRAL;
  }
}

/** What a cat's pose reads besides the cat: where you are, and how far through its hop it's drawn (0 to 1; null when not hopping). */
export interface CatPoseInput {
  player: { readonly x: number; readonly z: number };
  hopP: number | null;
  /** the feather on your cat wand, while you play with this cat (cat-wand.ts) */
  toy: { readonly x: number; readonly z: number } | null;
  /** you petting this cat (cat-petting.ts): how, how far into it (s; below 0 before your hand gets there), and how far a
   * hugged one is up in your arms (0 to 1, render/petting.ts) */
  pet: { move: PetMove; s: number; lift: number } | null;
}

const LEGS = [CatBone.LEG_FRONT_LEFT, CatBone.LEG_FRONT_RIGHT, CatBone.LEG_HIND_LEFT, CatBone.LEG_HIND_RIGHT],
  TAIL = [CatBone.TAIL_ROOT, CatBone.TAIL_LOW, CatBone.TAIL_HIGH, CatBone.TAIL_HOOK];

/** Poses one cat's skeleton each frame, easing from one pose to the next. */
export class CatPose {
  private readonly bones: readonly THREE.Bone[];
  private readonly bodyY: number; // the body bone's height at rest (m)
  private speed = 0; // how fast the legs think it goes (m/s), easing after the cat's speed
  private stride = 0; // where in its stride it is (rad)
  private pitch = 0; // the hips' pose, and the chest's on top of it, without the gallop's flex (rad)
  private chest = 0;
  private roll = 0;
  private drop = 0; // m
  private readonly legs = [0, 0, 0, 0]; // the legs' pose, as they settle when it stops (rad)
  private headYaw = 0;
  private headTilt = 0;
  private headRoll = 0;
  private readonly tailBack = [0, 0, 0, 0];
  private readonly tailLeft = [0, 0, 0, 0];
  private sway = 0; // the tail's sway: how far (rad), how often (Hz), and where in it (rad)
  private swayHz = 1;
  private swayAt = 0;
  private puff = 1;
  private wiggleAt = 0; // rad
  private wiggle = 0; // how far into its wiggle, 0 to 1
  private sitS = 0; // how long it has sat still, on the ground (s)

  /** `bones` in CatBone's order. */
  constructor(bones: readonly THREE.Bone[]) {
    this.bones = bones;
    this.bodyY = bones[CatBone.BODY].position.y;
  }

  /** Poses the cat for this frame, `dt` s after the last. */
  update(k: Cat, dt: number, input: CatPoseInput) {
    const { bones } = this,
      riding = !!(k.ride && k.seat),
      hop = riding ? null : input.hopP,
      { pet } = input,
      held = !!pet && pet.lift > 0,
      angry = pet?.move === PetMove.SWIPED && pet.s > SWIPE_FROM_S,
      swiping = angry && pet.s < SWIPE_END_S,
      mood = angry ? CatMood.STALKING : catMood(k); // swiping at your hand, and after: its tail lashing
    if (hop === null) this.speed = ease(this.speed, k.speed, SPEED_EASE, dt); // held through a leap: it lands running
    const sp = this.speed,
      { walk, trot: trotOnly, gallop } = gaitMix(GAIT_SPEEDS, sp, _mix),
      strideM = WALK.strideM * walk + TROT.strideM * trotOnly + GALLOP.strideM * gallop,
      moving = hop === null ? ramp(sp, 0, MOVING_FROM_MS) : 0;
    this.stride = (this.stride + (dt * TAU * sp) / strideM) % TAU;

    // what it's doing, when it's not moving: the pose its legs and body settle into
    const sitting =
      riding || (k.state === CatState.SIT && !k.speed && !k.pounce) || (pet?.move === PetMove.HEAD_SCRATCH && !k.speed);
    this.sitS = sitting && !riding && hop === null ? this.sitS + dt : 0;
    const loafing = !pet && this.sitS > LOAF_AFTER_S,
      cowering = (k.state === CatState.COWER || k.state === CatState.UNDER || k.state === CatState.FREEZE) && !k.speed, // startled: it freezes low
      stalking = mood === CatMood.STALKING,
      // until it pounces: at Bulten in tag, or where it jumps when you play with it
      pounceIn = k.pounce ? k.pounce.s : k.dog.pounceS > 0 ? k.dog.pounceS : Infinity,
      wiggling = stalking && pounceIn < WIGGLE_LEAD_S;
    let pitch = 0,
      chest = 0,
      drop = 0,
      front = 0,
      hind = 0;
    if (held) {
      front = HELD_FRONT;
      hind = HELD_HIND;
    } else if (swiping) {
      pitch = SIT_PITCH;
      chest = SWIPE_CHEST;
      drop = SIT_DROP_M;
      hind = SIT_HIND;
    } else if (pet?.move === PetMove.STROKE && !k.speed) {
      pitch = STROKED_PITCH;
      chest = STROKED_CHEST;
    } else if (hop !== null) {
      // the leap: a crouch, a stretch, and the front legs out to land
      const crouched = hop < LEAP_CROUCH_TO,
        landing = hop >= LEAP_LAND_FROM;
      pitch = crouched ? 0 : LEAP_PITCH * Math.cos(hop * Math.PI);
      chest = crouched ? LEAP_CROUCH_CHEST : landing ? 0 : LEAP_CHEST;
      drop = crouched ? LEAP_CROUCH_DROP_M : 0;
      front = crouched ? CROUCH_FRONT : landing ? LEAP_LAND_FRONT : LEAP_FRONT;
      hind = crouched ? CROUCH_HIND : landing ? 0 : LEAP_HIND;
    } else if (loafing) {
      drop = LOAF_DROP_M;
      front = LOAF_FRONT;
      hind = LOAF_HIND;
    } else if (sitting) {
      pitch = SIT_PITCH;
      chest = SIT_CHEST;
      drop = SIT_DROP_M;
      front = SIT_FRONT;
      hind = SIT_HIND;
    } else if (cowering) {
      front = CROUCH_FRONT;
      hind = CROUCH_HIND;
    } else if (stalking) {
      pitch = STALK_PITCH;
      chest = STALK_CHEST;
      drop = STALK_DROP_M;
      front = STALK_FRONT;
    }
    const poseRate = hop !== null || swiping ? POSE_EASE * 3 : loafing ? LOAF_EASE : POSE_EASE; // a leap and a swipe are quick, a loaf slow
    this.pitch = ease(this.pitch, pitch, poseRate, dt);
    this.chest = ease(this.chest, chest, poseRate, dt);
    this.drop = ease(this.drop, drop, poseRate, dt);
    const legs = this.legs;
    legs[0] = legs[1] = ease(legs[0], front, poseRate, dt);
    legs[2] = legs[3] = ease(legs[2], hind, poseRate, dt);

    // the legs: the gait while it moves, its pose as it stops, and the wiggle's stamping
    this.wiggle = ease(this.wiggle, wiggling ? 1 : 0, WIGGLE_EASE, dt);
    this.wiggleAt = this.wiggle > 0.001 ? (this.wiggleAt + dt * TAU * WIGGLE_HZ) % TAU : 0;
    const shimmy = this.wiggle * Math.sin(this.wiggleAt),
      stamp = WIGGLE_LEG * shimmy;
    // how far each pair of legs reaches: from its hips, raised or lowered by the hips' and the chest's pose, to the ground
    const hindHipsY = this.bodyY - this.drop,
      frontHipsY =
        hindHipsY + turnedY(CHEST_FROM_HIPS, this.pitch) + turnedY(FRONT_HIPS_FROM_CHEST, this.pitch + this.chest),
      posed = hop === null && !held ? 1 - moving : 0; // a leaping or held cat's legs keep their length: it's off the ground
    for (let i = 0; i < 4; i++) {
      const g =
          gaitAngle(WALK, this.stride, i) * walk +
          gaitAngle(TROT, this.stride, i) * trotOnly +
          gaitAngle(GALLOP, this.stride, i) * gallop,
        front = i < 2,
        down = Math.cos((front ? this.pitch + this.chest : this.pitch) + legs[i]), // its share of its length that reaches down
        // a leg folding under the cat stops reaching for the ground gradually, or it would snap short as it passed
        // LEG_FOLDED: the reach fades out over the last LEG_FOLD_BLEND of `down` before it
        reach =
          1 +
          (clamp((front ? frontHipsY : hindHipsY) / (LEG_M * Math.max(down, 0.01)), LEG_REACH_MIN, LEG_REACH_MAX) - 1) *
            ramp(down, Math.cos(LEG_FOLDED), Math.cos(LEG_FOLDED) + LEG_FOLD_BLEND),
        bone = bones[LEGS[i]];
      bone.rotation.x = legs[i] * (1 - moving) + g * moving + (i === 2 ? stamp : i === 3 ? -stamp : 0);
      bone.scale.y = 1 + (reach - 1) * posed;
    }
    if (swiping) {
      // both front paws off the ground, at their length: the right one cocked, slashed and cocked again, then put down
      const reared = this.pitch + this.chest,
        u = pet.s, // since the first swat (s); before it, the wind-up
        n = Math.min(SWIPES, Math.max(0, u / SWIPE_EACH_S)),
        f = n % 1,
        slashed =
          n >= SWIPES ? 0 : f < SWIPE_SLASH_SHARE ? ramp(f, 0, SWIPE_SLASH_SHARE) : 1 - ramp(f, SWIPE_SLASH_SHARE, 1),
        cocked = ramp(pet.s, SWIPE_FROM_S, 0) * (1 - ramp(u, SWIPE_END_S - SWIPE_DOWN_S, SWIPE_END_S)),
        paw = bones[CatBone.LEG_FRONT_RIGHT],
        guard = bones[CatBone.LEG_FRONT_LEFT];
      paw.rotation.x =
        legs[1] + (SWIPE_COCKED_RAD + (SWIPE_SLASH_RAD - SWIPE_COCKED_RAD) * slashed - reared - legs[1]) * cocked;
      paw.rotation.z = (SWIPE_OUT_RAD + (SWIPE_ACROSS_RAD - SWIPE_OUT_RAD) * slashed) * cocked;
      guard.rotation.x = legs[0] + (SWIPE_GUARD_RAD - reared - legs[0]) * cocked;
      paw.scale.y = guard.scale.y = 1;
    } else bones[CatBone.LEG_FRONT_RIGHT].rotation.z = 0;

    // the body: its pose, the gallop's bunching and stretching, a lean into turns, the wiggle's roll, and a bob with each
    // step. At a gallop the paws gather under it as sin(stride) rises to 1 (GALLOP's legs), and its back bunches with them
    const turn = hop === null && !riding ? wrap(k.want - k.h) : 0;
    this.roll = ease(this.roll, -clamp(turn * sp * TURN_ROLL, -TURN_ROLL_MAX, TURN_ROLL_MAX), POSE_EASE, dt);
    const gather = Math.sin(this.stride),
      flex = (gather > 0 ? gather : gather * GALLOP_STRETCH) * gallop * moving,
      bob = (gaitBob(WALK, this.stride) * walk + gaitBob(TROT, this.stride) * trotOnly) * moving,
      body = bones[CatBone.BODY],
      hips = this.pitch + GALLOP_FLEX_HIPS * flex,
      chestBend = this.chest - GALLOP_FLEX_CHEST * flex;
    body.rotation.set(hips, 0, this.roll);
    // the wiggle shifts the rump aside and turns the chest back against it, so the head stays where it was
    body.position.x = WIGGLE_SHIFT_M * shimmy;
    body.position.y = this.bodyY - this.drop + bob + gaitBob(GALLOP, this.stride) * gallop * moving;
    bones[CatBone.CHEST].rotation.set(chestBend, (WIGGLE_SHIFT_M / HEAD_FROM_CHEST_M) * shimmy, 0);

    // held over your shoulder, its whole mesh is tipped up (cat-meshes.ts): the head is held level against that too
    this.poseHead(k, input, sp, turn, hips + chestBend + (held ? HUG_PITCH_RAD * pet.lift : 0), dt);
    this.poseTail(k, mood, sitting, loafing, hop, dt, held);
  }

  // the head: to you when you're close and it's calm, to Bulten when it's scared of him or stalking him, else into its turns
  // `chestPitch` is how far the chest is tipped up, which the head is held level against
  private poseHead(k: Cat, input: CatPoseInput, sp: number, turn: number, chestPitch: number, dt: number) {
    const { player } = input,
      // its eyes on Bulten when he scares it or they play, on the feather when you play with the wand, and on where it
      // will land when it crouches to pounce
      { toy } = input,
      watchesDog = k.state === CatState.COWER || k.state === CatState.UNDER || k.state === CatState.ROMP,
      watches = watchesDog || toy !== null || k.pounce !== null,
      calm =
        k.state === CatState.SIT ||
        k.state === CatState.WALK ||
        k.state === CatState.FOLLOW ||
        k.state === CatState.PET,
      tx = k.pounce ? k.pounce.x : toy ? toy.x : watchesDog ? k.dog.x : player.x,
      tz = k.pounce ? k.pounce.z : toy ? toy.z : watchesDog ? k.dog.z : player.z,
      d = Math.hypot(tx - k.x, tz - k.z);
    // headings turn the other way to the head's +y: h looks along (sin h, −cos h), and a larger h is to its right
    let yaw = -clamp(turn * HEAD_LEAD, -HEAD_LEAD_MAX, HEAD_LEAD_MAX),
      tilt = 0;
    const toward = wrap(Math.atan2(tx - k.x, -(tz - k.z)) - k.h);
    if (
      input.hopP === null &&
      Math.abs(toward) < HEAD_BEHIND &&
      (watches || (calm && sp < HEAD_LOOK_MAX_MS && d < HEAD_LOOK_M))
    ) {
      yaw = -clamp(toward, -HEAD_YAW_MAX, HEAD_YAW_MAX);
      if (!watches) tilt = HEAD_TILT_UP * (1 - d / HEAD_LOOK_M);
    }
    const scratched = input.pet?.move === PetMove.HEAD_SCRATCH && input.pet.s > 0;
    if (scratched) tilt = SCRATCHED_DIP;
    if (input.pet?.move === PetMove.SWIPED && input.pet.s > SWIPE_FROM_S && input.pet.s < SWIPE_END_S)
      tilt = SWIPE_HEAD_UP;
    if (input.pet && input.pet.lift > 0) yaw = tilt = 0; // held over your shoulder: it looks back past you
    this.headYaw = ease(this.headYaw, yaw, HEAD_EASE, dt);
    this.headTilt = ease(this.headTilt, tilt, HEAD_EASE, dt);
    this.headRoll = ease(this.headRoll, scratched ? SCRATCHED_ROLL : 0, HEAD_EASE, dt);
    // held level against the chest's pitch, so a sitting or galloping cat still looks ahead, then turned about the upright
    // that leaves it, not about the tipped chest's, and only then tilted up about its own sideways axis: tilted first, the
    // turn would roll it
    _level.setFromAxisAngle(X_AXIS, -chestPitch);
    _turn.setFromAxisAngle(Y_AXIS, this.headYaw);
    _tilt.setFromAxisAngle(X_AXIS, this.headTilt);
    _roll.setFromAxisAngle(Z_AXIS, this.headRoll);
    this.bones[CatBone.HEAD].quaternion.copy(_level).multiply(_turn).multiply(_tilt).multiply(_roll);
  }

  // the tail: its mood's shape, a wave down it, and its puff
  private poseTail(
    k: Cat,
    mood: CatMood,
    sitting: boolean,
    loafing: boolean,
    hop: number | null,
    dt: number,
    held: boolean,
  ) {
    const tail = held
      ? TAIL_HELD
      : hop !== null
        ? TAIL_LEAPING
        : loafing && mood !== CatMood.SCARED
          ? TAIL_LOAF
          : sitting && mood !== CatMood.SCARED
            ? TAIL_SITTING
            : mood === CatMood.SCARED
              ? k.state === CatState.FLEE || k.speed
                ? TAIL_FLEEING
                : TAIL_COWERING
              : mood === CatMood.STALKING
                ? TAIL_STALKING
                : mood === CatMood.FRIENDLY
                  ? TAIL_FRIENDLY
                  : TAIL_NEUTRAL;
    this.sway = ease(this.sway, tail.sway, TAIL_EASE, dt);
    this.swayHz = ease(this.swayHz, tail.hz, TAIL_EASE, dt);
    this.swayAt = (this.swayAt + dt * TAU * this.swayHz) % TAU;
    const puffed = mood === CatMood.SCARED ? TAIL_PUFF : 1;
    this.puff = ease(this.puff, puffed, puffed > this.puff ? PUFF_EASE : UNPUFF_EASE, dt);
    for (let i = 0; i < 4; i++) {
      this.tailBack[i] = ease(this.tailBack[i], tail.back[i], TAIL_EASE, dt);
      this.tailLeft[i] = ease(this.tailLeft[i], tail.left[i], TAIL_EASE, dt);
      const side =
        TAIL_LEFT_SIGN[i] * this.tailLeft[i] +
        this.sway * TAIL_SWAY_SHARE[i] * Math.sin(this.swayAt - i * TAIL_SWAY_LAG);
      // the riser's bones and the hook bend to the side first, in their own frame, then back ('XYZ' applies z, y, then
      // x); the root bends back first, then to the side ('ZXY')
      const bone = this.bones[TAIL[i]];
      if (i === 0) bone.rotation.set(this.tailBack[i], 0, side, 'ZXY');
      else if (TAIL_SIDE_ON_Z[i]) bone.rotation.set(this.tailBack[i], 0, side, 'XYZ');
      else bone.rotation.set(this.tailBack[i], side, 0, 'XYZ');
    }
    this.bones[CatBone.TAIL_ROOT].scale.setScalar(this.puff);
  }
}
