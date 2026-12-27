// Multiplayer prototype (lab: multiplayer) with the RC toys (lab rc, #703): the other players' toys, drawn where their
// snapshots say. Each player flies only their own: here the others' car is a car of the village that nobody here
// drives (mode 'remote', as a car another player drives is), and their plane and helicopter only meshes. None is
// stepped here.
// A toy whose build this game refuses, or that isn't the kind of toy it is sent as, isn't drawn. No three.js or DOM.
// A car drawn at a speed hits what it meets as a moving one would, so the speed a peer sends is checked here: their car
// moves only while they steer it from within its range, and never faster than its parts allow. A plane's guns fire here
// as many shots as its player's did, from where it is drawn, of the ammo its build loads; and your own plane's shots are
// checked against it as drawn, for the fights (toy-fights.ts). A helicopter's guns do the same, and its pods as many
// missiles, of the kind its player picked; nothing hits a helicopter yet.
import { type Car, CarMode } from '#game/cars';
import { AmmoId } from '#game/sim/ammo';
import { heliTopMs } from '#game/sim/rc-heli';
import {
  alongNose,
  type GunMounts,
  type GunShot,
  type GunTimers,
  gunShot,
  HELI_GUNS,
  heliGunPose,
  type MissileFlight,
  missileFlare,
  missileShot,
  newGunTimers,
  PLANE_GUNS,
  pickLauncher,
  type ShotFlare,
  ShotStream,
  stepGuns,
  toyShotSeed,
} from '#game/sim/toy-guns';
import { shotPassesPlane } from '#game/sim/toy-hits';
import { RANGE_M, ToyKind } from '#game/sim/toy-kinds';
import {
  buildToy,
  carSpecOf,
  heliSpecOf,
  type MountedGun,
  type MountedLauncher,
  sameBuild,
  type ToyBuild,
  ToyMotion,
  type ToyNumbers,
} from '#game/sim/toy-parts';
import type { VehicleSpec } from '#game/sim/vehicle-spec';
import { clamp } from '#world/math';
import type { Rnd } from '#world/random';
import type { ToyRoom } from './session';
import { TOY_JUMP_M, type ToyHeliState, type Toys } from './toys';

/** m above the ground past which a plane with its motor off is gliding, and the air turns its propeller a little */
const GLIDING_M = 0.3;
/** the share of its full turns the air gives the propeller of a plane gliding */
const GLIDE_SPIN = 0.08;
/** m past the car's range that its owner may stand and still steer it: they are drawn a little behind where they are */
const RANGE_SLACK_M = 5;
/**
 * how much faster than its build's top speed a car may be sent going, or a helicopter's shots carry its speed: a
 * little, for a slope, a shove or a dive
 */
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
 * missiles a helicopter's pods may still owe here, past which the rest are dropped: a pod fires one every half second
 * at the quickest, so a stall in the snapshots doesn't send a volley long after its player let go
 */
const MISSILES_OWED_MAX = 3;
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

/** Where a helicopter is drawn: its skids' bottom at (x, y, z), y above sea level as the sim's is, and its attitude (rad). */
type HeliAt = PlaneAt;

/** A helicopter's mesh, as render/rc-heli-mesh.ts draws one. */
export interface ToyHeliMesh {
  update(at: Readonly<HeliAt>, spin: number, broken: boolean, dt: number): void;
  /** draws it as `build` is built: its body, its rotor, and a gun or a pod on each mount and pylon that has one */
  build(build: ToyBuild): void;
  /** leaves it out of the picture until the next update: its player's snapshot said nothing of it */
  hide(): void;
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
  makeHeli(): ToyHeliMesh;
  groundAt(x: number, z: number): number;
  /** this computer's clock (ms), for the propeller */
  clock(): number;
  /**
   * fires a shot of `ammo` `sizeK` the size of the pickadoll's from where `shot` says, at its speed: another player's; a
   * missile with the look `flare` and the flight `flight`
   */
  fireShot(
    shot: Readonly<GunShot>,
    sizeK: number,
    seed: number,
    ammo: AmmoId,
    flare?: Readonly<ShotFlare> | null,
    flight?: Readonly<MissileFlight> | null,
  ): void;
  rnd: Rnd; // the guns' spread: a stream of its own
  /**
   * where you watch from (the camera, which follows a toy you steer, not where you stand): a plane or a helicopter
   * further than SHOTS_SEEN_M off fires none of its shots here
   */
  youAt(): Readonly<{ x: number; z: number }>;
}

