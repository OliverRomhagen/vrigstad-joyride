// The rider on the motocross bike (#299): your own body on its seat, hands on the grips and feet on the pegs, which hops on
// and off it, leans with it into corners, stands up in the air and throws a trick on a big one. It also leans the bike: into
// a turn while you ride it, onto its kickstand while it's parked. Rendering only: it reads where the bike is and how it
// moves, and never changes the game. The bike's flight is bike-air.ts.
// The bike's frame is the car's: −Z forward, +X right, y up from where its wheels touch, so +x rotation lifts the nose
// and +z leans it left (body-motion.ts).
import * as THREE from 'three';
import type { Car } from '#game/cars';
import { clamp, wrap } from '#world/math';
import { makeRnd } from '#world/random';
import { type BikeAir, clearance, flyStep, restingAir, settle, type Wheels } from './bike-air';
import type { Person } from './models';
import type { Pose } from './smoothing';

// Where the rider touches the Husqvarna (m, in its frame: tools/vehicles/husqvarna_250cr.py)
const SEAT_Y_M = 1.12, // the hips, on the seat's top
  SEAT_Z_M = 0.3, // behind the bike's middle, clear of the tank's step
  GRIP = { x: 0.34, y: 1.222, z: -0.19 }, // the middle of the grip rubber, with the bars straight
  PEG = { x: 0.2, y: 0.42, z: 0.08 }, // on top of the footpeg
  BARS_ORIGIN = new THREE.Vector3(0, 0.35, -0.695); // where the model's steering node sits: on the steering axis
// The box person (person-body.ts): the hip and shoulder pivots, and the limbs' lengths, from the feet
const HIP_Y_M = 0.8,
  LEG_M = 0.8,
  ARM_M = 0.6;
const SEATED_LEAN_RAD = 0.3, // forward over the tank; throttle tucks in this much more
  TUCK_RAD = 0.15,
  STAND_UP_M = 0.24, // off the seat on the pegs in the air, and back this much
  STAND_BACK_M = 0.12,
  STAND_LEAN_RAD = 0.25;
const MAX_LEAN_RAD = 0.75, // into a turn, about 43°
  LEAN_K = 9, // how fast the lean follows the turn (1/s)
  KICKSTAND_RAD = 0.2, // a parked bike leans left onto its stand
  PARK_K = 4, // how fast a bike you got off settles onto it (1/s)
  AIR_PITCH_K = 0.8, // the nose follows this share of the arc's angle in the air
  MAX_AIR_PITCH_RAD = 0.5,
  PITCH_K = 7;
const SQUAT_HZ = 3, // the rider's legs soaking up a landing: a spring this fast,
  SQUAT_DAMPING = 0.45, // this damped,
  SQUAT_PER_MS = 0.05, // kicked this fast (m/s) by each m/s of landing,
  MAX_SQUAT_M = 0.22;
const MOUNT_S = 0.5, // a hop onto the bike, the far leg swung over the seat
  DISMOUNT_S = 0.4,
  MOUNT_HOP_M = 0.35,
  LEG_OVER_RAD = 1.2,
  TOO_FAR_M = 6; // got off further away than this (busted, a respawn): there's nothing to hop down from
const TRICK_MIN_M = 0.7, // a trick once the bike is this high, fully thrown by TRICK_FULL_M
  TRICK_FULL_M = 1.4,
  TRICK_K = 7;

/** What the rider does in a big air: the feet and hands go to these points in the bike's frame, the hips and lean to these. */
type Trick = {
  name: string;
  feet: [THREE.Vector3, THREE.Vector3];
  hands: [THREE.Vector3, THREE.Vector3];
  hipY: number;
  hipZ: number;
  lean: number;
};
const v3 = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const grips = (): [THREE.Vector3, THREE.Vector3] => [v3(-GRIP.x, GRIP.y, GRIP.z), v3(GRIP.x, GRIP.y, GRIP.z)];
const TRICKS: readonly Trick[] = [
  // the right leg kicked back over the seat to the left side, as if getting off in mid air
  {
    name: 'nac-nac',
    feet: [v3(-PEG.x, PEG.y, PEG.z), v3(-0.55, 1.05, 0.75)],
    hands: grips(),
    hipY: 1.3,
    hipZ: 0.2,
    lean: -0.5,
  },
  // both feet off the pegs and out behind, the body stretched flat over the bike
  {
    name: 'superman',
    feet: [v3(-0.2, 1.55, 1.25), v3(0.2, 1.6, 1.3)],
    hands: grips(),
    hipY: 1.42,
    hipZ: 0.35,
    lean: -1.15,
  },
  // both feet forward over the bars, the heels together
  {
    name: 'heel clicker',
    feet: [v3(-0.05, 1.45, -0.75), v3(0.05, 1.45, -0.75)],
    hands: grips(),
    hipY: 1.2,
    hipZ: 0.2,
    lean: -0.05,
  },
  // both hands off the bars and flung up, the knees on the seat
  {
    name: 'no-hander',
    feet: [v3(-PEG.x, PEG.y, PEG.z), v3(PEG.x, PEG.y, PEG.z)],
    hands: [v3(-0.75, 2.1, 0.4), v3(0.75, 2.1, 0.4)],
    hipY: 1.25,
    hipZ: 0.25,
    lean: 0.1,
  },
];

