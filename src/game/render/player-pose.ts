// The player's pose: the arms and legs while walking, jumping or playing an emote (#296). Rendering only: reads the
// walk phase or the emote and its time, writes the limbs, and says how the loop should lift, lean and turn the body.
// Angles are radians. An arm or leg turned +x swings forward; the right arm turned +z (the left −z) swings out to the side.
import * as THREE from 'three';
import { SKIN } from '#game/appearance-colours';
import { EmoteId, emoteSecs } from '#game/emotes';
import { MELEE_MOVES, MeleeMove } from '#game/sim/melee';
import { boxGeo, type Person, paintMat } from './models';
import { ELBOW_M } from './person-body';
import { HUG_AHEAD_M, HUG_RIGHT_M, HUG_UP_M, type PetDrawn } from './petting';
import { heldModel } from './pickup-props';
import { WORN_FLAG } from './worn-items';

/**
 * How the loop places the body: `lift` (m) on top of the jump, `lean` forward (−) or back (+), `twist` added to the
 * heading, and `ahead` (m) the feet moved along it, so a body hunched about its feet stays over where you stand.
 */
interface BodyPlacement {
  lift: number;
  lean: number;
  twist: number;
  ahead: number;
}
const _at: BodyPlacement = { lift: 0, lean: 0, twist: 0, ahead: 0 }; // returned every frame: no allocation
/** the box person's hip over its feet (m, person-body.ts): where it sits on a saddle (horse-meshes.ts) */
export const HIP_M = 0.8;
// Crouched, as the box person can without knees: the legs shorter, the body hunched forward about the feet and the legs
// and arms turned back by as much, so the legs hang straight and the arms keep their aim. Its height comes down by the
// rules' CROUCH_DROP_M (player.ts): hip 0.8 m × CROUCH_LEG_K, then 1.03 m of body at CROUCH_LEAN_RAD, 1.23 m in all
const CROUCH_LEG_K = 0.5,
  CROUCH_LEAN_RAD = 0.63,
  CROUCH_MIDDLE_M = 1.3; // the body's middle along it from the feet: moved back over where you stand as it hunches
const TAU = Math.PI * 2;
/** treading water, your feet are drawn this far under the surface (m, scaled to the body): the shoulders (1.42 m) just out */
export const TREAD_FEET_M = 1.35;
/** into and out of swimming, and from treading water into the stroke, a drawn body eases at this rate: 90% in about 0.3 s */
export const SWIM_EASE_PER_S = 8;
const SWIM_LEAN_RAD = 0.55, // into the breaststroke, the body leans this far forward, 32°: further tips the box head face down
  SWIM_DIP_M = 0.1, // and rides this much lower in it than the shoulders' line, so the back is under and the head out
  SWIM_MIDDLE_M = 0.9, // the body's middle along it from the feet, kept over where you are as it leans
  SWIM_REACH_RAD = 1.5, // the arms reach forward along the surface, from hanging, in the water's frame
  SWIM_PULL_RAD = 0.9, // and pull back down to this, under the chest, as the elbows bend
  SWIM_ELBOW_RAD = 1, // by this much, bringing the hands together under the chin, under the surface
  TREAD_SCULL_PER_S = 7; // treading water, the hands scull and the legs pedal at about 1.1 a second
// astride a horse: the legs forward, and out down its barrel, 0.64 m across, from the hips; the arms forward to the reins
// and a little in; the body leaning forward, more at a gallop (rad; − leans forward, as `lean`)
const RIDE_LEG_RAD = 0.35,
  RIDE_LEG_OUT_RAD = 0.5,
  RIDE_ARM_RAD = 0.9,
  RIDE_ARM_IN_RAD = 0.15,
  RIDE_LEAN_RAD = -0.08,
  RIDE_GALLOP_LEAN_RAD = -0.22;
// Diving (#2603): straight, the arms reach over the head and the legs keep together. Tucked into a ball: the body curls
// forward, so the head goes down and the back rounds; the legs, folded to this share of their length (the box person has
// no knees), come up to the chest; and the arms reach down round the shins, the elbows bent and the hands in together
const DIVE_ARM_RAD = 2.95,
  TUCK_CURL_RAD = 1.3,
  TUCK_LEG_RAD = 2.8,
  TUCK_LEG_K = 0.55,
  TUCK_ARM_RAD = 0.9,
  TUCK_ARM_IN_RAD = 0.5,
  TUCK_ELBOW_RAD = 1.2;
