// Multiplayer prototype (lab: multiplayer) with the RC toys (lab rc, #703): the other players' toys, drawn where their
// snapshots say. Each player flies only their own: here the others' car is a car of the village that nobody here
// drives (mode 'remote', as a car another player drives is), and their plane only a mesh. Neither is stepped here.
// A toy whose build this game refuses, or that isn't the kind of toy it is sent as, isn't drawn. No three.js or DOM.
// A car drawn at a speed hits what it meets as a moving one would, so the speed a peer sends is checked here: their car
// moves only while they steer it from within its range, and never faster than its parts allow. A plane's guns fire here
// as many shots as its player's did, from where it is drawn, of the ammo its build loads; and your own plane's shots are
// checked against it as drawn, for the fights (toy-fights.ts).
import { type Car, CarMode } from '#game/cars';
import { AmmoId } from '#game/sim/ammo';
import {
  alongNose,
  type GunShot,
  type GunTimers,
  gunShot,
  newGunTimers,
  stepGuns,
  toyShotSeed,
} from '#game/sim/toy-guns';
import { shotPassesPlane } from '#game/sim/toy-hits';
import { RANGE_M, ToyKind } from '#game/sim/toy-kinds';
import {
  buildToy,
  carSpecOf,
  type MountedGun,
  sameBuild,
  type ToyBuild,
  ToyMotion,
  type ToyNumbers,
} from '#game/sim/toy-parts';
import type { VehicleSpec } from '#game/sim/vehicle-spec';
import { clamp } from '#world/math';
import type { Rnd } from '#world/random';
import type { ToyRoom } from './session';
import type { Toys } from './toys';

/** m above the ground past which a plane with its motor off is gliding, and the air turns its propeller a little */
const GLIDING_M = 0.3;
/** the share of its full turns the air gives the propeller of a plane gliding */
const GLIDE_SPIN = 0.08;
/** m past the car's range that its owner may stand and still steer it: they are drawn a little behind where they are */
const RANGE_SLACK_M = 5;
/** how much faster than its build's top speed a car may be sent going: a little, for a slope or a shove */
const TOP_SPEED_SLACK = 1.1;
/**
 * ms a peer's toy is checked and made again at most once in: a build that flips between one this game takes and one it
 * refuses would otherwise have the car taken away and made again, or the plane's mesh built again, with every snapshot
 */
export const REBUILD_MS = 1000;
/**
 * shots a plane's guns may still owe here, past which the rest are dropped: about a second of a pair's, so after a
 * stall in the snapshots the guns don't go on firing long after its player let go
 */
const OWED_MAX = 14;
/**
 * m from you past which a plane's shots aren't fired here, only counted off: they would land too far off to see, and
 * would take room in the shots in the air (pickadoll.ts) for nothing
 */
export const SHOTS_SEEN_M = 150;

/** Where a plane is drawn: at (x, y, z), y above sea level as the sim's is, GEAR_M above its wheels' bottom, and its attitude (rad). */
type PlaneAt = { x: number; y: number; z: number; h: number; pitch: number; roll: number };

/** A plane's mesh, as render/rc-plane-mesh.ts draws one. */
export interface ToyPlaneMesh {
  update(at: Readonly<PlaneAt>, spin: number, broken: boolean, dt: number): void;
  /** draws it as `build` is built: its body, its motor and a gun on each mount that has one */
  build(build: ToyBuild): void;
  /** shows what shots did to it: its wear (1 shot down) and its paint, of the ammo `paintAmmo` */
  mark(wear: number, paint: number, paintAmmo: AmmoId | null): void;
  remove(): void;
}

/** What the others' toys read from the rest of the game. */
export interface RemoteToysDeps {
  /** makes an RC car nobody here drives, in the village */
  addCar(x: number, z: number, h: number): Car;
  removeCar(c: Car): void;
  placeCar(c: Car): void;
  /** draws a car as `build` is built, what turns on it turned on by `dt` s with its speed */
  fitCar(c: Car, build: ToyBuild, dt: number): void;
  makePlane(): ToyPlaneMesh;
  groundAt(x: number, z: number): number;
  /** this computer's clock (ms), for the propeller */
  clock(): number;
  /** fires a shot of `ammo` `sizeK` the size of the pickadoll's from where `shot` says, at its speed: another player's */
  fireShot(shot: Readonly<GunShot>, sizeK: number, seed: number, ammo: AmmoId): void;
  rnd: Rnd; // the guns' spread: a stream of its own
  /**
   * where you watch from (the camera, which follows a toy you steer, not where you stand): a plane further than
   * SHOTS_SEEN_M off fires none of its shots here
   */
  youAt(): Readonly<{ x: number; z: number }>;
}