export const RideMode = { OFF: 'off', MOUNT: 'mount', RIDE: 'ride', DISMOUNT: 'dismount' } as const;
type RideMode = (typeof RideMode)[keyof typeof RideMode];

/** A bike with its mesh, placed on the ground (render/car-meshes.ts). */
type Bike = Car & { mesh: THREE.Object3D };
/** How the bike's body sits on its springs (body-motion.ts): the rider moves with it. */
type Springs = { roll: number; pitch: number; heave: number };

export interface BikeRiderDeps {
  /** The player's body; a getter, as main.ts makes it after the cars. */
  person(): Person;
  /** The two-wheeler you ride, else null. */
  ridden(): Bike | null;
  /** How high the bike's wheels touch at `at` (m): the ground, or sunk in water; without the air. */
  groundY(c: Car, at: Readonly<Pose>): number;
  /** Puts the bike's mesh at `at` again, now in the air and leaning (CarMeshes.placeCar). */
  place(c: Car, at: Readonly<Pose>): void;
  springs(c: Car): Springs | null;
  /** The model's bars (its steering node) while it shows, else null: the hands hold them as they turn. */
  bars(c: Car): THREE.Object3D | null;
  /** While nobody should see the rider: from the driver's seat (?lab=cockpit). */
  hidden(): boolean;
}

// a body's pose to blend from or to: where it is, how it's turned, and its limbs' turns and lengths
type BodyPose = { pos: THREE.Vector3; quat: THREE.Quaternion; limbs: THREE.Quaternion[]; reach: number[] };
const bodyPose = (): BodyPose => ({
  pos: new THREE.Vector3(),
  quat: new THREE.Quaternion(),
  limbs: [0, 1, 2, 3].map(() => new THREE.Quaternion()),
  reach: [1, 1, 1, 1],
});
const DOWN = new THREE.Vector3(0, -1, 0),
  UP = new THREE.Vector3(0, 1, 0);
const _frame = new THREE.Matrix4(),
  _m = new THREE.Matrix4(),
  _inv = new THREE.Matrix4(),
  _q = new THREE.Quaternion(),
  _e = new THREE.Euler(),
  _v = new THREE.Vector3(),
  _w = new THREE.Vector3(),
  _s = new THREE.Vector3(),
  _hip = new THREE.Vector3();
const _ahead: Pose = { x: 0, z: 0, h: 0 }, // where the front and rear wheels touch, to measure the slope between them
  _behind: Pose = { x: 0, z: 0, h: 0 },
  _wheels: Wheels = { frontY: 0, rearY: 0, wheelbaseM: 1 };
const _feet: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()],
  _hands: [THREE.Vector3, THREE.Vector3] = [new THREE.Vector3(), new THREE.Vector3()];
const smooth = (u: number) => {
  const t = Math.min(1, Math.max(0, u));
  return t * t * (3 - 2 * t);
};
const between = (a: number, b: number, x: number) => smooth((x - a) / (b - a));
const follow = (k: number, dt: number) => 1 - Math.exp(-k * dt); // share of the way to close in dt at rate k

export class BikeRider {
  private bike: Bike | null = null; // the bike you ride, or are getting on or off
  private parked: Bike | null = null; // the bike you last got off, settling onto its stand
  private mode: RideMode = RideMode.OFF;
  private t = 0; // s into the mount or dismount
  private side = -1; // which side you got on or off: -1 left, 1 right
  private readonly air: BikeAir = restingAir();
  private hopQ = false;
  private lean = 0; // rad, the bike's lean: − into a right turn
  private pitch = 0; // rad, its nose in the air
  private parkLean = 0;
  private settling = false; // the bike you got off is still easing onto its stand
  private lastH = 0;
  private lastX = 0;
  private lastZ = 0;
  private squat = 0; // m the rider's hips are down, soaking a landing
  private squatV = 0;
  private stand = 0; // 0 seated, 1 up on the pegs
  private trick: Trick | null = null;
  private trickK = 0;
  private tricks = 0; // how many airs threw a trick, so the next is another one
  private readonly rnd = makeRnd(250); // own stream: the tricks don't shift the world's rolls
  private readonly from = bodyPose(); // where a mount starts, or a dismount
  private readonly rode = bodyPose(); // the rider on the bike this frame
  private readonly to = bodyPose();
  private readonly tiltQ = new THREE.Quaternion();

