// The player's pose: the arms and legs while walking, jumping or playing an emote (#296). Rendering only: reads the
// walk phase or the emote and its time, writes the limbs, and says how the loop should lift, lean and turn the body.
// Angles are radians. An arm or leg turned +x swings forward; the right arm turned +z (the left −z) swings out to the side.
import * as THREE from 'three';
import { SKIN } from '#game/appearance-colours';
import { EmoteId, emoteSecs } from '#game/emotes';
import { boxGeo, type Person, paintMat } from './models';
import { heldModel } from './pickup-props';
import { WORN_FLAG } from './worn-items';

/** How the loop places the body: `lift` (m) on top of the jump, `lean` forward (−) or back (+), `twist` added to the heading. */
interface BodyPlacement {
  lift: number;
  lean: number;
  twist: number;
}
const _at: BodyPlacement = { lift: 0, lean: 0, twist: 0 }; // returned every frame: no allocation
const TAU = Math.PI * 2;
const LYING_LIFT_M = 0.15; // knocked flat on your back, the body lifts by about half its depth, so it lies on the ground
/**
 * Carrying a two-handed item (#339), held across the chest: the grip in the right hand in front of you, and the shaft,
 * held at this angle in the body's own frame whatever the arm does, running down to the left, the blade low by the
 * left foot. Worked out for the box person's 0.6 m arms, so the left hand reaches the shaft (reach about 1.1 of its arm).
 */
const CARRY_DIR = new THREE.Vector3(-0.64, -0.77, 0).normalize();
const CARRY_Q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, -1), CARRY_DIR); // a model lies along −z from its grip
const CARRY_ARM_RAD = 1.1, // the right arm forward, the hand at chest height
  CARRY_ARM_IN_RAD = -0.5, // and in across the body, the hand before your middle
  CARRY_SWAY_RAD = 0.06; // its swing as you walk: small, so the item doesn't rock
const CARRY_REACH = [0.75, 1.25] as const; // how far the left arm shortens or stretches to reach the shaft, as a share of its length
const _hand = new THREE.Vector3();
const _to = new THREE.Vector3();
/** where an arm's hand is, along its own −y from the shoulder: the bottom of its box */
const handY = (arm: THREE.Mesh) => {
  const g = arm.geometry;
  if (!g.boundingBox) g.computeBoundingBox();
  return g.boundingBox!.min.y;
};
/** 0 before `a` s, 1 after `b` s, eased in and out between them (smoothstep). */
const ramp = (t: number, a: number, b: number) => {
  const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export class PlayerPose {
  private readonly m: Person;
  private readonly finger: THREE.Mesh; // a fist with the middle finger up, on the right hand: only for the finger
  private readonly transmitter: THREE.Mesh; // a toy's remote, in the right hand: only while you steer one (lab rc)
  // the item you carry, in the right hand: only in carry. Made here, empty, so copies of the player made before you
  // first carry anything have it too (player-copy.ts); carry gives it the item's geometry
  private readonly held: THREE.Mesh;
  private heldItem: string | null = null; // whose geometry `held` has

  constructor(m: Person) {
    this.m = m;
    this.finger = new THREE.Mesh(
      boxGeo([
        [0.13, 0.12, 0.13, 0, -0.66, 0, SKIN],
        [0.05, 0.16, 0.05, 0, -0.8, 0, SKIN],
      ]),
      paintMat,
    );
    this.finger.visible = false;
    m.arms![1].add(this.finger);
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
    m.arms![1].add(this.transmitter);
    this.held = new THREE.Mesh(new THREE.BufferGeometry(), paintMat);
    this.held.visible = false;
    this.held.castShadow = false; // the blob shadow covers it
    this.held.userData[WORN_FLAG] = true; // copies of the player keep it, and follow its visible (player-copy.ts)
    m.arms![1].add(this.held);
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
   * Steering a toy by remote (#703, lab rc): both hands forward on the transmitter, the thumbs working the sticks, so the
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
   * Carrying `item` in both hands (#339): its grip in the right hand, the shaft held across the body at a fixed angle
   * (CARRY_DIR) as the right arm sways a little, and the left arm reaching for the shaft where the item's model says, which
   * on arms without elbows means turning it there and stretching it a little. The legs walk as in `walk`. Returns null,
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
    const sw = air ? 0.5 : Math.sin(phase) * 0.75,
      sway = air ? 0 : Math.sin(phase) * CARRY_SWAY_RAD,
      [left, right] = arms;
    this.limbs(sw, -sw, 0, 0, CARRY_ARM_RAD + sway, CARRY_ARM_IN_RAD);
    // the item's turn in the arm's frame that keeps it at CARRY_Q in the body's
    held.quaternion.copy(right.quaternion).invert().multiply(CARRY_Q);
    held.position.set(0, handY(right), 0);
    // where the left hand goes: the hand on the right arm, then along the shaft
    _hand.set(0, handY(right), 0).applyQuaternion(right.quaternion).add(right.position);
    _to.copy(CARRY_DIR).multiplyScalar(model.offGripM).add(_hand).sub(left.position);
    const reach = _to.length(),
      length = -handY(left);
    _to.divideScalar(reach);
    // with rotation (a, 0, b) an arm's −y points along (sin b, −cos b cos a, −cos b sin a)
    left.rotation.set(Math.atan2(-_to.z, -_to.y), 0, Math.asin(Math.min(1, Math.max(-1, _to.x))));
    left.scale.y = Math.min(CARRY_REACH[1], Math.max(CARRY_REACH[0], reach / length));
    return this.body(0, 0.05, 0);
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
   * (cat-wand.ts), bobbing a little.
   */
  wand(t: number, belowRad: number) {
    this.finger.visible = false;
    this.transmitter.visible = false;
    this.held.visible = false;
    this.limbs(0, 0, 0, 0, Math.PI / 2 - belowRad + 0.03 * Math.sin(5 * t), 0.02 * Math.sin(3 * t));
    return this.body(0, 0.05, 0);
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

  private limbs(legL: number, legR: number, armLX: number, armLZ: number, armRX: number, armRZ: number, reachR = 1) {
    const { legs, arms } = this.m;
    arms![1].scale.y = reachR; // the right arm's length, as a share of its own
    arms![0].scale.y = 1; // the left's, which only carry changes
    legs[0].rotation.set(legL, 0, 0);
    legs[1].rotation.set(legR, 0, 0);
    arms![0].rotation.set(armLX, 0, armLZ);
    arms![1].rotation.set(armRX, 0, armRZ);
  }

  private body(lift: number, lean: number, twist: number) {
    _at.lift = lift;
    _at.lean = lean;
    _at.twist = twist;
    return _at;
  }
}