/** One player's toys as drawn here, and the builds last checked for them. */
type Shown = {
  car: Car | null;
  plane: ToyPlaneMesh | null;
  carBuild: ToyBuild | undefined; // the build last checked, and whether it makes a car that rolls
  carNumbers: ToyNumbers | null; // what the car's build adds up to, null when it makes no car that rolls
  carBase: VehicleSpec | null; // the drawn car's own spec, which its build's numbers are put on, as on the owner's
  carAt: number; // this clock when the car's build was last checked
  planeBuild: ToyBuild | undefined;
  planeOk: boolean;
  planeAt: number;
  seat: number; // the stand their toys belong to, as last shown
  guns: readonly MountedGun[]; // the plane's, as its build has them
  ammo: AmmoId; // what they fire
  drawn: PlaneAt; // where the plane was drawn last, which your shots are checked against
  flying: boolean; // and whether it was in the air then, whole, not shot down nor just thrown: none land on it otherwise
  timers: GunTimers;
  shots: number | null; // the plane's shots as last sent, null before the first
  owed: number; // shots it fired there that are still to fire here
  last: number; // this clock at the last show
};

const NO_GUNS: readonly MountedGun[] = [];

/** What `build` adds up to when it makes a toy that moves as `motion`; null when the parts are refused, or make the other kind. */
function builds(build: ToyBuild | undefined, motion: ToyMotion): ToyNumbers | null {
  const n = build && buildToy(build).numbers;
  return n && n.motion === motion ? n : null;
}

/** Draws every other player's toys. */
export class RemoteToys implements Pick<ToyRoom, 'show' | 'remove'> {
  private readonly g: RemoteToysDeps;
  private readonly shown = new Map<string, Shown>();
  private readonly at: PlaneAt = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  private readonly firing: number[] = [];
  private readonly shot: GunShot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  private readonly carry = { x: 0, y: 0, z: 0 }; // the plane's velocity, which its shots carry

  constructor(g: RemoteToysDeps) {
    this.g = g;
  }

  /**
   * Draws the toys of the player `id` as `toys` has them, making them the first time, with the player at `owner`: their
   * car moves only while they steer it from within its range.
   */
  show(id: string, toys: Toys, owner: { x: number; z: number }) {
    const { g } = this,
      clock = g.clock();
    let s = this.shown.get(id);
    if (!s) {
      s = {
        car: null,
        plane: null,
        carBuild: undefined,
        carNumbers: null,
        carBase: null,
        carAt: Number.NEGATIVE_INFINITY,
        planeBuild: undefined,
        planeOk: false,
        planeAt: Number.NEGATIVE_INFINITY,
        seat: toys.seat,
        guns: NO_GUNS,
        ammo: AmmoId.GEGGA,
        drawn: { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 },
        flying: false,
        timers: [],
        shots: null,
        owed: 0,
        last: clock,
      };
      this.shown.set(id, s);
    }
    const dt = Math.min(0.1, Math.max(0, clock - s.last) / 1000);
    s.last = clock;
    s.seat = toys.seat;
    // a build is checked when it changes, not every frame, and at most once every REBUILD_MS: until then the toy stays
    // as it was checked last
    const { car, plane } = toys;
    if (!sameBuild(car.build, s.carBuild) && clock - s.carAt >= REBUILD_MS) {
      s.carBuild = car.build;
      s.carAt = clock;
      s.carNumbers = builds(car.build, ToyMotion.ROLLS);
      if (s.car && s.carBase && s.carNumbers) s.car.T = carSpecOf(s.carBase, s.carNumbers);
    }
    if (!sameBuild(plane.build, s.planeBuild) && clock - s.planeAt >= REBUILD_MS) {
      s.planeBuild = plane.build;
      s.planeAt = clock;
      const n = builds(plane.build, ToyMotion.FLIES);
      s.planeOk = n !== null;
      s.guns = n?.guns ?? NO_GUNS;
      s.ammo = n?.ammo ?? AmmoId.GEGGA;
      s.timers = newGunTimers(s.guns);
      if (n && plane.build) s.plane?.build(plane.build);
    }

    if (!s.carNumbers) this.dropCar(s);
    else {
      if (!s.car) {
        s.car = g.addCar(car.x, car.z, car.h);
        s.carBase = s.car.T;
        s.car.T = carSpecOf(s.carBase, s.carNumbers); // their build's numbers, as their own car has them: the fan buggy's lower top speed too
      }
      const c = s.car;
      c.mode = CarMode.REMOTE;
      c.x = car.x;
      c.z = car.z;
      c.h = c.vh = car.h;
      const steered =
        toys.remote === ToyKind.CAR &&
        Math.hypot(owner.x - car.x, owner.z - car.z) <= RANGE_M[ToyKind.CAR] + RANGE_SLACK_M;
      const top = c.T.max * TOP_SPEED_SLACK;
      c.v = steered ? clamp(car.v, -top, top) : 0;
      c.dmg = car.dmg;
      g.placeCar(c);
      if (s.carBuild) g.fitCar(c, s.carBuild, dt);
    }

    s.flying = false;
    if (!s.planeOk) this.dropPlane(s);
    else {
      if (!s.plane) {
        s.plane = g.makePlane();
        if (s.planeBuild) s.plane.build(s.planeBuild);
      }
      const at = this.at,
        ground = g.groundAt(plane.x, plane.z);
      at.x = plane.x;
      at.y = ground + plane.y;
      at.z = plane.z;
      at.h = plane.h;
      at.pitch = plane.pitch;
      at.roll = plane.roll;
      const down = plane.wear >= 1; // shot down: its motor is dead, and its propeller stands still
      s.plane.update(at, plane.motor ? 1 : plane.y > GLIDING_M && !down ? GLIDE_SPIN : 0, plane.broken, dt);
      s.plane.mark(plane.wear, plane.paint, plane.paintAmmo);
      Object.assign(s.drawn, at);
      s.flying = !plane.broken && !down && !plane.immune && plane.y > GLIDING_M;
    }
    const you = g.youAt(),
      far = Math.hypot(plane.x - you.x, plane.z - you.z) > SHOTS_SEEN_M;
    this.fireOwed(s, plane.shots, plane.broken || !s.planeOk, far, plane.v, dt);
  }

