// Lab experiment rc (#703): radio-controlled toys. An RC car and an RC plane stand by Torget; E beside one takes its
// remote, and you steer it from where you stand, holding the remote, while the camera follows the toy. E again puts the
// remote down, and so does walking out of its range: the toy carries on without you (the car stops, the plane glides
// down) and waits where it ended up. A toy that breaks (the plane into a wall, the car wrecked or in the lake) is back
// at its stand a moment later.
// The car is a car to the sim, of type `rc` (VEHICLE_SPECS), driven by the Fleet's drive() like any other; only the
// plane has a model of its own (sim/rc-plane.ts). No three.js, no DOM.
import { clamp, wrap } from '#world/math';
import { type Car, CarMode, type Fleet, NO_FLAT } from './cars';
import { wrecked } from './health';
import type { PlayerState } from './player';
import {
  newPlane,
  PlaneEvent,
  type PlaneSpec,
  type PlaneStick,
  type PlaneWorld,
  type RcPlane,
  stepPlane,
  stickToward,
  throwPlane,
} from './sim/rc-plane';
import { aimClimbMaxRad, buildToy, carSpecOf, DEFAULT_BUILDS, planeSpecOf, type ToyBuild } from './sim/toy-parts';
import type { GameState, ViewState } from './state';

type Point = { x: number; z: number };

/** The toys you can steer. */
export const ToyKind = { CAR: 'car', PLANE: 'plane' } as const;
export type ToyKind = (typeof ToyKind)[keyof typeof ToyKind];

/** m from a toy that E reaches it, as a car's door */
const REACH_M = 2.2;
/** m behind the plane's tail that `go rc` puts you: within REACH_M, and nearer the plane than the car beside it */
const BEHIND_PLANE_M = 1.5;
/** m from its stand that the plane still counts as at it, for `go rc` */
const AT_HOME_M = 0.1;
/** m from you each toy answers its remote; past it, the signal is lost and the toy carries on alone */
export const RANGE_M: Readonly<Record<ToyKind, number>> = { [ToyKind.CAR]: 80, [ToyKind.PLANE]: 180 };
/** the share of the range past which the signal starts to break up, shown as fewer bars */
const SIGNAL_FADE_FROM = 0.8;
/** s a broken or drowned toy lies where it is before it is back at its stand */
const BROKEN_S = 2.5;
/** m you may be moved from where you stood (a push, a respawn) before the remote drops from your hands */
const STAND_SLACK_M = 1.5;
/** rad the camera comes down behind the plane per rad its aim climbs, flying with the mouse, so a climb looks up */
const AIM_CAMERA_PITCH_PER_RAD = 0.6;
/**
 * rad the lowest the mouse puts the camera on foot (the look clamp in main.ts): flying with the mouse takes it lower, as
 * a steep climb is seen from below, so with the setting turned off mid-flight it eases back up to here
 */
const CAMERA_PITCH_MOUSE_MIN_RAD = 0.06;

/**
 * How strong the remote's signal is at `d` m from you, for a toy of range `range` m: 1 close by, falling to 0 over the
 * last fifth of the range, and 0 beyond it.
 */
export function signalAt(d: number, range: number) {
  if (d >= range) return 0;
  const from = range * SIGNAL_FADE_FROM;
  return d <= from ? 1 : 1 - (d - from) / (range - from);
}

/** A build's numbers: the toys' own builds always add up, so one that doesn't is a mistake in the catalogue. */
function built(build: ToyBuild) {
  const r = buildToy(build);
  if (!r.numbers) throw new Error(`RC toy build refused: ${r.refusal}`);
  return r.numbers;
}

