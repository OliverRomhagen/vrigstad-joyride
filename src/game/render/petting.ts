// Petting a cat, as drawn (#2670): from the pet's timeline (cat-petting.ts), how far you crouch, where your right hand
// goes on the cat and how much it is there, and how far a hugged cat is lifted to your chest. Rendering only: read by the
// player's pose (player-pose.ts) and the cat meshes (cat-meshes.ts), which share these curves so hand and cat agree.
import * as THREE from 'three';
import { CAT_BONES, CatBone } from '#game/cat-coats';
import { PET_MOVE_S, PET_REACH_S, PetMove, type Petting, petMoveS } from '#game/cat-petting';
import { ramp } from './four-legged-gait';

const CROUCH_IN_S = 0.3; // you crouch this quickly after E (s)
// down on your haunches, past a sneak's crouch (player-pose.ts's crouch at 1): the shoulder low enough over the cat that
// the hand gets to its back with the elbow bent, not at the end of a straight arm
const PET_CROUCH = 1.2;
const STROKE_S = 0.6; // one stroke down the back and the hand brought back over it (s)
const STROKES = 3,
  STROKE_DOWN_SHARE = 0.6, // of a stroke, the share the hand is on the back; the rest it is lifted back to the neck
  LIFT_OFF_S = 0.3; // the hand lifted off at the end (s)
const SCRATCH_HZ = 3, // the fingers working behind the ears (per s)
  SCRATCH_M = 0.02, // and how far (m)
  SCRATCH_IN_S = 0.15; // the scratch grows to that over this long from the beat (s)
const SWIPE_HIT_S = 0.1, // your hand stays out until the first swat lands on it (s, cat-pose.ts's swipe),
  SWIPE_BACK_S = 0.12; // then is snatched back this quickly (s)
// the hug: lifted to your chest, held, and put down (s into its move)
const HUG_UP_S = 0.6,
  HUG_DOWN_FROM_S = PET_MOVE_S[PetMove.HUG] - 0.6;
/** where a hugged cat is held, over your shoulder: its rump on your forearms this far ahead of your feet, to the right
 * and up (m), and tipped up this far (rad), its front paws over your right shoulder and its head looking back past
 * yours, at the camera behind you */
export const HUG_AHEAD_M = 0.24,
  HUG_RIGHT_M = 0.2,
  HUG_UP_M = 1.15,
  HUG_PITCH_RAD = 0.62;
const CLEAR_M = 0.03; // the hand rests this far above the cat's fur: the arm is a box with no fingers

// points on a standing cat, in its own frame at its parts' size (m): its neck, rump, behind its ears and over its head,
// from its skeleton (cat-coats.ts)
const HEAD = CAT_BONES[CatBone.HEAD].at,
  BACK_Y = CAT_BONES[CatBone.CHEST].at[1] + 0.07, // the top of its back
  NECK: readonly number[] = [0, BACK_Y, HEAD[2] + 0.1],
  RUMP: readonly number[] = [0, BACK_Y - 0.01, CAT_BONES[CatBone.TAIL_ROOT].at[2] - 0.03],
  EARS: readonly number[] = [0, HEAD[1] + 0.07, HEAD[2] + 0.03],
  OVER_HEAD: readonly number[] = [0, HEAD[1] + 0.16, HEAD[2]];

/** A pet as drawn this frame. */
export interface PetDrawn {
  /** how far you are crouched, 0 standing, 1 a sneak's crouch, past it on your haunches */
  crouch: number;
  /** how much your right hand is on its point on the cat, 0 at your side to 1 */
  reach: number;
  /** that point, in the world (m) */
  hand: THREE.Vector3;
  /** both arms round the hugged cat, 0 to 1 */
  cradle: number;
  /** a treat in your hand, held out under its nose until you reach for it */
  treat: boolean;
  /** your hand snatched back from a swipe, 0 to 1 */
  snatched: number;
}

const _pt = [0, 0, 0]; // a point on the cat worked out this frame: no allocation
const at = (x: number, y: number, z: number) => {
  _pt[0] = x;
  _pt[1] = y;
  _pt[2] = z;
  return _pt;
};

/** A pet as drawn, to be filled in each frame by petDrawn. */
export const newPetDrawn = (): PetDrawn => ({
  crouch: 0,
  reach: 0,
  hand: new THREE.Vector3(),
  cradle: 0,
  treat: false,
  snatched: 0,
});

/** How far a hugged cat is up in your arms, 0 on the ground to 1 at your chest. */
export function hugLift(p: Pick<Petting, 'move' | 't' | 'treat'>) {
  if (p.move !== PetMove.HUG) return 0;
  const s = petMoveS(p);
  return ramp(s, 0, HUG_UP_S) * (1 - ramp(s, HUG_DOWN_FROM_S, PET_MOVE_S[PetMove.HUG]));
}

