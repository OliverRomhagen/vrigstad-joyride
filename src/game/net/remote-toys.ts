// Multiplayer prototype (lab: multiplayer) with the RC toys (lab rc, #703): the other players' toys, drawn where their
// snapshots say. Each player flies only their own: here the others' car is a car of the village that nobody here
// drives (mode 'remote', as a car another player drives is), and their plane only a mesh. Neither is stepped here.
// A toy whose build this game refuses, or that isn't the kind of toy it is sent as, isn't drawn. No three.js or DOM.
import { type Car, CarMode } from '#game/cars';
import { buildToy, type ToyBuild, ToyMotion } from '#game/sim/toy-parts';
import type { ToyRoom } from './session';
import type { Toys } from './toys';

/** m above the ground past which a plane with its motor off is gliding, and the air turns its propeller a little */
const GLIDING_M = 0.3;
/** the share of its full turns the air gives the propeller of a plane gliding */
const GLIDE_SPIN = 0.08;

/** Where a plane is drawn: its wheels' bottom at (x, y, z), y above sea level, and its attitude (rad). */
type PlaneAt = { x: number; y: number; z: number; h: number; pitch: number; roll: number };

/** A plane's mesh, as render/rc-plane-mesh.ts draws one. */
export interface ToyPlaneMesh {
  update(at: Readonly<PlaneAt>, spin: number, broken: boolean, dt: number): void;
  remove(): void;
}

/** What the others' toys read from the rest of the game. */
export interface RemoteToysDeps {
  /** makes an RC car nobody here drives, in the village */
  addCar(x: number, z: number, h: number): Car;
  removeCar(c: Car): void;
  placeCar(c: Car): void;
  makePlane(): ToyPlaneMesh;
  groundAt(x: number, z: number): number;
  /** this computer's clock (ms), for the propeller */
  clock(): number;
}

/** One player's toys as drawn here, and the builds last checked for them. */
type Shown = {
  car: Car | null;
  plane: ToyPlaneMesh | null;
  carBuild: ToyBuild | null; // the build object last checked, and whether it makes a car that rolls
  carOk: boolean;
  planeBuild: ToyBuild | null;
  planeOk: boolean;
  last: number; // this clock at the last show
};

/** Whether `build` makes a toy that moves as `motion`: what the parts add up to, refused or of the other kind. */
const builds = (build: ToyBuild, motion: ToyMotion) => buildToy(build).numbers?.motion === motion;

/** Draws every other player's toys. */
export class RemoteToys implements Pick<ToyRoom, 'show' | 'remove'> {
  private readonly g: RemoteToysDeps;
  private readonly shown = new Map<string, Shown>();
  private readonly at: PlaneAt = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };

  constructor(g: RemoteToysDeps) {
    this.g = g;
  }

  /** Draws the toys of the player `id` as `toys` has them, making them the first time. */
  show(id: string, toys: Toys) {
    const { g } = this,
      clock = g.clock();
    let s = this.shown.get(id);
    if (!s) {
      s = { car: null, plane: null, carBuild: null, carOk: false, planeBuild: null, planeOk: false, last: clock };
      this.shown.set(id, s);
    }
    const dt = Math.min(0.1, Math.max(0, clock - s.last) / 1000);
    s.last = clock;
    // a build is checked when it changes, not every frame: each snapshot brings the same parts again
    const { car, plane } = toys;
    if (!sameBuild(car.build, s.carBuild)) {
      s.carBuild = car.build;
      s.carOk = builds(car.build, ToyMotion.ROLLS);
    }
    if (!sameBuild(plane.build, s.planeBuild)) {
      s.planeBuild = plane.build;
      s.planeOk = builds(plane.build, ToyMotion.FLIES);
    }

    if (!s.carOk) this.dropCar(s);
    else {
      if (!s.car) s.car = g.addCar(car.x, car.z, car.h);
      const c = s.car;
      c.mode = CarMode.REMOTE;
      c.x = car.x;
      c.z = car.z;
      c.h = c.vh = car.h;
      c.v = car.v;
      c.dmg = car.dmg;
      g.placeCar(c);
    }

    if (!s.planeOk) this.dropPlane(s);
    else {
      if (!s.plane) s.plane = g.makePlane();
      const at = this.at,
        ground = g.groundAt(plane.x, plane.z);
      at.x = plane.x;
      at.y = ground + plane.y;
      at.z = plane.z;
      at.h = plane.h;
      at.pitch = plane.pitch;
      at.roll = plane.roll;
      s.plane.update(at, plane.motor ? 1 : plane.y > GLIDING_M ? GLIDE_SPIN : 0, plane.broken, dt);
    }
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

// the same parts in the same slots
function sameBuild(a: ToyBuild, b: ToyBuild | null) {
  if (a === b) return true;
  if (!b) return false;
  const ka = Object.keys(a) as (keyof ToyBuild)[];
  return ka.length === Object.keys(b).length && ka.every(k => a[k] === b[k]);
}