/**
 * A toy's guns as fired here: as its build has them, what they fire, their timers, the shots its player had fired as
 * last sent (null before the first), and how many of those are still to fire here.
 */
type Battery = {
  guns: readonly MountedGun[];
  ammo: AmmoId;
  timers: GunTimers;
  shots: number | null;
  owed: number;
  readonly stream: ShotStream; // whose shots, for their colours
  readonly mounts: GunMounts; // where on the toy the guns are
};

const newBattery = (stream: ShotStream, mounts: GunMounts): Battery => ({
  guns: NO_GUNS,
  ammo: AmmoId.GEGGA,
  timers: [],
  shots: null,
  owed: 0,
  stream,
  mounts,
});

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
  planeGuns: Battery;
  drawn: PlaneAt; // where the plane was drawn last, which your shots are checked against
  flying: boolean; // and whether it was in the air then, whole, not shot down nor just thrown: none land on it otherwise
  heli: ToyHeliMesh | null;
  heliBuild: ToyBuild | undefined;
  heliOk: boolean;
  heliAt: number;
  heliGuns: Battery;
  launchers: readonly MountedLauncher[]; // the helicopter's pods, as its build has them
  missiles: number | null; // its missiles as last sent, null before the first
  missilesOwed: number;
  missileT: number; // s until its next missile may fire here, as its pod waits there
  heliDrawn: HeliAt; // where the helicopter was drawn last, which its velocity is worked out from
  heliSeen: boolean; // whether it was drawn on the frame before, whole: only then is there a velocity
  heliTopMs: number; // the fastest its build flies (m/s), a little over: no faster is its velocity taken
  heliV: { x: number; y: number; z: number }; // its velocity as drawn (m/s), which its shots carry
  last: number; // this clock at the last show
};

const NO_GUNS: readonly MountedGun[] = [];
const NO_LAUNCHERS: readonly MountedLauncher[] = [];

/** Loads `b` with the guns and ammo of the build that adds up to `n`; none for a refused one. */
function arm(b: Battery, n: ToyNumbers | null) {
  b.guns = n?.guns ?? NO_GUNS;
  b.ammo = n?.ammo ?? AmmoId.GEGGA;
  b.timers = newGunTimers(b.guns);
}

/**
 * What is still owed of a count that was `before` (null the first time it is heard) and is `now`, with `owed` owed
 * already, at most `max`: none the first time, and none after a count that went back (a player who reloaded).
 */