const X_AXIS = new THREE.Vector3(1, 0, 0),
  Y_AXIS = new THREE.Vector3(0, 1, 0),
  _yaw = new THREE.Quaternion(),
  _turn = new THREE.Quaternion();
const LYING_LIFT_M = 0.15; // knocked flat on your back, the body lifts by about half its depth, so it lies on the ground
/**
 * Carrying a held item (#339), as you would a shovel you're about to swing: in the right hand at your side, the hand round
 * the shaft, which runs at this angle in the body's own frame whatever the arm does, down and forward, the blade low in
 * front of your right foot and the grip up behind your hand. The left arm walks free.
 */
const CARRY_DIR = new THREE.Vector3(0.06, -0.88, -0.47).normalize();
const CARRY_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), CARRY_DIR); // a model lies along −z from its grip
const CARRY_ARM_RAD = 0.22, // the right arm a little forward, the hand by your hip
  CARRY_ARM_OUT_RAD = 0.1, // and a little out, so the shaft clears your leg
  CARRY_SWAY_RAD = 0.08; // its swing as you walk: small, so the item doesn't rock
const _along = new THREE.Vector3(),
  _aim = new THREE.Vector3(),
  _aimAt = new THREE.Vector3(),
  _bendAxis = new THREE.Vector3(),
  _upper = new THREE.Vector3(),
  _out = new THREE.Vector3(),
  _across = new THREE.Vector3(),
  _basis = new THREE.Matrix4(),
  _armQ = new THREE.Quaternion();
/** where an elbow points, in the body's own frame (+x right, −z ahead): a hand reaching ahead and down, out, down and
 * back, as an arm reaching for a cat holds it; an arm across the chest, ahead of it, so it never goes through you */
const ELBOW_BACK = new THREE.Vector3(0.3, -0.7, 0.7).normalize(),
  ELBOW_AHEAD = new THREE.Vector3(-0.3, -0.3, -1).normalize();
/**
 * a hugged cat (#2670), held over your right shoulder (render/petting.ts), in the body's own frame (m; +x right, −z
 * ahead): the right hand under its rump, from outside it, and the left hand on its near flank, the arm across the front
 * of your chest, in reach with the elbow bent
 */
const HUG_RIGHT_AT = new THREE.Vector3(HUG_RIGHT_M + 0.12, HUG_UP_M - 0.08, -HUG_AHEAD_M - 0.04),
  HUG_LEFT_AT = new THREE.Vector3(HUG_RIGHT_M - 0.08, HUG_UP_M + 0.12, -HUG_AHEAD_M + 0.02);
/** the elbow bent no tighter than this (rad): a hand on its own shoulder */
const ELBOW_MOST_RAD = 2.6;
/** Swinging the shovel (#341): the shaft runs on from the arms, both hands on it, raised high in front of your head and brought down before you */
const SWING_HELD_Q = new THREE.Quaternion().setFromUnitVectors(
  new THREE.Vector3(0, 0, -1),
  new THREE.Vector3(0, -1, 0),
); // along the arm
const SWING_UP_RAD = 2.6, // the wind-up: the arms raised high, a little in front of straight up (π)
  SWING_LOW_RAD = 1.2, // brought down in front, where the hit lands
  SWING_IN_RAD = 0.58, // each arm in toward the other once raised, so both hands meet on the shaft: asin(0.33 / 0.6)
  SWING_IN_FULL_RAD = 1, // how far raised past hanging (rad) the arms are fully turned in: hanging, they'd go into the belly
  SWING_WIND_SHARE = 0.6, // of the time to the hit, the wind-up's share; the rest is the strike, quick
  SWING_TWIST_RAD = 0.35; // the body turns into the wind-up and through the strike
const SHOVE_REACH_RAD = 1.35, // how far forward both arms thrust, from hanging
  KICK_LEG_RAD = 1.4; // the kicking leg's swing forward