  constructor(private readonly g: BikeRiderDeps) {}

  /** Space on the bike: pops a hop if its wheels are down. True while you ride one, so Space does nothing else. */
  hop() {
    if (this.mode !== RideMode.RIDE && this.mode !== RideMode.MOUNT) return false;
    if (!this.air.air) this.hopQ = true;
    return true;
  }

  /** How far above the ground to draw the car (m): the bike you ride, in the air. */
  lift(c: Car) {
    return c === this.bike ? clearance(this.air) : 0;
  }

  /** How to turn a two-wheeler in its frame, else null: leaning into a turn and pitched in the air, or on its stand. */
  tilt(c: Car): THREE.Quaternion | null {
    if (!c.T.twoWheel) return null;
    const lean = c === this.bike ? this.lean : c === this.parked ? this.parkLean : KICKSTAND_RAD,
      pitch = c === this.bike ? this.pitch : 0;
    return this.tiltQ.setFromEuler(_e.set(pitch, 0, lean));
  }

  /** What the test hook shows. */
  get state() {
    return {
      mode: this.mode,
      air: this.air.air,
      clearance: clearance(this.air),
      lean: this.lean,
      trick: this.trickK > 0.5 ? (this.trick?.name ?? null) : null,
    };
  }

  /**
   * Once a frame, after the loop has drawn the cars and you: flies and leans the bike you ride from `at`, where it is
   * drawn, and puts your body on it. `dt` is the frame's time (s), 0 while paused.
   */
  frame(dt: number, at: Readonly<Pose>) {
    const c = this.g.ridden(),
      m = this.g.person();
    if (c !== this.bike) this.switchTo(c, m, at);
    if (this.parked && this.settling) {
      // a parked car isn't drawn again by the loop: put it down here until it stands on its stand
      this.parkLean += (KICKSTAND_RAD - this.parkLean) * follow(PARK_K, dt);
      if (Math.abs(KICKSTAND_RAD - this.parkLean) < 0.002) {
        this.parkLean = KICKSTAND_RAD;
        this.settling = false;
      }
      this.g.place(this.parked, this.parked);
    }
    if (this.mode === RideMode.OFF) return;
    this.t += dt;
    if (this.mode === RideMode.DISMOUNT) return this.dismount(m);
    const bike = this.bike!;
    this.fly(bike, at, dt);
    this.g.place(bike, at);
    this.pose(bike);
    copyPose(this.rode, this.from, m, this.mode === RideMode.MOUNT ? smooth(this.t / MOUNT_S) : 1, this.side);
    if (this.mode === RideMode.MOUNT && this.t >= MOUNT_S) this.mode = RideMode.RIDE;
    m.visible = !this.g.hidden();
    m.blob.visible = false; // the bike has its own
  }

  private switchTo(c: Bike | null, m: Person, at: Readonly<Pose>) {
    if (this.bike) {
      // off: hop down from where you sat to where the game stood you, unless that's across the map
      this.parked = this.bike;
      this.parkLean = this.lean;
      this.settling = true;
      this.mode =
        this.mode !== RideMode.OFF && m.position.distanceTo(this.rode.pos) < TOO_FAR_M
          ? RideMode.DISMOUNT
          : RideMode.OFF;
      this.side = sideOf(this.bike, m.position);
      this.t = 0;
      copyInto(this.from, this.rode); // the seat, as last drawn
      if (this.mode === RideMode.OFF) this.restore(m);
    }
    this.bike = c;
    if (!c) return;
    if (this.parked === c) this.parked = null;
    // on: from where you stood, in the pose you stood in
    readPose(this.from, m);
    this.side = sideOf(c, m.position);
    this.mode = RideMode.MOUNT;
    this.t = 0;
    this.lean = this.parked === c ? this.parkLean : KICKSTAND_RAD;
    this.pitch = this.squat = this.squatV = this.stand = this.trickK = 0;
    this.trick = null;
    settle(this.air, this.g.groundY(c, at));
    this.lastH = at.h;
    this.lastX = at.x;
    this.lastZ = at.z;
  }

