// Multiplayer prototype (lab: multiplayer, the design in #1457): what one player sends about themselves, and how the
// others turn what arrives into smooth movement. Plain data, so it can cross a channel as it is.

import type { CarType } from '#game/sim/vehicle-spec';
import { wrap } from '#world/math';
import { blankToys, blendToys, copyToys, type ToyPlaneState, type Toys } from './toys';

/** How the car a player drives looks: enough for another client to build the same one. */
export interface CarLook {
  type: CarType;
  model: string | null; // the vehicle id of its model, if it wears one
  color: string;
}

/** The car a player drives: which one it is, and enough for a client that has never seen it to make it. */
export interface CarRef {
  id: string; // the same on every client (shared-cars.ts)
  dmg: number; // the driver's client decides the damage of the car they drive
  look: CarLook;
}

/**
 * Where a player on foot is on the car that carries them (one they stand on, or are in the air above), in the car's
 * own frame. Every client draws them there on that car as it shows it now: drawn by where they are in the world, a
 * rider is drawn where the car was a moment ago, behind it (#1893). The same place will seat a passenger (#736).
 */
export interface OnCar {
  id: string; // the car's id, the same on every client (shared-cars.ts)
  x: number; // m to the car's right of its middle
  z: number; // m ahead of its middle
  y: number; // m above where they stand on it: a jump
  h: number; // rad: their heading less the car's
}

/** One player at one moment: on foot, or the car they drive when `car` is set. */
export interface Snapshot {
  t: number; // ms, on the sender's own clock: each receiver times a sender's snapshots against its own (session.ts)
  x: number;
  z: number;
  h: number; // rad, 0 is north: where the player, or the car's nose, points
  vh: number; // rad: the line of travel, which differs from h in a slide
  v: number; // m/s along vh
  y: number; // m above the ground, on foot (a jump)
  phase: number; // the walk cycle, on foot
  hidden: boolean; // inside a safehouse
  car: CarRef | null;
  on: OnCar | null; // the car that carries them, on foot; x, z and h are still where they are, for a client without it
  toys?: Toys | null; // their RC toys (toys.ts); absent until their code has loaded, or from an older build
}

export const SEND_HZ = 15;
export const INTERP_DELAY_MS = 120; // remote players are drawn this far in the past: about two snapshots, so there is one on each side
export const COAST_MS = 250; // when snapshots stop, keep moving at the last speed this long, then stand still
const KEEP = 8; // snapshots kept per player: half a second
// a gap this long between two snapshots is a sender whose page was suspended: they are not blended across it
const GAP_MS = 500;

// What a peer is sent is rounded, in the copy sent only: finer is lost in the drawing, and every snapshot carries it.
// Unrounded, each number is some 18 digits (#1895)
const CM_PER_M = 100; // places and heights to the centimetre, speeds to the cm/s
const MRAD_PER_RAD = 1000; // headings and the walk cycle to the milliradian
const DMG_STEPS = 100; // damage to the hundredth of a point, rounded down: never wrecked on another screen first
const SHARE_STEPS = 100; // a toy plane's wear and paint, and a helicopter's rotor, to the hundredth

const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
const sameCar = (a: CarRef | null, b: CarRef | null) => a?.id === b?.id;
/** `v` to the nearest 1/`per`: `round(x, CM_PER_M)` is x to the centimetre. */
const round = (v: number, per: number) => Math.round(v * per) / per;
const cm = (m: number) => round(m, CM_PER_M);
const mrad = (rad: number) => round(rad, MRAD_PER_RAD);

/** Where a player at `p` is on the car `c`, whose id is `id`, `y` metres above where they stand on it. */
export function toCarFrame(
  p: { x: number; z: number; h: number },
  c: { x: number; z: number; h: number },
  id: string,
  y: number,
): OnCar {
  const dx = p.x - c.x,
    dz = p.z - c.z,
    sn = Math.sin(c.h),
    cs = Math.cos(c.h);
  // the car's right is (cos h, sin h) and its nose (sin h, -cos h): x east, z south, h 0 north
  return { id, x: dx * cs + dz * sn, z: dx * sn - dz * cs, y, h: wrap(p.h - c.h) };
}

/** A pose as sent: to the centimetre and the milliradian. Spreads `p`, so the rest of it goes as it is. */
export const sentPose = <P extends { x: number; z: number; h: number }>(p: P): P => ({
  ...p,
  x: cm(p.x),
  z: cm(p.z),
  h: mrad(p.h),
});

/** Damage as sent: rounded down, so a car close to wrecked isn't wrecked on another screen before its own. */
// The 1e-6 keeps a hundredth a hundredth (0.29 * 100 is 28.999…): a word passed on again, by a host to a player who
// joins or a driver who takes the car over, would otherwise lose 0.01 each time
export const sentDmg = (dmg: number) => Math.floor(dmg * DMG_STEPS + 1e-6) / DMG_STEPS;

/** A car as sent. */
export const sentRef = (c: CarRef): CarRef => ({ ...c, dmg: sentDmg(c.dmg) });

/**
 * The copy of a player's toys that is sent: rounded as the rest of a snapshot is. The builds go as they are, and a
 * plane's wear, paint and paint's ammo only when it has any, and its immunity only while it lasts: the receiver reads one left out as none (session.ts).
 */