  // the shots the plane's player fired since the last snapshot, fired here at its guns' own pace from where it is drawn;
  // one `far` from you is counted off as it would fire, and not fired
  private fireOwed(s: Shown, shots: number, gone: boolean, far: boolean, v: number, dt: number) {
    // the first time none are owed, and after a count that went back (a player who reloaded) none still are
    if (s.shots !== null && shots > s.shots) s.owed = Math.min(OWED_MAX, s.owed + shots - s.shots);
    else if (s.shots !== null && shots < s.shots) s.owed = 0;
    s.shots = shots;
    if (gone) s.owed = 0;
    const n = stepGuns(s.timers, s.guns, s.owed > 0, dt, this.firing);
    for (let k = 0; k < n && s.owed > 0; k++, s.owed--) {
      if (far) continue;
      const mounted = s.guns[this.firing[k]],
        seed = toyShotSeed(s.seat, shots - s.owed); // the shot's number, as its player had it: its colour as there
      this.g.fireShot(
        gunShot(this.at, alongNose(this.at, v, this.carry), mounted, this.g.rnd, this.shot),
        mounted.gun.sizeK,
        seed,
        s.ammo,
      );
    }
  }

  /**
   * The player whose plane, as drawn last, a shot of yours passed this frame, moving from `a` to `b`; null for none. Only
   * a plane in the air, whole, not shot down and not just thrown (`immune`): its owner refuses hits on any other.
   */
  planeHit(a: Readonly<{ x: number; y: number; z: number }>, b: Readonly<{ x: number; y: number; z: number }>) {
    for (const [id, s] of this.shown) if (s.flying && shotPassesPlane(a, b, s.drawn)) return id;
    return null;
  }

  /** For the test hook: each other player's stand, the builds their toys are drawn with, and their car's top speed (m/s). */
  get report() {
    return [...this.shown].map(([id, s]) => ({
      id,
      seat: s.seat,
      carBuild: s.carBuild ? { ...s.carBuild } : null, // copies of the session's builds: the hook only reads
      planeBuild: s.planeBuild ? { ...s.planeBuild } : null,
      car: s.car && { x: s.car.x, z: s.car.z, topMs: s.car.T.max },
      plane: s.planeOk,
    }));
  }

  /** Takes the toys of the player `id` away. */
  remove(id: string) {
    const s = this.shown.get(id);
    if (!s) return;
    this.shown.delete(id);
    this.dropCar(s);
    this.dropPlane(s);
  }

  private dropCar(s: Shown) {
    if (!s.car) return;
    this.g.removeCar(s.car);
    s.car = null;
  }

  private dropPlane(s: Shown) {
    if (!s.plane) return;
    s.plane.remove();
    s.plane = null;
  }
}