  // the bike's flight, lean and pitch this frame
  private fly(c: Car, at: Readonly<Pose>, dt: number) {
    const a = this.air,
      ground = this.g.groundY(c, at);
    if (Math.hypot(at.x - this.lastX, at.z - this.lastZ) > 20) settle(a, ground); // a teleport, not a jump
    if (dt <= 0) return;
    // the ground's slope between the wheels, and how fast that makes it rise under the bike at its speed
    const half = c.T.handling.wheelbaseM / 2,
      fx = Math.sin(at.h) * half,
      fz = -Math.cos(at.h) * half;
    _ahead.h = _behind.h = at.h;
    _ahead.x = at.x + fx;
    _ahead.z = at.z + fz;
    _behind.x = at.x - fx;
    _behind.z = at.z - fz;
    _wheels.frontY = this.g.groundY(c, _ahead);
    _wheels.rearY = this.g.groundY(c, _behind);
    _wheels.wheelbaseM = 2 * half;
    flyStep(a, _wheels, c.v, dt, this.hopQ && this.mode === RideMode.RIDE);
    this.hopQ = false;
    // into the turn, as far as the speed and the turn ask (tan lean = v·ω / g); in the air it holds what it had
    const turn = wrap(at.h - this.lastH) / dt,
      want = a.air ? this.lean : clamp(-Math.atan((c.v * turn) / 9.81), -MAX_LEAN_RAD, MAX_LEAN_RAD);
    this.lean += (want - this.lean) * follow(LEAN_K, dt);
    const pitchTo = a.air
      ? clamp(
          Math.atan2(a.vy - a.groundVy, Math.max(4, Math.abs(c.v))) * AIR_PITCH_K,
          -MAX_AIR_PITCH_RAD,
          MAX_AIR_PITCH_RAD,
        )
      : 0;
    this.pitch += (pitchTo - this.pitch) * follow(PITCH_K, dt);
    // the legs soak up a landing, and the hips come off the seat in the air
    const w = 2 * Math.PI * SQUAT_HZ;
    this.squatV += a.landMs * SQUAT_PER_MS * w + (-w * w * this.squat - 2 * SQUAT_DAMPING * w * this.squatV) * dt;
    this.squat = clamp(this.squat + this.squatV * dt, -MAX_SQUAT_M, MAX_SQUAT_M);
    const up = between(0.06, 0.45, clearance(a));
    this.stand += (up - this.stand) * follow(10, dt);
    // a trick in a big air, a different one each time, thrown as it gets high and pulled back in before it lands
    const high = clearance(a);
    if (a.air && !this.trick && high > TRICK_MIN_M)
      this.trick = TRICKS[(this.tricks++ + Math.floor(this.rnd() * 2)) % TRICKS.length]!;
    this.trickK +=
      ((a.air && this.trick ? between(TRICK_MIN_M, TRICK_FULL_M, high) : 0) - this.trickK) * follow(TRICK_K, dt);
    if (!a.air && this.trickK < 0.01) this.trick = null;
    this.lastH = at.h;
    this.lastX = at.x;
    this.lastZ = at.z;
  }

  // the rider on the bike this frame, into this.rode: hips on the seat, hands to the grips and feet to the pegs, or a trick's
  private pose(c: Bike) {
    const s = this.g.springs(c),
      k = this.trickK,
      tr = this.trick,
      tuck = Math.max(0, c.thr) * TUCK_RAD;
    c.mesh.updateMatrixWorld();
    _frame.copy(c.mesh.matrixWorld);
    if (s)
      _frame.multiply(_m.compose(_v.set(0, s.heave, 0), _q.setFromEuler(_e.set(s.pitch, 0, s.roll)), _s.set(1, 1, 1)));
    let hipY = SEAT_Y_M + this.stand * STAND_UP_M - this.squat,
      hipZ = SEAT_Z_M + this.stand * STAND_BACK_M,
      lean = -(SEATED_LEAN_RAD + tuck + this.stand * STAND_LEAN_RAD) - this.squat * 1.5; // a landing folds the chest down
    const bars = this.g.bars(c);
    for (let i = 0; i < 2; i++) {
      const side = i ? 1 : -1;
      _feet[i]!.set(side * PEG.x, PEG.y, PEG.z);
      if (tr && k > 0) _feet[i]!.lerp(tr.feet[i]!, k);
      _feet[i]!.applyMatrix4(_frame);
      _hands[i]!.set(side * GRIP.x, GRIP.y, GRIP.z);
      if (bars)
        _hands[i]!.sub(BARS_ORIGIN).applyMatrix4(bars.matrixWorld); // on the grips, wherever the bars are turned
      else _hands[i]!.applyMatrix4(_frame);
      if (tr && k > 0) _hands[i]!.lerp(_w.copy(tr.hands[i]!).applyMatrix4(_frame), k);
    }
    if (tr && k > 0) {
      hipY += (tr.hipY - hipY) * k;
      hipZ += (tr.hipZ - hipZ) * k;
      lean += (tr.lean - lean) * k;
    }
    // the body turns about its hips: the person's frame is its feet, the hips HIP_Y_M above them
    _m.compose(_hip.set(0, hipY, hipZ), _q.setFromEuler(_e.set(lean, 0, 0)), _s.set(1, 1, 1));
    _frame.multiply(_m).multiply(_m.makeTranslation(0, -HIP_Y_M, 0));
    _frame.decompose(this.rode.pos, this.rode.quat, _s);
    _inv.copy(_frame).invert();
    const limbs = limbsOf(this.g.person());
    for (let i = 0; i < 4; i++) {
      const leg = i < 2,
        target = leg ? _feet[i]! : _hands[i - 2]!;
      _v.copy(target).applyMatrix4(_inv).sub(limbs[i]!.position);
      const d = _v.length();
      this.rode.limbs[i]!.setFromUnitVectors(DOWN, _v.divideScalar(d || 1));
      this.rode.reach[i] = clamp(d / (leg ? LEG_M : ARM_M), 0.55, 1.08);
    }
  }