const smooth = (x: number) => x * x * (3 - 2 * x);
const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const clamp1 = (x: number) => Math.min(1, Math.max(-1, x));
// a move's push out and back: 0 at the start, 1 at the hit, 0 again at the end, eased
const strikeOf = (k: number, hitAt: number) => (k < hitAt ? smooth(k / hitAt) : 1 - smooth((k - hitAt) / (1 - hitAt)));
/** where an arm's hand is, along its own −y from the shoulder, as its hand frame (models.ts) measures: the bottom of its forearm's box */
const handY = (forearm: THREE.Mesh) => {
  const g = forearm.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  return g.boundingBox!.min.y - ELBOW_M;
};
/** 0 before `a` s, 1 after `b` s, eased in and out between them (smoothstep). */
const ramp = (t: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

// walking with something in your right hand (an item carried, the cat wand): how far the legs swing, `phase` along the walk
// cycle, and the free left arm against them (rad), and how much the body bobs (m), a little less than walking empty-handed
const strideOf = (phase: number, air: boolean) => (air ? 0.5 : Math.sin(phase) * 0.75),
  freeArmOf = (stride: number, air: boolean) => (air ? 2.4 : -stride * 0.8),
  carryBobOf = (phase: number, air: boolean) => (air ? 0 : Math.abs(Math.sin(phase)) * 0.04);

export class PlayerPose {
  private readonly m: Person;
  private readonly finger: THREE.Mesh; // a fist with the middle finger up, on the right hand: only for the finger
  private readonly transmitter: THREE.Mesh; // a toy's remote, in the right hand: only while you steer one
  private readonly treat: THREE.Mesh; // a cat treat, in the right hand: only while you hold it out to a cat (#2670)
  // the item you carry, in the right hand: only in carry. Made here, empty, so copies of the player made before you
  // first carry anything have it too (player-copy.ts); carry gives it the item's geometry
  private readonly held: THREE.Mesh;
  private heldItem: string | null = null; // whose geometry `held` has

  /** `calm` (the reduced-motion query): treading water doesn't bob, and sculls slower */
  constructor(
    m: Person,
    private readonly calm: { readonly matches: boolean },
  ) {
    this.m = m;
    this.finger = new THREE.Mesh(
      boxGeo([
        [0.13, 0.12, 0.13, 0, -0.66, 0, SKIN],
        [0.05, 0.16, 0.05, 0, -0.8, 0, SKIN],
      ]),
      paintMat,
    );
    this.finger.visible = false;
    m.hands![1].add(this.finger);
    // a two-stick transmitter, held level in front of you: its case, two sticks and the aerial. In the right arm's own
    // frame, which points down to the hand; the pose swings the arm forward, so the case is tilted back to lie level
    this.transmitter = new THREE.Mesh(
      boxGeo([
        [0.24, 0.05, 0.15, 0.09, -0.7, 0, '#2b2d33'],
        [0.02, 0.05, 0.02, 0.03, -0.66, 0.02, '#d8d8d8'],
        [0.02, 0.05, 0.02, 0.15, -0.66, 0.02, '#d8d8d8'],
        [0.012, 0.012, 0.28, 0.17, -0.7, -0.2, '#18181a'],
      ]),
      paintMat,
    );
    this.transmitter.visible = false;
    m.hands![1].add(this.transmitter);
    this.treat = new THREE.Mesh(boxGeo([[0.06, 0.04, 0.05, 0, -0.69, -0.03, '#9a6232']]), paintMat);
    this.treat.visible = false;
    this.treat.castShadow = false; // too small to see one
    m.hands![1].add(this.treat);
    this.held = new THREE.Mesh(new THREE.BufferGeometry(), paintMat);
    this.held.visible = false;
    this.held.castShadow = false; // the blob shadow covers it
    this.held.userData[WORN_FLAG] = true; // copies of the player keep it, and follow its visible (player-copy.ts)
    m.hands![1].add(this.held);
  }

  /** Walking: arms swing against the legs and the body bobs. In the air: legs apart and both arms up. */
  walk(phase: number, air: boolean) {
    this.transmitter.visible = false;
    this.held.visible = false;
    const sw = air ? 0.5 : Math.sin(phase) * 0.75;
    this.limbs(sw, -sw, air ? 2.4 : -sw * 0.8, 0, air ? 2.4 : sw * 0.8, 0);
    this.finger.visible = false;
    return this.body(air ? 0 : Math.abs(Math.sin(phase)) * 0.05, 0, 0);
  }

  /** Climbing a ladder (#2603), facing it: the arms reach up hand over hand, and the legs step up against them, by `phase`. */
  climb(phase: number) {
    this.transmitter.visible = this.held.visible = this.finger.visible = false;
    const s = Math.sin(phase);
    this.limbs(0.45 + 0.35 * s, 0.45 - 0.35 * s, 2.7 - 0.3 * s, -0.1, 2.7 + 0.3 * s, 0.1);
    return this.body(0, -0.12, 0); // a little into the ladder's lean
  }

  /** Diving (#2603): straight, or `tucked` into a ball, curled forward by the lean. The body is turned by diveTurn. */
  dive(tucked: boolean) {
    this.transmitter.visible = this.held.visible = this.finger.visible = false;
    const { legs, forearms } = this.m;
    if (tucked) {
      this.limbs(TUCK_LEG_RAD, TUCK_LEG_RAD, TUCK_ARM_RAD, TUCK_ARM_IN_RAD, TUCK_ARM_RAD, -TUCK_ARM_IN_RAD);
      for (const f of forearms ?? []) f.rotation.x = TUCK_ELBOW_RAD;
    } else this.limbs(0, 0, DIVE_ARM_RAD, -0.1, DIVE_ARM_RAD, 0.1);
    legs[0].scale.y = legs[1].scale.y = tucked ? TUCK_LEG_K : 1;
    return this.body(0, tucked ? TUCK_CURL_RAD : 0, 0);
  }

  /**
   * Turns the body for a dive (#2603): facing `yaw` (three's rotation.y), somersaulted `pitch` forward and twisted
   * `twist` to the right about its own length, all about its middle, `middle` m over its feet, which is put at (x, y, z).
   */
  diveTurn(x: number, y: number, z: number, yaw: number, pitch: number, twist: number, middle: number) {
    const m = this.m;
    m.quaternion
      .copy(_yaw.setFromAxisAngle(Y_AXIS, yaw))
      .multiply(_turn.setFromAxisAngle(X_AXIS, -pitch))
      .multiply(_turn.setFromAxisAngle(Y_AXIS, -twist));
    _along.set(0, middle, 0).applyQuaternion(m.quaternion);
    m.position.set(x - _along.x, y - _along.y, z - _along.z);
  }

  /** `t` s into the emote. Loops repeat on their own beat; the others ease in and out over their length in EMOTES. */
  emote(id: EmoteId, t: number) {
    this.finger.visible = id === EmoteId.FINGER;
    this.transmitter.visible = false;
    this.held.visible = false;
    const ease = Math.min(1, t / 0.25);
    switch (id) {
      case EmoteId.DANCE: {
        const s = Math.sin(TAU * 2 * t); // two beats a second
        this.limbs(0.25 * s, -0.25 * s, 2.5 + 0.5 * s, -0.35, 2.5 - 0.5 * s, 0.35);
        return this.body(0.06 * Math.abs(s), 0, 0.35 * Math.cos(TAU * t));
      }
      case EmoteId.KISS: {
        // the hand to the mouth, a beat, then flung up, forward and out as the body turns into it, and lowered again by the
        // end of its 1.6 s. The arm has no elbow, so it shortens to reach the lips (0.36 m from the shoulder): a bent arm, seen end on
        const mouth = ramp(t, 0, 0.4),
          fling = ramp(t, 0.6, 0.85),
          held = 1 - ramp(t, 1, 1.6);
        this.limbs(
          0,
          0,
          0,
          0,
          (2.36 * mouth - 0.16 * fling) * held,
          (-0.89 * mouth + 1.44 * fling) * held,
          1 - 0.4 * mouth * (1 - fling),
        );
        return this.body(0.03 * fling * held, (-0.07 * mouth + 0.15 * fling) * held, 0.15 * fling * held);
      }
      case EmoteId.FINGER: {
        this.limbs(0, 0, -0.2, -0.4 * ease, ease * (2.5 + 0.1 * Math.sin(8 * t)), 0); // up and forward, so the finger points up
        return this.body(0, 0.08 * ease, 0);
      }
      case EmoteId.TWERK: {
        // leaning forward from the feet with the legs turned back near upright; the hips then sit 0.1 m low, so lift them
        const s = Math.sin(TAU * 3 * t);
        this.limbs(0.55 + 0.1 * s, 0.55 - 0.1 * s, 0.9, -0.1, 0.9, 0.1);
        return this.body(0.1 + 0.04 * Math.abs(s), -0.5, 0.15 * s);
      }
      case EmoteId.WAVE: {
        this.limbs(0, 0, 0, 0, 0, ease * (2.7 + 0.35 * Math.sin(10 * t)));
        return this.body(0, 0, 0);
      }
      case EmoteId.SHRUG: {
        const b = Math.sin((Math.PI * t) / emoteSecs(EmoteId.SHRUG)); // up and down again over its length
        this.limbs(0, 0, 0.5 * b, -0.6 * b, 0.5 * b, 0.6 * b);
        return this.body(0.03 * b, 0, 0);
      }
      case EmoteId.GRODORNA: {
        // the midsummer frog hop: hands up as ears, then behind as a tail ("inga öron, inga svansar har de")
        const ears = t % 2.4 < 1.2,
          flap = 0.2 * Math.sin(12 * t);
        if (ears) this.limbs(0, 0, 0, -2.9 + flap, 0, 2.9 - flap);
        else this.limbs(0, 0, -0.7, -0.2 + flap, -0.7, 0.2 - flap);
        this.m.legs[0].rotation.z = -0.25;
        this.m.legs[1].rotation.z = 0.25;
        return this.body(0.22 * Math.abs(Math.sin(TAU * t)), -0.15, 0);
      }
      case EmoteId.SIT: {
        // on the ground: legs out in front, the hips down at 0.1 m, leaning back on the hands
        const e = Math.min(1, t / 0.4);
        this.limbs(1.5 * e, 1.5 * e, -0.5 * e, -0.2 * e, -0.5 * e, 0.2 * e);
        return this.body(-0.7 * e, 0.1 * e, 0);
      }
    }
  }

  /**
   * Steering a toy by remote (#703): both hands forward on the transmitter, the thumbs working the sticks, so the
   * arms twitch a little. `t` is the time (s).
   */
  remote(t: number) {
    this.finger.visible = false;
    this.transmitter.visible = true;
    this.held.visible = false;
    const twitch = 0.03 * Math.sin(7 * t);
    this.limbs(0, 0, 1.05 + twitch, 0.3, 1.05 - twitch, -0.3);
    return this.body(0, 0.04, 0);
  }

  /**
   * Carrying `item` (#339): in the right hand at your side, held where the item's model says (holdM down from its grip),
   * at a fixed angle (CARRY_DIR) as the arm sways a little; the left arm and the legs walk as in `walk`. Returns null,
   * showing nothing, for an item with no model or a body without arms.
   */
  carry(item: string, phase: number, air: boolean): BodyPlacement | null {
    const model = heldModel(item),
      held = model && this.heldMesh(item, model.geo),
      arms = this.m.arms;
    if (!model || !held || !arms) return null;
    this.finger.visible = false;
    this.transmitter.visible = false;
    held.visible = true;
    const sw = strideOf(phase, air),
      sway = air ? 0 : Math.sin(phase) * CARRY_SWAY_RAD,
      right = arms[1];
    this.limbs(sw, -sw, freeArmOf(sw, air), 0, CARRY_ARM_RAD + sway, CARRY_ARM_OUT_RAD);
    // the item's turn in the hand's frame (the arm's own, with the elbow straight) that keeps it at CARRY_Q in the body's, moved so the point holdM down its
    // shaft is in the hand
    held.quaternion.copy(right.quaternion).invert().multiply(CARRY_Q);
    _along.set(0, 0, -model.holdM).applyQuaternion(held.quaternion);
    held.position.set(0, handY(this.m.forearms![1]!), 0).sub(_along);
    return this.body(carryBobOf(phase, air), 0, 0);
  }

  /**
   * A melee move `k` (0..1) of the way through (#2185): a shove of both hands, a kick, or the shovel swung in
   * both hands, raised high and brought down in front; `item` is what you hold, which a kick keeps at your side.
   */
  swing(move: MeleeMove, k: number, item: string | null): BodyPlacement {
    const arms = this.m.arms;
    if (!arms) return this.walk(0, false); // no body without arms is the player's today
    const { hitAt } = MELEE_MOVES[move],
      p = strikeOf(k, hitAt);
    this.finger.visible = false;
    this.transmitter.visible = false;
    if (move === MeleeMove.KICK) {
      // the arms as they are (the item at your side), the right leg up and the left braced, the arms out for balance
      if (!(item && this.carry(item, 0, false))) this.walk(0, false);
      this.m.legs[1].rotation.set(KICK_LEG_RAD * p, 0, 0);
      this.m.legs[0].rotation.set(-0.2 * p, 0, 0);
      arms[0].rotation.set(-0.3 * p, 0, -0.5 * p);
      return this.body(0, 0.15 * p, 0);
    }
    // with nothing in your hands to swing, a swing is a shove
    const model = move !== MeleeMove.SHOVE && item ? heldModel(item) : null;
    if (!item || !model) {
      this.held.visible = false;
      const a = 0.2 + SHOVE_REACH_RAD * p;
      this.limbs(0.3 * p, -0.3 * p, a, 0.15 * p, a, -0.15 * p);
      return this.body(0, -0.15 * p, 0);
    }
    // the shovel: wound up over the shoulder, struck down in front, and followed through back to your side
    const wind = SWING_WIND_SHARE * hitAt,
      a =
        k < wind
          ? lerp(CARRY_ARM_RAD, SWING_UP_RAD, smooth(k / wind))
          : k < hitAt
            ? lerp(SWING_UP_RAD, SWING_LOW_RAD, (k - wind) / (hitAt - wind))
            : lerp(SWING_LOW_RAD, CARRY_ARM_RAD, smooth((k - hitAt) / (1 - hitAt))),
      // into the wind-up, through the strike, and eased back to facing ahead by the end, so the carry pose takes over
      twist =
        k < wind
          ? -SWING_TWIST_RAD * smooth(k / wind)
          : k < hitAt
            ? lerp(-SWING_TWIST_RAD, SWING_TWIST_RAD * 0.6, (k - wind) / (hitAt - wind))
            : SWING_TWIST_RAD * 0.6 * (1 - smooth((k - hitAt) / (1 - hitAt))),
      turnIn = SWING_IN_RAD * smooth(Math.min(1, Math.max(0, (a - CARRY_ARM_RAD) / SWING_IN_FULL_RAD)));
    this.limbs(0.25 * p, -0.25 * p, a, turnIn, a, -turnIn);
    const held = this.heldMesh(item, model.geo);
    held.visible = true;
    held.quaternion.copy(SWING_HELD_Q);
    _along.set(0, 0, -model.holdM).applyQuaternion(held.quaternion);
    held.position.set(0, handY(this.m.forearms![1]!), 0).sub(_along);
    return this.body(0, -0.2 * p, twist);
  }

  // the mesh in the right hand, with `item`'s geometry: cached for the page's life, so never disposed
  private heldMesh(item: string, geo: THREE.BufferGeometry): THREE.Mesh {
    if (this.heldItem !== item) {
      this.held.geometry = geo;
      this.heldItem = item;
    }
    return this.held;
  }

  /**
   * Playing with your cat (#1892): the right arm held out `belowRad` below level, in line with the wand in its hand
   * (cat-wand.ts), bobbing a little; walking on with it (#1906), the legs and the left arm swing as they do with
   * anything carried, `phase` along the walk cycle.
   */
  wand(t: number, belowRad: number, phase: number, air: boolean) {
    this.finger.visible = false;
    this.transmitter.visible = false;
    this.held.visible = false;
    const sw = strideOf(phase, air);
    this.limbs(sw, -sw, freeArmOf(sw, air), 0, Math.PI / 2 - belowRad + 0.03 * Math.sin(5 * t), 0.02 * Math.sin(3 * t));
    return this.body(carryBobOf(phase, air), 0.05, 0);
  }

  /**
   * Petting a cat (#2670), as `d` has it drawn (petting.ts): the arms at your sides, or both round a hugged cat, or the
   * right one snatched back from a swipe and shaken, `t` s on; `reach` then aims the right hand at the cat, once the body
   * is placed. The crouch is the loop's, from `d`.
   */
  pet(d: PetDrawn, t: number) {
    this.finger.visible = false;
    this.transmitter.visible = false;
    this.held.visible = false;
    const c = d.cradle,
      sn = d.snatched,
      shake = 0.15 * Math.sin(30 * t) * sn;
    this.limbs(0, 0, 0, 0, 0.9 * sn + shake, 0.35 * sn);
    if (c > 0) {
      this.aim(0, HUG_LEFT_AT, c, ELBOW_AHEAD);
      this.aim(1, HUG_RIGHT_AT, c, ELBOW_BACK);
    }
    this.treat.visible = d.treat;
    return this.body(0, 0, 0);
  }

  /** Straightens the elbows and puts the treat away, for a pose drawn by something else that turns only the limbs: the
   *  motocross's rider, got on mid-pet (#2670). */
  rest() {
    this.treat.visible = false;
    for (const f of this.m.forearms ?? []) f.rotation.set(0, 0, 0);
  }

  /**
   * The right hand on `target` (world, m), `w` of the way from the pose's own aim (0) to it (1), the elbow bent to get
   * there. Out of reach, the hand stops short: the arm never stretches. Call once the body is placed for the frame.
   */
  reach(target: THREE.Vector3, w: number) {
    if (w <= 0 || !this.m.arms) return;
    this.m.updateMatrixWorld();
    this.aim(1, this.m.worldToLocal(_aimAt.copy(target)), w, ELBOW_BACK);
  }

  // arm `i`'s hand on `at`, in the body's own frame, `w` of the way from the pose's own aim (0) to it (1): the elbow's bend
  // from the two lengths and the distance (the law of cosines), and the upper arm turned off the line to the hand towards
  // `elbow`, so the forearm, bending forward about the arm's own x, ends at `at`
  private aim(i: number, at: THREE.Vector3, w: number, elbow: THREE.Vector3) {
    const arm = this.m.arms?.[i],
      forearm = this.m.forearms?.[i];
    if (!arm || !forearm) return;
    _aim.copy(at).sub(arm.position);
    const upperM = -forearm.position.y,
      lowerM = -handY(forearm) - upperM,
      // no nearer than the tightest bend allows, and no further than the arm is long
      nearest = Math.sqrt(upperM ** 2 + lowerM ** 2 - 2 * upperM * lowerM * Math.cos(Math.PI - ELBOW_MOST_RAD)),
      len = Math.min(upperM + lowerM, Math.max(nearest, _aim.length()));
    if (_aim.lengthSq() < 1e-6) return;
    _aim.normalize();
    const bend = Math.PI - Math.acos(clamp1((upperM ** 2 + lowerM ** 2 - len ** 2) / (2 * upperM * lowerM))),
      // how far the upper arm points back of the hand, so the bent forearm comes forward onto it
      back = Math.acos(clamp1((upperM ** 2 + len ** 2 - lowerM ** 2) / (2 * upperM * len)));
    // the way the elbow goes off the line to the hand: `elbow`, square to the line
    _out.copy(elbow).addScaledVector(_aim, -_aim.dot(elbow));
    // a reach straight along `elbow` leaves it no side: then down, or reaching straight up or down, out to the right
    if (_out.lengthSq() < 1e-4) _out.set(0, -1, 0).addScaledVector(_aim, _aim.y);
    if (_out.lengthSq() < 1e-4) _out.set(1, 0, 0).addScaledVector(_aim, -_aim.x);
    _out.normalize();
    _upper.copy(_aim).multiplyScalar(Math.cos(back)).addScaledVector(_out, Math.sin(back));
    // the arm's own frame: y up the arm (it hangs along −y), z towards the elbow's side, square to it, so the forearm,
    // turning forward (to −z) about x, comes back across onto the hand; x across them
    _along.copy(_upper).negate();
    _across.copy(_out).addScaledVector(_upper, -_upper.dot(_out)).normalize();
    _bendAxis.crossVectors(_along, _across);
    _armQ.setFromRotationMatrix(_basis.makeBasis(_bendAxis, _along, _across));
    arm.quaternion.slerp(_armQ, w);
    arm.scale.y = lerp(arm.scale.y, 1, w);
    forearm.rotation.set(lerp(forearm.rotation.x, bend, w), 0, 0);
  }

  /**
   * Astride a horse (lab horses, #97): the legs apart down its sides and a little forward, the hands forward and low on
   * the reins, the body leaning forward by `share` of a gallop's lean (0 at a stand, 1 at a gallop).
   */
  ride(share: number) {
    this.finger.visible = false;
    this.transmitter.visible = false;
    this.held.visible = false;
    this.limbs(RIDE_LEG_RAD, RIDE_LEG_RAD, RIDE_ARM_RAD, RIDE_ARM_IN_RAD, RIDE_ARM_RAD, -RIDE_ARM_IN_RAD);
    this.m.legs[0].rotation.z = -RIDE_LEG_OUT_RAD;
    this.m.legs[1].rotation.z = RIDE_LEG_OUT_RAD;
    this.m.legs[0].scale.y = this.m.legs[1].scale.y = 1; // a crouch you got on in shortened them
    return this.body(0, RIDE_LEAN_RAD + RIDE_GALLOP_LEAN_RAD * share, 0);
  }

  /**
   * Knocked over (sim/knockdown.ts), `share` of the way down: flat on your back about the feet, the arms flung out over
   * the head and the legs a little apart. Lying back, the body's back would sink into the ground, so it lifts by its depth.
   */
  down(share: number) {
    this.finger.visible = false;
    this.transmitter.visible = false;
    this.held.visible = false;
    this.limbs(-0.25 * share, 0.15 * share, 2.6 * share, -0.7 * share, 2.6 * share, 0.7 * share);
    this.m.legs[0].rotation.z = -0.2 * share;
    this.m.legs[1].rotation.z = 0.2 * share;
    return this.body(LYING_LIFT_M * share, (Math.PI / 2) * share, 0);
  }

  /**
   * Swimming (#92), `k` of the way into it (0 to 1, as the loop eases you in and out): treading water upright while
   * still, `moveK` 0, and leaning into a breaststroke while moving, 1, `phase` along the stroke (one every 2π) and `t`
   * the time (s). The lift is from feet TREAD_FEET_M under the surface, where treading puts the shoulders.
   */
  swim(phase: number, t: number, moveK: number, k: number) {
    this.finger.visible = this.transmitter.visible = this.held.visible = false;
    const lean = SWIM_LEAN_RAD * moveK * k,
      w = (this.calm.matches ? 0.5 : 1) * TREAD_SCULL_PER_S * t,
      scull = Math.sin(w),
      // the stroke, u from 0 to 1: reach, out (to OUT), pull down and in, the elbows bending (to PULL), and shoot forward
      u = phase / TAU - Math.floor(phase / TAU),
      out = ramp(u, 0, 0.3) * (1 - ramp(u, 0.45, 0.65)),
      pull = ramp(u, 0.3, 0.6) * (1 - ramp(u, 0.7, 1)),
      kick = Math.sin(Math.PI * ramp(u, 0.55, 0.95)), // the legs open and close a quarter stroke after the arms
      // arm angles measured from hanging in the water's frame, so they stay right whatever the lean: lean + world angle
      armX = lerp(0.5 + 0.15 * scull, lean + lerp(SWIM_REACH_RAD, SWIM_PULL_RAD, pull), moveK),
      armZ = lerp(1.05 + 0.12 * scull, 0.1 + 0.75 * out, moveK),
      elbow = lerp(0.6, SWIM_ELBOW_RAD * pull, moveK),
      tread = 0.3 * scull, // pedalling, one leg against the other
      legL = lerp(tread, 0.25 * kick, moveK),
      legR = lerp(-tread, 0.25 * kick, moveK);
    this.limbs(legL * k, legR * k, armX * k, -armZ * k, armX * k, armZ * k);
    const { forearms } = this.m;
    if (forearms) for (const f of forearms) f.rotation.x = elbow * k;
    this.m.legs[0].rotation.z = -0.35 * kick * moveK * k;
    this.m.legs[1].rotation.z = 0.35 * kick * moveK * k;
    const bob = this.calm.matches ? 0 : 0.02 * scull * (1 - moveK) + 0.04 * (pull - 0.5) * moveK;
    // the shoulders kept at the surface as you lean: feet TREAD_FEET_M · cos(lean) under it, and SWIM_DIP_M deeper
    // into the stroke, so the head and the top of the back show
    this.body(k * (TREAD_FEET_M * (1 - Math.cos(lean)) - SWIM_DIP_M * Math.sin(lean) + bob), -lean, 0);
    _at.ahead = -SWIM_MIDDLE_M * Math.sin(lean); // the middle of the body over where you are, as in a crouch
    return _at;
  }

  private limbs(legL: number, legR: number, armLX: number, armLZ: number, armRX: number, armRZ: number, reachR = 1) {
    const { legs, arms, forearms } = this.m;
    this.treat.visible = false; // only `pet` shows it, after this
    arms![1].scale.y = reachR; // the right arm's length, as a share of its own
    arms![0].scale.y = 1; // the left's only changes in a hug
    for (const f of forearms ?? []) f.rotation.set(0, 0, 0); // the elbows straight
    legs[0].rotation.set(legL, 0, 0);
    legs[1].rotation.set(legR, 0, 0);
    arms![0].rotation.set(armLX, 0, armLZ);
    arms![1].rotation.set(armRX, 0, armRZ);
  }

  private body(lift: number, lean: number, twist: number) {
    _at.lift = lift;
    _at.lean = lean;
    _at.twist = twist;
    _at.ahead = 0;
    return _at;
  }

  /**
   * Crouched `k` of the way down (0 to 1), over whatever pose the arms and legs have: `at`, from another pose, is moved
   * to match. At 0 it only puts the legs' length back.
   */
  crouch(at: BodyPlacement, k: number): BodyPlacement {
    const { legs, arms } = this.m,
      bend = CROUCH_LEAN_RAD * k,
      legK = 1 - (1 - CROUCH_LEG_K) * k;
    legs[0].scale.y = legs[1].scale.y = legK;
    if (k <= 0) return at;
    legs[0].rotation.x += bend; // hunched forward, they are turned back to hang straight
    legs[1].rotation.x += bend;
    arms![0].rotation.x += bend;
    arms![1].rotation.x += bend;
    at.lean -= bend; // forward
    at.lift += HIP_M * legK - HIP_M * Math.cos(bend); // the hip at the shortened legs' top
    at.ahead -= CROUCH_MIDDLE_M * Math.sin(bend);
    return at;
  }
}