/** What the controller reads from the rest of the game. */
export interface RcLabDeps {
  coarse: boolean; // a touch screen: the controls are the joystick and the pad's buttons, not keys
  readonly mouseFlies: boolean; // the `fly-with-mouse` setting: the mouse points the plane where to go
  // the `invert-climb` setting: pushing the stick forward (W, up) dives, as a model plane's stick does. Off by default:
  // forward is the key that drives the car forward, and "up goes up" is what someone who has never flown expects
  readonly invertClimb: boolean;
  game: Pick<GameState, 'started' | 'inCar' | 'onRoof' | 'titleCardT'>;
  view: Pick<ViewState, 'camYaw' | 'camPitch' | 'lookOff'>; // the camera looks down at a toy as you take its remote, and back at you after; a plane is thrown where it looks
  player: PlayerState;
  readonly inside: boolean; // in a safehouse
  drive: Fleet['drive'];
  addCar: (type: 'rc', x: number, z: number, h: number, mode: CarMode, model: null, colour: string) => Car;
  placeCar(c: Car): void;
  collide(o: Point, r: number): unknown; // pushes o out of the buildings
  world: PlaneWorld;
  toast(msg: string, secs?: number): void;
}

/** Where a steered toy is drawn this frame, for the camera: `y` is its height above the ground (m). */
export interface ToyPose {
  x: number;
  z: number;
  h: number;
  y: number;
}

/** The speed plate while you steer a toy: its speed (m/s), its name with the signal, and the touch Brake button's label. */
export interface ToyPlate {
  ms: number;
  name: string;
  brake: string;
}

/** How the camera follows the toy you steer. */
export interface ToyCamera {
  readonly h: number; // its heading (rad), which the camera swings in behind
  readonly v: number; // its speed (m/s) and the top speed the view widens towards
  readonly topMs: number;
  readonly distM: number; // m behind it, and more per m/s of speed
  readonly distPerMs: number;
  readonly upM: number; // m above it the camera rides, before its pitch lifts it
  readonly lookM: number; // m above it the camera aims
  readonly clearM: number; // m above the terrain the camera stays at least
  readonly pitch: number | null; // the pitch the camera eases to (rad), flying with the mouse; null: wherever the mouse put it
}

const CAR_CAMERA = { distM: 1.7, distPerMs: 0.05, upM: 0.25, lookM: 0.15, clearM: 0.2 },
  PLANE_CAMERA = { distM: 4.2, distPerMs: 0.1, upM: 0.5, lookM: 0.25, clearM: 0.5 };
/** rad the camera looks down at each toy as you take its remote; dragging changes it as ever */
export const TOY_PITCH_RAD: Readonly<Record<ToyKind, number>> = { [ToyKind.CAR]: 0.2, [ToyKind.PLANE]: 0.14 };

type PlanePose = { x: number; y: number; z: number; h: number; pitch: number; roll: number };

