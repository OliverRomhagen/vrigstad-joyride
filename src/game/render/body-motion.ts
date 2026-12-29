import type * as THREE from 'three';
import { CarMode } from '#game/cars';
import { HOP_PEAK_M, HOP_PITCH_RAD, HOP_S, hopShape } from '#game/sim/parts/suspension';
import type { Suspension } from '#game/sim/vehicle-spec';
import { Surface } from '#world/data';
import { clamp, wrap } from '#world/math';
import { type BodyForces, type BodyState, restingBody, stepBody } from './suspension';

// Reads only what the simulation already has: position, direction of travel and speed. The ride height comes
// from rideY, at the car's pose after the last step: the mesh is drawn between two steps (render/smoothing.ts), and
// update's dt is the time the steps covered, so a height read from the mesh would be divided by the wrong time. Traffic ('ai') steers by h alone; drive() keeps vh for the rest.
type Car = { mesh: THREE.Object3D; mode: CarMode; x: number; z: number; h: number; vh: number; v: number };
const travel = (car: Car) => (car.mode === CarMode.AI ? car.h : car.vh);
type Entry = {
  car: Car;
  suspension: Suspension;
  state: BodyState;
  nodes: THREE.Object3D[]; // the sprung parts: they tilt, the wheels and blob shadow stay put
  x: number;
  z: number;
  h: number; // direction of travel, rad
  v: number;
  y: number;
  vy: number;
  fresh: boolean;
  rideOffsetM: number; // the body's drop from the stock ride height, from the car's suspension part (m, below zero lowers)
  hopS: number; // seconds since a hydraulic hop began, or -1 for none
  hopNose: boolean; // this hop lifts the front (the next lifts the back)
  buzzM: number; // how much the body buzzes on rough ground (VehicleSpec's), 0 for none
  rolledM: number; // m driven, which the buzz's ripples are laid out along
  shakeM: number; // the buzz drawn this frame, which the rider's hips shake with too
};
/** How much each surface shakes a body that buzzes: a share of `buzzM`; anything not named (grass, dirt) shakes it fully. */
const ROUGHNESS: Partial<Record<Surface, number>> = {
  [Surface.ASPHALT]: 0.15,
  [Surface.CONCRETE]: 0.15,
  [Surface.UNKNOWN]: 0.3,
  [Surface.PAVING]: 0.45,
  [Surface.SETTS]: 0.8,
  [Surface.GRAVEL]: 0.75,
};
/** the speed the buzz is full at (m/s); below it, it fades out towards standing still */
const BUZZ_FULL_MS = 5;
const ACTIVE_RANGE_M = 150, // further away, bodies rest level: nobody sees them rock
  TELEPORT_M = 20, // a jump this far in one frame is a respawn or a reset, not a drive
  DROP_M = 0.5, // nor is a step this big in ride height: placeCar sinks a car 0.55 m into water at once
  MAX_FORCE_MS2 = 40; // a wall stops a car in one frame; don't let that one frame fling the body

const clampForce = (a: number) => clamp(a, -MAX_FORCE_MS2, MAX_FORCE_MS2);
const _forces: BodyForces = { lateral: 0, longitudinal: 0, vertical: 0 };