/** The pet `p` as drawn, into `out`, with the cat `size` times its parts' size on ground `groundY` (m). */
export function petDrawn(p: Petting, size: number, groundY: number, out: PetDrawn): PetDrawn {
  const s = petMoveS(p),
    since = p.waitS + p.t, // since E (s)
    reachIn = ramp(s, -PET_REACH_S, 0),
    { move } = p,
    end = PET_MOVE_S[move];
  let point = NECK,
    lift = 0, // the hand above the point (m, in the cat's size)
    reach = reachIn;
  out.crouch = PET_CROUCH * ramp(since, 0, CROUCH_IN_S);
  out.cradle = 0;
  out.snatched = 0;
  out.treat = p.treat && p.came && s < -PET_REACH_S; // held out under its nose, then put away as you reach for it
  switch (move) {
    case PetMove.STROKE: {
      if (s > 0) {
        const n = Math.min(STROKES - 1e-6, s / STROKE_S),
          u = n % 1;
        if (u < STROKE_DOWN_SHARE) {
          // down the back, the cat's own lean into it lifting the hand a little in the middle (cat-pose.ts)
          const k = ramp(u, 0, STROKE_DOWN_SHARE);
          point = at(0, NECK[1] + (RUMP[1] - NECK[1]) * k, NECK[2] + (RUMP[2] - NECK[2]) * k);
        } else {
          // lifted back over it to the neck
          const k = ramp(u, STROKE_DOWN_SHARE, 1);
          lift = 0.06 * Math.sin(Math.PI * k);
          point = at(0, RUMP[1] + (NECK[1] - RUMP[1]) * k, RUMP[2] + (NECK[2] - RUMP[2]) * k);
        }
        reach = 1 - ramp(s, end - LIFT_OFF_S, end);
        if (s > STROKES * STROKE_S) lift = 0.08 * ramp(s, STROKES * STROKE_S, end);
      }
      break;
    }
    case PetMove.HEAD_SCRATCH: {
      point = EARS;
      if (s > 0) {
        // round EARS, growing from where the reach put the hand, so it doesn't jump at the beat
        const r = SCRATCH_M * ramp(s, 0, SCRATCH_IN_S);
        point = at(
          r * Math.sin(Math.PI * 2 * SCRATCH_HZ * s),
          EARS[1],
          EARS[2] + r * Math.cos(Math.PI * 2 * SCRATCH_HZ * s),
        );
        reach = 1 - ramp(s, end - LIFT_OFF_S, end);
      }
      break;
    }
    case PetMove.HUG: {
      // reached for, then both arms round it as you stand with it, and down again
      point = NECK;
      const held = hugLift(p);
      if (s > 0) {
        out.cradle = Math.max(held, s < HUG_UP_S ? ramp(s, 0, HUG_UP_S / 2) : 0);
        reach = 1 - out.cradle;
        out.crouch = PET_CROUCH * (1 - held);
      }
      break;
    }
    case PetMove.SWIPED: {
      point = OVER_HEAD;
      if (s > 0) {
        out.snatched = 1 - ramp(s, end - 0.3, end);
        reach = 1 - ramp(s, SWIPE_HIT_S, SWIPE_HIT_S + SWIPE_BACK_S);
      }
      break;
    }
    case PetMove.BOLTED: {
      point = OVER_HEAD;
      if (s > 0) reach = 1 - ramp(s, 0.15, end); // held out a moment over where it was
      break;
    }
  }
  if (p.treat && p.came && s < 0) {
    // held out under its nose (over its head, a little in front), then moved over the reach to where the pet lands
    const k = reachIn;
    point = at(
      OVER_HEAD[0] + (point[0] - OVER_HEAD[0]) * k,
      OVER_HEAD[1] + (point[1] - OVER_HEAD[1]) * k,
      OVER_HEAD[2] + (point[2] - OVER_HEAD[2]) * k,
    );
    lift = -0.06 * (1 - k);
    reach = ramp(p.t, 0, 0.3);
  }
  // the point on the cat where it stood once it came, turned as it faces (its +z points back, as its mesh's)
  const lx = point[0] * size,
    ly = (point[1] + lift + CLEAR_M) * size,
    lz = point[2] * size,
    sh = Math.sin(p.h),
    ch = Math.cos(p.h);
  out.hand.set(p.x + lx * ch - lz * sh, groundY + ly, p.z + lx * sh + lz * ch);
  out.reach = reach;
  return out;
}