export class RcLab {
  private readonly g: RcLabDeps;
  readonly car: Car;
  readonly plane: RcPlane;
  private readonly carHome: { x: number; z: number; h: number };
  private readonly planeHome: { x: number; z: number; h: number };
  private now: ToyKind | null = null;
  private readonly stood = { x: 0, z: 0 }; // where you stood when you took the remote
  private carBrokenT = 0; // s until a wrecked or drowned car is back at its stand; 0 while it's whole
  private planeBrokenT = 0;
  private readonly planeBefore: PlanePose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 }; // before the last step, to draw between
  private lastSignal = 1;
  private readonly plateNow: ToyPlate = { ms: 0, name: '', brake: '' }; // the speed plate, reused
  private plateKey = ''; // what the plate's name was made for: the toy, the signal's bars and the plane's height
  private pitchBefore = 0; // the camera's pitch as you took the remote, given back as you put it down
  /** how many times a toy has broken, and how the plane last came down, for the test hook */
  private breaks = 0;
  private planeEvent: PlaneEvent = PlaneEvent.NONE;
  private readonly view = {
    h: 0,
    v: 0,
    topMs: 1,
    distM: 0,
    distPerMs: 0,
    upM: 0,
    lookM: 0,
    clearM: 0,
    pitch: null as number | null,
  };
  private aimYaw = 0; // where the mouse points the plane, flying with it: a heading (rad) and a climb, nose up positive (rad)
  private aimPitch = 0;
  private readonly stick: PlaneStick = { bank: 0, climb: 0, throttle: 0 };
  private readonly planeSpec: PlaneSpec = planeSpecOf(built(DEFAULT_BUILDS.RC_PLANE)); // what the plane's build flies on
  private readonly aimClimbMax = aimClimbMaxRad(this.planeSpec);

  /** Puts the two toys at their stand, `at`, facing h: the car first, the plane beside it to its right. */
  constructor(g: RcLabDeps, at: Point, h: number) {
    this.g = g;
    const carAt = { x: at.x, z: at.z };
    g.collide(carAt, 0.6);
    this.carHome = { x: carAt.x, z: carAt.z, h };
    this.car = g.addCar('rc', carAt.x, carAt.z, h, CarMode.PARKED, null, '#d8262c');
    this.car.T = carSpecOf(this.car.T, built(DEFAULT_BUILDS.RC_CAR));
    const planeAt = { x: at.x + Math.cos(h) * 1.6, z: at.z + Math.sin(h) * 1.6 };
    g.collide(planeAt, 0.8);
    this.planeHome = { x: planeAt.x, z: planeAt.z, h };
    this.plane = newPlane(planeAt.x, g.world.groundAt(planeAt.x, planeAt.z), planeAt.z, h);
    this.rest(this.plane);
    this.remember();
  }

  /**
   * Where `go rc` puts you: on foot behind the plane's tail at its stand, facing the way it flies, so E throws it. Puts
   * the remote down first, and brings the plane back to its stand when it is anywhere else (landed away, in the air,
   * broken), so it is always there to take.
   */
  readyAtStand(): Point & { h: number; name: string } {
    if (this.now) this.putDown();
    const { x, z, h } = this.planeHome;
    if (this.planeBrokenT > 0 || !this.planeResting || Math.hypot(this.plane.x - x, this.plane.z - z) > AT_HOME_M)
      this.planeHomeAgain();
    // a heading looks along (sin h, −cos h)
    return {
      x: x - Math.sin(h) * BEHIND_PLANE_M,
      z: z + Math.cos(h) * BEHIND_PLANE_M,
      h,
      name: "the RC toys' stand",
    };
  }

  /** The toy you steer, or null. */
  get steering(): ToyKind | null {
    return this.now;
  }

  /** Whether the mouse points the plane where to fly: you fly the plane, with the `fly-with-mouse` setting on and a mouse. */
  get aiming(): boolean {
    return this.now === ToyKind.PLANE && this.g.mouseFlies && !this.g.coarse;
  }

  /**
   * Moves where the mouse points the plane: `dYaw` right positive and `dPitch` down positive (rad), as the mouse turns
   * the camera on foot. The aim climbs and dives no steeper than the plane can.
   */
  aimBy(dYaw: number, dPitch: number) {
    this.aimYaw = wrap(this.aimYaw + dYaw);
    this.aimPitch = clamp(this.aimPitch - dPitch, -this.planeSpec.PITCH_MAX_RAD, this.aimClimbMax);
  }

  /** The car you steer, while you steer the car: the loop draws the camera after it as it draws the car. */
  get steeredCar(): Car | null {
    return this.now === ToyKind.CAR ? this.car : null;
  }

  /** The remote's signal to the toy you steer, 0 to 1; 1 when you steer none. */
  get signal() {
    return this.now ? this.lastSignal : 1;
  }

  /** The toy within reach of your hands, if you could take its remote now. */
  near(): ToyKind | null {
    const { game, player } = this.g;
    if (this.now || !game.started || game.inCar || game.onRoof || this.g.inside || game.titleCardT > 0) return null;
    const dCar = this.carBrokenT > 0 ? Infinity : Math.hypot(this.car.x - player.x, this.car.z - player.z),
      dPlane =
        this.planeBrokenT > 0 || !this.planeResting
          ? Infinity
          : Math.hypot(this.plane.x - player.x, this.plane.z - player.z);
    if (Math.min(dCar, dPlane) > REACH_M) return null;
    return dCar <= dPlane ? ToyKind.CAR : ToyKind.PLANE;
  }

  /** What E does here, for the prompt: null when it does nothing of the toys'. */
  get prompt(): string | null {
    if (this.now) return 'Put the remote down';
    const near = this.near();
    return near === ToyKind.CAR ? 'Drive the RC car' : near === ToyKind.PLANE ? 'Throw the RC plane' : null;
  }

  /** E: puts the remote down, or takes the one of the toy in reach. Returns whether it did either. */
  press(): boolean {
    if (this.now) {
      this.putDown();
      return true;
    }
    const near = this.near();
    if (!near) return false;
    this.take(near);
    return true;
  }

  /** Takes the remote of `kind`: the car starts where it stands; the plane is thrown from your hand the way you face. */
  take(kind: ToyKind) {
    const { player, world, toast } = this.g;
    this.now = kind;
    this.pitchBefore = this.g.view.camPitch; // before the throw below reads the yaw: only the pitch changes
    this.g.view.camPitch = TOY_PITCH_RAD[kind];
    this.g.view.lookOff = 0;
    this.stood.x = player.x;
    this.stood.z = player.z;
    if (kind === ToyKind.CAR) {
      this.car.mode = CarMode.PLAYER;
      toast(
        this.g.coarse
          ? 'Joystick: drive and steer · Brake: brake, or drift at speed · Use: put the remote down'
          : 'W/S: throttle and reverse · A/D: steer · Space: brake, or drift at speed · E: put the remote down',
        5,
      );
    } else {
      // thrown from your hand where the camera looks, which is where you aim it before you press E
      throwPlane(this.plane, player.x, world.groundAt(player.x, player.z), player.z, this.g.view.camYaw);
      this.copyPlane(this.planeBefore);
      this.aimYaw = this.plane.h;
      this.aimPitch = this.plane.pitch;
      const forwardClimbs = !this.g.invertClimb,
        climb = forwardClimbs ? 'up climbs, down dives' : 'up dives, down climbs';
      toast(
        this.aiming
          ? 'Mouse: point where to fly · W/S, A/D: fly by keys · Space: motor off, to glide and land · E: put the remote down'
          : this.g.coarse
            ? `Joystick: left and right bank, ${climb} · Glide: motor off, to land · Use: put the remote down`
            : `A/D: bank and turn · ${forwardClimbs ? 'W: climb · S: dive' : 'W: dive · S: climb'} · Space: motor off, to glide and land · E: put the remote down`,
        6,
      );
    }
    this.lastSignal = 1;
  }

  /** Puts the remote down: the car stops where it is, the plane flies on alone and glides down. */
  putDown() {
    if (this.now === ToyKind.CAR) this.parkCar();
    if (this.now) {
      this.g.view.camPitch = this.pitchBefore;
      this.g.view.lookOff = 0;
    }
    this.now = null;
  }

  /** Before every step, with the cars and the player: where the toys were, to draw them between two steps. */
  remember() {
    this.copyPlane(this.planeBefore);
  }

  /**
   * One fixed step: the toy you steer answers the stick (`throttle` forward positive, `steer` right positive), the plane
   * flies on alone when you don't, and a broken toy goes back to its stand. Out of range, the remote drops.
   */
  step(dt: number, throttle: number, steer: number, brake: boolean) {
    const { game, player, drive, world, toast } = this.g;
    if (
      this.now &&
      (game.inCar ||
        this.g.inside ||
        game.titleCardT > 0 ||
        Math.hypot(player.x - this.stood.x, player.z - this.stood.z) > STAND_SLACK_M)
    )
      this.putDown(); // you were moved: Gripen!, a knock-out, a car into you
    const steering = this.now;
    if (steering) {
      const toy = steering === ToyKind.CAR ? this.car : this.plane,
        d = Math.hypot(toy.x - player.x, toy.z - player.z);
      this.lastSignal = signalAt(d, RANGE_M[steering]);
      player.h = Math.atan2(toy.x - player.x, -(toy.z - player.z)); // you face what you steer
      if (this.lastSignal <= 0) {
        this.putDown();
        toast(
          steering === ToyKind.CAR
            ? 'Out of range: the RC car stops. Walk closer to take it again.'
            : 'Out of range: the RC plane glides down on its own.',
          3,
        );
      }
    }
    // the car: only while you steer it; put down, it stands where it stopped
    if (this.now === ToyKind.CAR) {
      drive(this.car, throttle, steer, brake, dt, true);
      if (this.car.wet || wrecked(this.car)) {
        toast(this.car.wet ? 'The RC car is in the water. It’s back at its stand.' : 'The RC car is broken.', 3);
        this.putDown();
        this.carBrokenT = BROKEN_S;
        this.breaks++;
      }
    } else if (this.carBrokenT > 0) {
      this.carBrokenT -= dt;
      if (this.carBrokenT <= 0) this.carHomeAgain();
    } else if (this.car.wet || wrecked(this.car)) this.carBrokenT = BROKEN_S; // shoved into the lake while parked, or shot to bits

    // the plane: steered, or alone with its failsafe (motor off, wings level, a gentle glide) until it rests
    if (this.planeBrokenT > 0) {
      this.planeBrokenT -= dt;
      if (this.planeBrokenT <= 0) {
        if (this.now === ToyKind.PLANE) this.putDown();
        this.planeHomeAgain();
      }
    } else if (this.now === ToyKind.PLANE || !this.planeResting) {
      const flying = this.now === ToyKind.PLANE,
        byMouse = flying && this.aiming && throttle === 0 && steer === 0; // the keys win while held
      if (!byMouse) {
        // flown by keys, or with the setting off: the aim stays on the nose, so the mouse takes over from where it points
        this.aimYaw = this.plane.h;
        this.aimPitch = Math.min(this.plane.pitch, this.aimClimbMax);
      }
      const stick = this.stick;
      if (byMouse)
        stickToward(
          this.plane,
          this.aimYaw,
          this.aimPitch,
          brake ? 0 : 1,
          this.plane.y - world.groundAt(this.plane.x, this.plane.z),
          stick,
        );
      else if (flying) {
        stick.bank = steer;
        stick.climb = this.g.invertClimb ? -throttle : throttle;
        stick.throttle = brake ? 0 : 1;
      } else {
        // a model's failsafe: motor off, stick centred, so it glides down
        stick.bank = 0;
        stick.climb = 0;
        stick.throttle = 0;
      }
      const event = stepPlane(this.plane, stick, world, dt, this.planeSpec);
      if (event !== PlaneEvent.NONE) this.planeEvent = event;
      if (event === PlaneEvent.CRASHED || event === PlaneEvent.SPLASHED) {
        this.planeBrokenT = BROKEN_S;
        this.breaks++;
        toast(
          event === PlaneEvent.SPLASHED ? 'Plask! The RC plane is in the water.' : 'Krasch! The RC plane is in pieces.',
          3,
        );
      }
    }
  }

  /** The steered toy as this frame draws it, `alpha` of the way from its last step to this one; false when you steer none. */
  drawnAt(alpha: number, out: ToyPose): boolean {
    const { world } = this.g;
    if (this.now === ToyKind.PLANE) {
      const p = this.planePose(alpha, _plane);
      out.x = p.x;
      out.z = p.z;
      out.h = p.h;
      out.y = p.y - world.groundAt(p.x, p.z);
      return true;
    }
    return false;
  }

  /** The plane as this frame draws it: between its last two steps. */
  planePose(alpha: number, out: PlanePose): PlanePose {
    const b = this.planeBefore,
      p = this.plane;
    out.x = b.x + (p.x - b.x) * alpha;
    out.y = b.y + (p.y - b.y) * alpha;
    out.z = b.z + (p.z - b.z) * alpha;
    out.h = b.h + wrap(p.h - b.h) * alpha;
    out.pitch = b.pitch + (p.pitch - b.pitch) * alpha;
    out.roll = b.roll + (p.roll - b.roll) * alpha;
    return out;
  }

  /** How the camera follows the toy you steer; null when you steer none. */
  get camera(): ToyCamera | null {
    if (!this.now) return null;
    const v = this.view;
    if (this.now === ToyKind.CAR) {
      Object.assign(v, CAR_CAMERA);
      v.pitch = null;
      v.h = this.car.h - this.car.slip * 0.6;
      v.v = this.car.v;
      v.topMs = this.car.T.max;
    } else {
      Object.assign(v, PLANE_CAMERA);
      const aiming = this.aiming;
      v.h = aiming ? this.aimYaw : this.plane.h;
      v.pitch = aiming
        ? TOY_PITCH_RAD[ToyKind.PLANE] - this.aimPitch * AIM_CAMERA_PITCH_PER_RAD
        : this.g.view.camPitch < CAMERA_PITCH_MOUSE_MIN_RAD
          ? TOY_PITCH_RAD[ToyKind.PLANE] // the setting turned off while the aim had the camera low: back where the mouse can move it
          : null;
      v.v = this.plane.v;
      v.topMs = 20;
    }
    return v;
  }

  /**
   * The speed plate while you steer a toy: its speed (m/s), its name with the remote's signal as bars, and what the
   * touch Brake button does with it; null when you steer none.
   */
  get plate(): Readonly<ToyPlate> | null {
    if (!this.now) return null;
    const p = this.plateNow,
      bars = Math.ceil(this.lastSignal * 4),
      height = this.now === ToyKind.PLANE ? Math.round(this.heightNow) : 0,
      key = `${this.now}:${bars}:${height}`;
    p.ms = this.now === ToyKind.CAR ? this.car.v : this.plane.v;
    if (key !== this.plateKey) {
      // only when what it says changes: the prompt reads it a few times a second
      this.plateKey = key;
      const signal = '▮'.repeat(bars) + '▯'.repeat(4 - bars);
      p.name = this.now === ToyKind.CAR ? `${this.car.T.name} · ${signal}` : `RC-plan · ${height} m · ${signal}`;
      p.brake = this.now === ToyKind.CAR ? 'Brake' : 'Glide';
    }
    return p;
  }

  /** Whether the plane is broken, lying where it hit; the mesh tips it over. */
  get planeBroken() {
    return this.planeBrokenT > 0;
  }

  /** For the test hook: what you steer, the signal, and where the toys are. */
  get report() {
    const { car, plane } = this;
    return {
      steering: this.now,
      signal: this.signal,
      breaks: this.breaks,
      planeEvent: this.planeEvent,
      car: { x: car.x, z: car.z, v: car.v },
      plane: { x: plane.x, y: plane.y, z: plane.z, v: plane.v, onGround: plane.onGround, broken: plane.broken },
    };
  }

  // m the plane is above the ground under it
  private get heightNow() {
    const p = this.plane;
    return Math.max(0, p.y - this.g.world.groundAt(p.x, p.z) - 0.12);
  }

  // resting on its wheels and still: not flying, rolling or broken
  private get planeResting() {
    return this.plane.onGround && this.plane.v < 0.05 && !this.plane.broken;
  }

  // the plane's pose as it is now, into `out`: every step, so no new object
  private copyPlane(out: PlanePose) {
    const p = this.plane;
    out.x = p.x;
    out.y = p.y;
    out.z = p.z;
    out.h = p.h;
    out.pitch = p.pitch;
    out.roll = p.roll;
  }

  private rest(p: RcPlane) {
    p.y = this.g.world.groundAt(p.x, p.z) + 0.12;
  }

  private parkCar() {
    const c = this.car;
    c.mode = CarMode.PARKED;
    c.v = c.slip = c.drift = c.boost = c.thr = c.st = 0;
    c.air = c.vy = c.airT = 0;
    this.g.placeCar(c);
  }

  private carHomeAgain() {
    const c = this.car,
      home = this.carHome;
    this.carBrokenT = 0;
    c.x = home.x;
    c.z = home.z;
    c.h = c.vh = home.h;
    c.dmg = 0;
    c.wet = false;
    c.flat = NO_FLAT; // a shot or a fotangel's burst tyre, mended with the rest
    this.parkCar();
  }

  private planeHomeAgain() {
    const home = this.planeHome;
    this.planeBrokenT = 0;
    Object.assign(this.plane, newPlane(home.x, 0, home.z, home.h));
    this.rest(this.plane);
    this.remember();
  }
}

const _plane: PlanePose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