// Rendering only: tilts each car's sprung nodes from how the car moved since the last frame.
export class BodyMotion {
  private readonly entries = new Map<Car, Entry>();
  /** `rideY` gives how high the car's mesh sits where the car is (m): on the ground, or sunk in water.
   *  `hopHidden`: this car's hop and buzz aren't drawn now, as you look from its seat and asked for less motion.
   *  `swaysItself`: this car's mesh already rolls and pitches with a physics body (the Rapier car), so it gets no drawn
   *  sway on top, only its hop and its ride height. */
  constructor(
    private readonly rideY: (car: Car) => number,
    private readonly hopHidden: (car: Car) => boolean = () => false,
    private readonly swaysItself: (car: Car) => boolean = () => false,
    private readonly surfaceUnder: (x: number, z: number) => Surface = () => Surface.UNKNOWN,
  ) {}
  add(car: Car, suspension: Suspension, ...nodes: THREE.Object3D[]) {
    this.entries.set(car, {
      car,
      suspension,
      state: restingBody(),
      nodes,
      x: car.x,
      z: car.z,
      h: travel(car),
      v: car.v,
      y: 0,
      vy: 0,
      fresh: true,
      rideOffsetM: 0,
      hopS: -1,
      hopNose: false,
      buzzM: 0,
      rolledM: 0,
      shakeM: 0,
    });
  }
  /** Makes the car's body buzz over rough ground, by up to `buzzM` (m). */
  setBuzz(car: Car, buzzM: number) {
    const e = this.entries.get(car);
    if (e) e.buzzM = buzzM;
  }
  /** Adds a part that loads later, such as the detailed model's body. */
  addNode(car: Car, node: THREE.Object3D) {
    const e = this.entries.get(car);
    if (!e) return;
    e.nodes.push(node);
    this.apply(e);
  }
  /** Sets how far the car's body sits below its stock height (m), from its suspension part; a change shows at once. */
  setRide(car: Car, offsetM: number) {
    const e = this.entries.get(car);
    if (!e || e.rideOffsetM === offsetM) return;
    e.rideOffsetM = offsetM;
    this.apply(e);
  }
  /** Starts a hydraulic hop of the car's body, which restarts one under way; front and back lift by turns. */
  hop(car: Car) {
    const e = this.entries.get(car);
    if (!e) return;
    e.hopS = 0;
    e.hopNose = !e.hopNose;
  }
  remove(car: Car) {
    this.entries.delete(car);
  }
  update(focus: { x: number; z: number }, dt: number) {
    if (dt <= 0) return;
    for (const e of this.entries.values()) {
      const hopping = e.hopS >= 0;
      if (hopping) e.hopS = e.hopS + dt >= HOP_S ? -1 : e.hopS + dt; // the frame it ends still writes the level body
      const car = e.car,
        y = this.rideY(car),
        vy = (y - e.y) / dt;
      if (
        e.fresh ||
        Math.hypot(car.x - e.x, car.z - e.z) > TELEPORT_M ||
        Math.abs(y - e.y) > DROP_M ||
        Math.hypot(car.x - focus.x, car.z - focus.z) > ACTIVE_RANGE_M ||
        this.swaysItself(car)
      ) {
        const st = e.state,
          isLevel = !st.roll && !st.pitch && !st.heave && !st.rollV && !st.pitchV && !st.heaveV;
        st.roll = st.rollV = st.pitch = st.pitchV = st.heave = st.heaveV = 0; // in place: no allocation per car per frame
        e.vy = 0;
        if (isLevel && !e.fresh && !hopping) {
          e.x = car.x;
          e.z = car.z;
          e.h = travel(car);
          e.v = car.v;
          e.y = y;
          continue; // already resting level: nothing to write to its nodes
        }
      } else {
        _forces.lateral = clampForce((car.v * wrap(travel(car) - e.h)) / dt); // centripetal: v × turn rate of the travel, not the nose
        _forces.longitudinal = clampForce((car.v - e.v) / dt);
        _forces.vertical = clampForce((vy - e.vy) / dt);
        stepBody(e.state, _forces, e.suspension, dt);
        e.vy = vy;
      }
      e.fresh = false;
      e.rolledM += Math.abs(car.v) * dt;
      e.x = car.x;
      e.z = car.z;
      e.h = travel(car);
      e.v = car.v;
      e.y = y;
      this.apply(e);
    }
  }
  private apply(e: Entry) {
    // The car's frame is −Z forward, +X right: +x rotation lifts the nose, +z rotation leans the roof left.
    // the camera follows the car, not this body, so a hop shakes the view only from the driver's seat, which rides the body
    const still = this.hopHidden(e.car); // asked for less motion and looking from the seat: no hop and no buzz
    e.shakeM = still ? 0 : this.buzz(e);
    const hop = e.hopS >= 0 && !still ? hopShape(e.hopS) : 0,
      y = e.state.heave + e.rideOffsetM + hop * HOP_PEAK_M + e.shakeM,
      pitch = e.state.pitch + hop * HOP_PITCH_RAD * (e.hopNose ? 1 : -1);
    for (const node of e.nodes) {
      node.rotation.set(pitch, 0, e.state.roll);
      node.position.y = y;
    }
  }
  // two ripples along the way driven, rather than a roll each frame: the same at any frame rate
  private buzz(e: Entry) {
    if (!e.buzzM || !e.car.v) return 0;
    const rough = ROUGHNESS[this.surfaceUnder(e.car.x, e.car.z)] ?? 1,
      share = Math.min(1, Math.abs(e.car.v) / BUZZ_FULL_MS);
    return (e.buzzM * rough * share * (Math.sin(e.rolledM * 19) + Math.sin(e.rolledM * 31.7))) / 2;
  }
  state(car: Car) {
    const e = this.entries.get(car);
    return e ? { roll: e.state.roll, pitch: e.state.pitch, heave: e.state.heave + e.shakeM } : null;
  }
}