function sentToys(t: Toys): Toys {
  const { car, plane } = t;
  const sent: Partial<ToyPlaneState> = {
    ...sentPose(plane),
    y: cm(plane.y),
    pitch: mrad(plane.pitch),
    roll: mrad(plane.roll),
    v: cm(plane.v),
    wear: Math.floor(plane.wear * SHARE_STEPS + 1e-6) / SHARE_STEPS, // down, as damage: never shot down here first
    paint: round(plane.paint, SHARE_STEPS),
  };
  if (!sent.wear) delete sent.wear;
  if (!sent.paint) delete sent.paint;
  if (sent.paintAmmo === null) delete sent.paintAmmo;
  if (!sent.immune) delete sent.immune;
  const out: Toys = {
    seat: t.seat,
    remote: t.remote,
    car: { ...sentPose(car), v: cm(car.v), dmg: sentDmg(car.dmg) },
    plane: sent as ToyPlaneState, // the fields left out are filled back in where it is received
  };
  const { heli } = t;
  if (heli)
    out.heli = {
      ...sentPose(heli),
      y: cm(heli.y),
      pitch: mrad(heli.pitch),
      roll: mrad(heli.roll),
      aim: mrad(heli.aim),
      rotor: round(heli.rotor, SHARE_STEPS),
    };
  return out;
}

/** The copy of a snapshot that is sent, rounded; the snapshot itself is left as it is. */
export function sentSnapshot(s: Snapshot): Snapshot {
  const sent: Snapshot = {
    ...sentPose(s),
    t: Math.round(s.t), // to the millisecond
    vh: mrad(s.vh),
    v: cm(s.v),
    y: cm(s.y),
    phase: mrad(s.phase),
    car: s.car && sentRef(s.car),
    on: s.on && { ...sentPose(s.on), y: cm(s.on.y) },
  };
  if (s.toys) sent.toys = sentToys(s.toys);
  else delete sent.toys; // none to send: not even the field
  return sent;
}

// the five fields only: whatever else a peer put in a place stays out of the buffer's own
function copyOn(from: OnCar, to: OnCar) {
  to.id = from.id;
  to.x = from.x;
  to.z = from.z;
  to.y = from.y;
  to.h = from.h;
  return to;
}

/** Puts `out` where `on` is on the car `c` as it stands now. */
export function fromCarFrame(on: OnCar, c: { x: number; z: number; h: number }, out: Snapshot) {
  const sn = Math.sin(c.h),
    cs = Math.cos(c.h);
  out.x = c.x + on.x * cs + on.z * sn;
  out.z = c.z + on.x * sn - on.z * cs;
  out.h = c.h + on.h;
}

/** The last snapshots of one remote player, and where that player is at a time between or just after them. */
export class SnapshotBuffer {
  private readonly snaps: Snapshot[] = [];
  // `sample` writes a rider's place here, never into the snapshot it came from
  private readonly on: OnCar = { id: '', x: 0, z: 0, y: 0, h: 0 };
  private readonly toys: Toys = blankToys(); // and the toys' places here

  /** the time of the newest snapshot (ms), or -Infinity before the first */
  get newest() {
    return this.snaps.length ? this.snaps[this.snaps.length - 1].t : -Infinity;
  }

  /** Adds a snapshot. One that is older than the newest arrived out of order and is dropped. */
  push(s: Snapshot) {
    if (s.t <= this.newest) return;
    this.snaps.push(s);
    if (this.snaps.length > KEEP) this.snaps.shift();
  }

  /** Writes the player's state at `t` (ms) into `out`; false when there is no snapshot yet. */
  sample(t: number, out: Snapshot): boolean {
    const { snaps } = this;
    if (!snaps.length) return false;
    let i = snaps.length - 1;
    while (i > 0 && snaps[i].t > t) i--;
    const a = snaps[i],
      b = snaps[i + 1];
    Object.assign(out, a);
    out.t = t;
    out.on = a.on ? copyOn(a.on, this.on) : null; // an older build sends none
    out.toys = a.toys ? copyToys(a.toys, this.toys) : null; // toys stand where they were after the newest: never coasted
    if (t <= a.t) return true; // before the oldest: hold it
    if (!b) {
      // after the newest: coast along the line of travel
      const s = Math.min(t - a.t, COAST_MS) / 1000;
      out.x += Math.sin(a.vh) * a.v * s;
      out.z -= Math.cos(a.vh) * a.v * s;
      // stood still: a car drawn here at a speed would hit like a moving one, and so would a toy car
      if (t - a.t >= COAST_MS) {
        out.v = 0;
        if (out.toys) out.toys.car.v = 0;
      }
      return true;
    }
    if (b.t - a.t > GAP_MS) return true; // not across a page that was suspended
    const k = (t - a.t) / (b.t - a.t);
    if (out.toys && b.toys) blendToys(out.toys, b.toys, k); // whether the player got into a car or not
    // got in or out between the two: no blend between a walk and a car
    if (!sameCar(a.car, b.car)) return true;
    out.x = lerp(a.x, b.x, k);
    out.z = lerp(a.z, b.z, k);
    out.y = lerp(a.y, b.y, k);
    out.v = lerp(a.v, b.v, k);
    out.phase = lerp(a.phase, b.phase, k);
    out.h = a.h + wrap(b.h - a.h) * k; // the short way round
    out.vh = a.vh + wrap(b.vh - a.vh) * k;
    // on the same car in both: their place on it too, so a rider walking along a moving car walks along it
    const on = out.on;
    if (on && b.on?.id === on.id) {
      on.x = lerp(on.x, b.on.x, k);
      on.z = lerp(on.z, b.on.z, k);
      on.y = lerp(on.y, b.on.y, k);
      on.h += wrap(b.on.h - on.h) * k;
    }
    return true;
  }
}

/** An empty snapshot, for `sample` to write into. */
export const blankSnapshot = (): Snapshot => ({
  t: 0,
  x: 0,
  z: 0,
  h: 0,
  vh: 0,
  v: 0,
  y: 0,
  phase: 0,
  hidden: false,
  car: null,
  on: null,
});