  private dismount(m: Person) {
    // the loop has just stood you where the game has you: hop there from the seat, blending into the walk's pose
    readPose(this.to, m);
    copyPose(this.from, this.to, m, 1 - smooth(this.t / DISMOUNT_S), this.side);
    m.blob.visible = false;
    if (this.t >= DISMOUNT_S) this.restore(m);
  }

  private restore(m: Person) {
    this.mode = RideMode.OFF;
    m.blob.visible = true;
    for (const limb of [...m.legs, ...(m.arms ?? [])]) limb.scale.y = 1; // the walk sets the right arm's own
  }
}

// -1 if `p` is on the bike's left, 1 on its right
function sideOf(c: Car, p: THREE.Vector3) {
  return Math.cos(c.h) * (p.x - c.x) + Math.sin(c.h) * (p.z - c.z) < 0 ? -1 : 1;
}

const _limbs: THREE.Object3D[] = [];
// the legs, then the arms, into one array kept for every frame
const limbsOf = (m: Person) => {
  _limbs[0] = m.legs[0]!;
  _limbs[1] = m.legs[1]!;
  _limbs[2] = m.arms![0]!;
  _limbs[3] = m.arms![1]!;
  return _limbs;
};

function readPose(out: BodyPose, m: Person) {
  out.pos.copy(m.position);
  out.quat.copy(m.quaternion);
  const limbs = limbsOf(m);
  for (let i = 0; i < 4; i++) {
    out.limbs[i]!.copy(limbs[i]!.quaternion);
    out.reach[i] = limbs[i]!.scale.y;
  }
}
function copyInto(out: BodyPose, from: BodyPose) {
  out.pos.copy(from.pos);
  out.quat.copy(from.quat);
  for (let i = 0; i < 4; i++) {
    out.limbs[i]!.copy(from.limbs[i]!);
    out.reach[i] = from.reach[i]!;
  }
}

/**
 * Writes onto the person `m` the pose `u` of the way from `ground` (0) onto `seat` (1): the body hops up on the way, the
 * hands reach the grips first, and the far leg swings over the seat, the right leg from the left side and the left from the right.
 */
function copyPose(seat: BodyPose, ground: BodyPose, m: Person, u: number, side: number) {
  const hop = Math.sin(Math.PI * u) * MOUNT_HOP_M,
    swing = u < 1 ? Math.sin(Math.PI * Math.min(1, u * 1.25)) : 0;
  m.position.lerpVectors(ground.pos, seat.pos, u).addScaledVector(UP, hop);
  m.quaternion.slerpQuaternions(ground.quat, seat.quat, u);
  const limbs = limbsOf(m),
    over = side < 0 ? 1 : 0;
  for (let i = 0; i < 4; i++) {
    const limb = limbs[i]!,
      w = i < 2 ? u : Math.min(1, u * 1.6);
    limb.quaternion.slerpQuaternions(ground.limbs[i]!, seat.limbs[i]!, w);
    limb.scale.y = ground.reach[i]! + (seat.reach[i]! - ground.reach[i]!) * w;
    if (i === over && swing > 0)
      limb.quaternion.multiply(_q.setFromEuler(_e.set(-0.5 * swing, 0, (side < 0 ? 1 : -1) * LEG_OVER_RAD * swing)));
  }
}