function owedAfter(owed: number, before: number | null, now: number, max: number) {
  if (before === null) return 0;
  if (now < before) return 0;
  return Math.min(max, owed + now - before);
}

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
  private readonly heliAt: HeliAt = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  private readonly aimed: HeliAt = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 }; // the helicopter as its guns fire from it
  private readonly flight: MissileFlight = { burnS: 0 };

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
        planeGuns: newBattery(ShotStream.PLANE_GUNS, PLANE_GUNS),
        drawn: { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 },
        flying: false,
        heli: null,
        heliBuild: undefined,
        heliOk: false,
        heliAt: Number.NEGATIVE_INFINITY,
        heliGuns: newBattery(ShotStream.HELI_GUNS, HELI_GUNS),
        launchers: NO_LAUNCHERS,
        missiles: null,
        missilesOwed: 0,
        missileT: 0,
        heliDrawn: { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 },
        heliSeen: false,
        heliTopMs: 0,
        heliV: { x: 0, y: 0, z: 0 },
        last: clock,
      };
      this.shown.set(id, s);
    }
    const sinceS = Math.max(0, clock - s.last) / 1000, // the real time since the last show, for the helicopter's speed
      dt = Math.min(0.1, sinceS);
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
      arm(s.planeGuns, n);
      if (n && plane.build) s.plane?.build(plane.build);
    }
    const { heli } = toys;
    if (heli && !sameBuild(heli.build, s.heliBuild) && clock - s.heliAt >= REBUILD_MS) {
      s.heliBuild = heli.build;
      s.heliAt = clock;
      const n = builds(heli.build, ToyMotion.HOVERS);
      s.heliOk = n !== null;
      arm(s.heliGuns, n);
      s.launchers = n?.launchers ?? NO_LAUNCHERS;
      s.heliTopMs = n ? heliTopMs(heliSpecOf(n)) * TOP_SPEED_SLACK : 0;
      if (n && heli.build) s.heli?.build(heli.build);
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
    alongNose(this.at, plane.v, this.carry);
    this.fireOwed(s.planeGuns, s.seat, plane.shots, plane.broken || !s.planeOk, far, this.at, this.carry, dt);

    if (!heli || !s.heliOk) {
      // refused, it goes (and is made again at most once every REBUILD_MS); left out of a snapshot, it is only hidden,
      // so a peer whose snapshots flip between one and none costs no new mesh
      if (!s.heliOk) this.dropHeli(s);
      else s.heli?.hide();
      s.heliSeen = false;
      // gone, or refused: nothing it fired is owed, and a count heard again later starts afresh
      s.heliGuns.shots = s.missiles = null;
      s.heliGuns.owed = s.missilesOwed = 0;
      return;
    }
    this.showHeli(s, heli, dt, sinceS);
    const heliFar = Math.hypot(heli.x - you.x, heli.z - you.z) > SHOTS_SEEN_M,
      aimed = heliGunPose(this.heliAt, heli.aim, this.aimed);
    this.fireOwed(s.heliGuns, s.seat, heli.shots, heli.broken, heliFar, aimed, s.heliV, dt);
    this.fireMissilesOwed(s, heli.missiles, heli.home, heli.broken, heliFar, aimed, dt);
  }

  // draws the helicopter where `heli` has it, and works out its velocity from where it was drawn the show before,
  // `sinceS` ago, no faster than its build flies
  private showHeli(s: Shown, heli: Readonly<ToyHeliState>, dt: number, sinceS: number) {
    if (!s.heli) {
      s.heli = this.g.makeHeli();
      if (s.heliBuild) s.heli.build(s.heliBuild);
    }
    const at = this.heliAt,
      d = s.heliDrawn,
      v = s.heliV;
    at.x = heli.x;
    at.y = this.g.groundAt(heli.x, heli.z) + heli.y;
    at.z = heli.z;
    at.h = heli.h;
    at.pitch = heli.pitch;
    at.roll = heli.roll;
    s.heli.update(at, heli.rotor, heli.broken, dt);
    // a jump (back at its stand: as far as the snapshots don't blend across) is no speed, and nor is a first frame or one
    // with no time in it
    const moved = Math.hypot(at.x - d.x, at.y - d.y, at.z - d.z);
    if (s.heliSeen && sinceS > 0 && !heli.broken && moved < TOY_JUMP_M) {
      const speed = moved / sinceS,
        k = (speed > s.heliTopMs ? s.heliTopMs / speed : 1) / sinceS; // catching up after a stall is no speed of its own
      v.x = (at.x - d.x) * k;
      v.y = (at.y - d.y) * k;
      v.z = (at.z - d.z) * k;
    } else if (sinceS > 0) v.x = v.y = v.z = 0;
    Object.assign(d, at);
    s.heliSeen = !heli.broken;
  }

  // the shots a toy's player fired since the last snapshot, fired here at its guns' own pace from where it is drawn,
  // `at`, moving at `carry`, its guns where `b.mounts` says; one `far` from you is counted off as it would fire, and not
  // fired; none while it is `gone` (broken, or not drawn)
  private fireOwed(
    b: Battery,
    seat: number,
    shots: number,
    gone: boolean,
    far: boolean,
    at: Readonly<PlaneAt>,
    carry: Readonly<{ x: number; y: number; z: number }>,
    dt: number,
  ) {
    b.owed = owedAfter(b.owed, b.shots, shots, OWED_MAX);
    b.shots = shots;
    if (gone) b.owed = 0;
    const n = stepGuns(b.timers, b.guns, b.owed > 0, dt, this.firing);
    for (let k = 0; k < n && b.owed > 0; k++, b.owed--) {
      if (far) continue;
      const mounted = b.guns[this.firing[k]],
        seed = toyShotSeed(seat, shots - b.owed, b.stream); // the shot's number, as its player had it: its colour as there
      this.g.fireShot(gunShot(at, carry, mounted, this.g.rnd, this.shot, b.mounts), mounted.gun.sizeK, seed, b.ammo);
    }
  }

  // the missiles the helicopter's player fired since the last snapshot, one at a time as its pods wait their coolS, of
  // the kind `home` says (the one picked now: a swap between two snapshots fires the last few as the new kind), from its
  // pods of that kind in turn as its player's left them (pickLauncher, by the missile's number)
  private fireMissilesOwed(
    s: Shown,
    missiles: number,
    home: boolean,
    gone: boolean,
    far: boolean,
    at: Readonly<HeliAt>,
    dt: number,
  ) {
    s.missilesOwed = owedAfter(s.missilesOwed, s.missiles, missiles, MISSILES_OWED_MAX);
    s.missiles = missiles;
    if (gone) s.missilesOwed = 0;
    s.missileT = Math.max(0, s.missileT - dt);
    if (s.missilesOwed <= 0 || s.missileT > 0) return;
    const n = missiles - s.missilesOwed, // the missile's number, as its player had it
      mounted = pickLauncher(s.launchers, home, n);
    s.missilesOwed--;
    if (!mounted) return; // a build without that kind: the build and the count disagree for a snapshot
    const { launcher } = mounted;
    s.missileT = launcher.coolS;
    if (far) return;
    const shot = missileShot(at, s.heliV, mounted, this.shot, HELI_GUNS);
    if (!shot) return;
    this.flight.homing = launcher.homing; // homing locks on here, onto what this screen has ahead of it (sim/shots.ts)
    this.flight.burnS = launcher.burnS;
    this.g.fireShot(
      shot,
      launcher.sizeK,
      toyShotSeed(s.seat, n, ShotStream.HELI_MISSILES),
      s.heliGuns.ammo,
      missileFlare(launcher),
      this.flight,
    );
  }

  /**
   * The player whose plane, as drawn last, a shot of yours passed this frame, moving from `a` to `b`; null for none. Only
   * a plane in the air, whole, not shot down and not just thrown (`immune`): its owner refuses hits on any other.
   */
  planeHit(a: Readonly<{ x: number; y: number; z: number }>, b: Readonly<{ x: number; y: number; z: number }>) {
    for (const [id, s] of this.shown) if (s.flying && shotPassesPlane(a, b, s.drawn)) return id;
    return null;
  }

  /**
   * For the test hook: each other player's stand, the builds their toys are drawn with, their car's top speed (m/s), and
   * whether their plane and helicopter are drawn.
   */
  get report() {
    return [...this.shown].map(([id, s]) => ({
      id,
      seat: s.seat,
      carBuild: s.carBuild ? { ...s.carBuild } : null, // copies of the session's builds: the hook only reads
      planeBuild: s.planeBuild ? { ...s.planeBuild } : null,
      heliBuild: s.heliBuild ? { ...s.heliBuild } : null,
      car: s.car && { x: s.car.x, z: s.car.z, topMs: s.car.T.max },
      plane: s.planeOk,
      heli: s.heli !== null,
    }));
  }

  /** Takes the toys of the player `id` away. */
  remove(id: string) {
    const s = this.shown.get(id);
    if (!s) return;
    this.shown.delete(id);
    this.dropCar(s);
    this.dropPlane(s);
    this.dropHeli(s);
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

  private dropHeli(s: Shown) {
    s.heliSeen = false;
    if (!s.heli) return;
    s.heli.remove();
    s.heli = null;
  }
}
