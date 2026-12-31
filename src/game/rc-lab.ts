// Lillebror's radio-controlled toys (#703): an RC car, an RC plane and an RC helicopter. Until he lends them (his screen,
// rc-play.ts, or go rc), he laps Torget with the car (sim/rc-laps.ts) and the other two wait out of sight; lent, the
// three stand at their stand behind Torggrillen, and given back, he takes the car out again. E beside a lent toy takes
// its remote, and you steer it from where you stand, holding the remote, while the camera follows the toy. E
// again puts the remote down, and so does walking out of its range: the toy carries on without you (the car stops, the
// plane glides down, the helicopter sinks to land) and waits where it ended up. A toy that breaks (the plane or the
// helicopter into a wall, the car wrecked or in the lake) is back at its stand a moment later.
// The car is a car to the sim, of type `rc` (VEHICLE_SPECS), driven by the Fleet's drive() like any other; the plane
// and the helicopter have models of their own (sim/rc-plane.ts, sim/rc-heli.ts). No three.js, no DOM.

import { clamp, wrap } from '#world/math';
import type { Rnd } from '#world/random';
import { GAME_KEY } from './car-keys';
import { type Car, CarMode, type Fleet, NO_FLAT } from './cars';
import { wrecked } from './health';
import type { Toys } from './net/toys';
import type { PlayerState } from './player';
import type { Ammo, AmmoId } from './sim/ammo';
import type { HomingSpec } from './sim/homing';
import { LapBlock, type LapIntent, lapBacking, lapStep, newLapState } from './sim/rc-laps';

export { carInLapWay, inLapWay, LapBlock } from './sim/rc-laps'; // for main.ts's lapBlocked, which reaches the toys' code only once it loads

import {
  HeliEvent,
  type HeliSpec,
  type HeliStick,
  heliFloorAt,
  heliTopMs,
  newHeli,
  type RcHeli,
  stepHeli,
} from './sim/rc-heli';
import {
  aimedPitch,
  breakUp,
  liftShare,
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
import {
  aimPoint,
  alongNose,
  type GunShot,
  type GunTimers,
  gunShot,
  HELI_GUN_DIP_MAX_RAD,
  HELI_GUN_LOFT_MAX_RAD,
  HELI_GUNS,
  heliGunPose,
  type MissileFlight,
  missileFlare,
  missileShot,
  newGunTimers,
  pickLauncher,
  type ShotFlare,
  ShotStream,
  stepGuns,
  toyShotSeed,
} from './sim/toy-guns';
import { downedStick, hitToy, isImmune, stepHits, wornSpec } from './sim/toy-hits';
import { RANGE_M, ToyKind } from './sim/toy-kinds';
import {
  aimClimbMaxRad,
  buildToy,
  carSpecOf,
  DEFAULT_BUILDS,
  type GunPart,
  heliSpecOf,
  type MountedGun,
  type MountedLauncher,
  planeSpecOf,
  type ToyBuild,
  ToyMotion,
  type ToyNumbers,
} from './sim/toy-parts';
import type { VehicleSpec } from './sim/vehicle-spec';
import type { GameState, ViewState } from './state';
import { ToyWorkshop, type ToyWorkshopDeps } from './toy-workshop';
import { LAB_KEYS } from './weapon-keys';

type Point = { x: number; z: number };

/** How each toy moves: a build for it must move the same way. */
const MOTION_OF: Readonly<Record<ToyKind, ToyMotion>> = {
  [ToyKind.CAR]: ToyMotion.ROLLS,
  [ToyKind.PLANE]: ToyMotion.FLIES,
  [ToyKind.HELI]: ToyMotion.HOVERS,
};

/** m from a toy that E reaches it, as a car's door */
const REACH_M = 2.2;
/** m behind the plane's tail that `go rc` puts you: within REACH_M, and nearer the plane than the car and the helicopter either side of it */
const BEHIND_PLANE_M = 1.5;
/**
 * m to the outer side of the car or the helicopter, away from the plane between them, that their setup screen stands
 * you: their cameras are closer behind them than BEHIND_PLANE_M, so standing behind, you'd fill the picture
 */
const ASIDE_TOY_M = 1.1;
/** m from its stand that the plane still counts as at it, for `go rc` */
const AT_HOME_M = 0.1;
/** Where a remote reaches, round the one who holds it (m), and where its toy is: what the minimap darkens past. */
interface ToyReach {
  x: number;
  z: number;
  rangeM: number;
  /** past this, the signal breaks up */
  fadeM: number;
  toyX: number;
  toyZ: number;
  /** m the toy is above the ground, and the most its build climbs to; both 0 for the car */
  heightM: number;
  ceilingM: number;
}

/** the share of the range past which the signal starts to break up, shown as fewer bars */
const SIGNAL_FADE_FROM = 0.8;
/** m from you past which Lillebror's car stops its laps and waits: nobody there to see it */
const LAP_AWAY_M = 150;
/** s between the laps' looks for someone in the car's way */
const LAP_LOOK_S = 0.1;
/** s between looks, while his car waits at home for a car that held it up, at whether that car has moved */
const LAP_HELD_LOOK_S = 2;
/** s a broken or drowned toy lies where it is before it is back at its stand */
const BROKEN_S = 2.5;
/** m you may be moved from where you stood (a push, a respawn) before the remote drops from your hands */
const STAND_SLACK_M = 1.5;
/** m from the car to the plane at one stand, along the stand's right, and to the helicopter beyond it */
const PLANE_BESIDE_M = 1.6,
  HELI_BESIDE_M = 3.2;
/**
 * The stands in a room (lab multiplayer), each player's set at their own: in rows of STANDS_PER_ROW along the first
 * stand's right, STAND_GAP_M apart, each row ROW_GAP_M behind the one before. Wider than a car, a plane and a helicopter
 * side by side, so the next stand's car doesn't stand on this one's helicopter.
 */
const STANDS_PER_ROW = 4,
  STAND_GAP_M = 5,
  ROW_GAP_M = 3;
/**
 * m a toy may be from its stand and still count as standing there, waiting to be taken: moved with it. Past a shove from
 * another player's toy drawn on the same spot for a moment, before the two stands are settled
 */
const AT_STAND_M = 1.5;
/** a gun whose shots arrive at once, for where the mouse aims a plane with no guns: no lead and no drop (aimTarget) */
const NO_GUN = { speedMs: Infinity };
/** rad the camera comes down behind the plane per rad its aim climbs, flying with the mouse, so a climb looks up */
const AIM_CAMERA_PITCH_PER_RAD = 0.6;
/**
 * rad the lowest the mouse puts the camera on foot (the look clamp in main.ts): flying with the mouse takes it lower, as
 * a steep climb is seen from below, so with the setting turned off mid-flight it eases back up to here
 */
const CAMERA_PITCH_MOUSE_MIN_RAD = 0.06;
/** the camera's pitch range as the mouse gives it flying the helicopter (rad): a little under it, and not straight down */
const HELI_CAMERA_PITCH_MIN_RAD = -0.25,
  HELI_CAMERA_PITCH_MAX_RAD = 1.25;

/**
 * How strong the remote's signal is at `d` m from you, for a toy of range `range` m: 1 close by, falling to 0 over the
 * last fifth of the range, and 0 beyond it.
 */
export function signalAt(d: number, range: number) {
  if (d >= range) return 0;
  const from = range * SIGNAL_FADE_FROM;
  return d <= from ? 1 : 1 - (d - from) / (range - from);
}

/**
 * Where the car of the stand `seat` stands, for the first stand at `at` facing `h`: stand 0 is `at` itself, as with
 * nobody else in the room; the next ones go along its right, then row after row behind it.
 */
export function standFor(at: Point, h: number, seat: number): Point {
  const along = (seat % STANDS_PER_ROW) * STAND_GAP_M,
    back = Math.floor(seat / STANDS_PER_ROW) * ROW_GAP_M;
  // right is (cos h, sin h) and the nose (sin h, −cos h): x east, z south, h 0 north
  return {
    x: at.x + Math.cos(h) * along - Math.sin(h) * back,
    z: at.z + Math.sin(h) * along + Math.cos(h) * back,
  };
}

/** A build's numbers: the toys' own builds always add up, so one that doesn't is a mistake in the catalogue. */
function built(build: ToyBuild) {
  const r = buildToy(build);
  if (!r.numbers) throw new Error(`RC toy build refused: ${r.refusal}`);
  return r.numbers;
}

/**
 * The keys a flying toy claims while you steer it (Input's claimsWhile): Q and E turn it, as an RC transmitter's yaw
 * stick does, so E, which puts a remote down everywhere else, doesn't; F (GAME_KEY.ACTION's second key) does it then.
 */
export const TOY_KEYS = {
  TURN_LEFT: { code: LAB_KEYS.WEAPON.code, label: LAB_KEYS.WEAPON.label },
  TURN_RIGHT: { code: GAME_KEY.ACTION.CODES[0], label: GAME_KEY.ACTION.LABEL },
  /** a missile, beside the right mouse button, and the swap between straight and homing: the weapons' aim and ammo keys on foot */
  MISSILE: LAB_KEYS.AIM,
  SWAP_MISSILE: LAB_KEYS.AMMO,
} as const;

/** What the controller reads from the rest of the game. */
export interface RcLabDeps extends Pick<ToyWorkshopDeps, 'ownBuilds' | 'keepOwn'> {
  coarse: boolean; // a touch screen: the controls are the joystick and the pad's buttons, not keys
  readonly mouseFlies: boolean; // the `fly-with-mouse` setting: the mouse points the plane where to go
  // the `invert-climb` setting: pushing the stick forward (W, up) dives, as a model plane's stick does. Off by default:
  // forward is the key that drives the car forward, and "up goes up" is what someone who has never flown expects
  readonly invertClimb: boolean;
  readonly descending: boolean; // Shift or the touch Down button: the helicopter's collective down (Space, the brake, is up)
  readonly turn: number; // Q and E (TOY_KEYS) while you fly: -1 left, 1 right, 0 neither or both
  game: Pick<GameState, 'started' | 'inCar' | 'pcar' | 'onRoof' | 'titleCardT'>;
  view: Pick<ViewState, 'camYaw' | 'camPitch' | 'lookOff'>; // the camera looks down at a toy as you take its remote, and back at you after; a plane is thrown where it looks
  player: PlayerState;
  readonly inside: boolean; // in a safehouse
  drive: Fleet['drive'];
  addCar: (type: 'rc', x: number, z: number, h: number, mode: CarMode, model: null, colour: string) => Car;
  placeCar(c: Car): void;
  collide(o: Point, r: number): unknown; // pushes o out of the buildings
  /**
   * What is in the way of Lillebror's car `toy` driving heading h, while he laps Torget with it: you, a pedestrian or a
   * cat (someone), just ahead of its nose or right beside it, or a car, any part of whose body is in its way. Asked a
   * few times a second; h is turned round while it backs out, so it asks about what is behind it.
   */
  lapBlocked?(toy: Car, h: number): LapBlock;
  world: PlaneWorld;
  toast(msg: string, secs?: number): void;
  readonly fireHeld: boolean; // the fire control (the left mouse button or X) is held: the plane's guns fire
  readonly missileHeld: boolean; // the right mouse button or C (TOY_KEYS) is held: the helicopter's pods fire
  rnd: Rnd; // the guns' spread: a stream of the toys' own
  /** sounds a toy breaking at (x, y, z) `impactMs` into the hit (m/s), or falling into the water when `isSplash` */
  soundBreak(x: number, y: number, z: number, impactMs: number, isSplash: boolean): void;
  /** sounds hits from a gun loaded with `ammo` landing on the plane, at (x, y, z) */
  soundHit(ammo: AmmoId, x: number, y: number, z: number): void;
  /**
   * fires a shot of `ammo` `sizeK` the size of the pickadoll's from where `shot` says, at its speed, its colour from
   * `seed`, from the toy `toy`; a missile with the look `flare` and the flight `flight`. Only the plane's count as hits
   * on another player's plane (net/toy-fights.ts): the fights are between planes, and a hit is checked against the
   * shooter's plane's guns
   */
  fireShot(
    shot: Readonly<GunShot>,
    sizeK: number,
    seed: number,
    ammo: AmmoId,
    flare: Readonly<ShotFlare> | null,
    flight: Readonly<MissileFlight> | null,
    toy: ToyKind,
  ): void;
}

/** Where a steered toy is drawn this frame, for the camera: `y` is its height above the ground (m). */
export interface ToyPose {
  x: number;
  z: number;
  h: number;
  y: number;
}

/**
 * The speed plate while you steer a toy: its speed (m/s), its name with the signal, the touch Brake button's label, and
 * what Shift and the touch Down button do with it ('' when nothing).
 */
export interface ToyPlate {
  ms: number;
  name: string;
  brake: string;
  down: string;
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
  readonly aim: Readonly<{ x: number; y: number; z: number }> | null; // where its guns' cross is: the camera frames it too; null with no guns
}

const CAR_CAMERA = { distM: 1.7, distPerMs: 0.05, upM: 0.25, lookM: 0.15, clearM: 0.2 },
  PLANE_CAMERA = { distM: 4.2, distPerMs: 0.1, upM: 0.5, lookM: 0.25, clearM: 0.5 },
  HELI_CAMERA = { distM: 1.8, distPerMs: 0.04, upM: 0.4, lookM: 0.15, clearM: 0.5 };
/**
 * The build mode's camera round the toy at its stand: low, about two and a half times the toy's length off (the car
 * 0.46 m, the plane's wing about 1.1 m, the helicopter's rotor about 0.6 m), aimed a little over it. It looks from across the toy, back towards you.
 */
const BUILD_CAMERA: Readonly<Record<ToyKind, { distM: number; lookM: number }>> = {
    [ToyKind.CAR]: { distM: 1.3, lookM: 0.15 },
    [ToyKind.PLANE]: { distM: 2.6, lookM: 0.3 },
    [ToyKind.HELI]: { distM: 1.6, lookM: 0.2 },
  },
  // rad off the way from the toy to you that the camera looks: from the toy's far side, so you stand behind it, off to one
  // side, rather than between the camera and the toy
  BUILD_OFF_YOU_RAD = 0.7,
  BUILD_PITCH_RAD = 0.3,
  BUILD_PITCH_MIN_RAD = 0.1, // dragging up and down tilts it between these
  BUILD_PITCH_MAX_RAD = 0.8,
  BUILD_SPIN_RAD_PER_PX = 0.009, // as the garage's turntable: a drag across a 700 px wide middle goes a full round
  BUILD_TILT_RAD_PER_PX = 0.003;
/** rad the camera looks down at each toy as you take its remote; dragging changes it as ever */
export const TOY_PITCH_RAD: Readonly<Record<ToyKind, number>> = {
  [ToyKind.CAR]: 0.2,
  [ToyKind.PLANE]: 0.14,
  [ToyKind.HELI]: 0.3,
};
/** the helicopter's yaw stick per rad between its nose and where the mouse points, flying with the mouse */
const HELI_AIM_YAW_PER_RAD = 3;
/**
 * the collective with the remote put down: a model's failsafe, sinking it to land where it is, as Down held does (about
 * 2.35 m/s, under RC_HELI.CRASH_SINK_MS), so it is down before it drifts far
 */
const HELI_FAILSAFE_LIFT = -1;
/**
 * the failsafe holds its height until it drifts slower than this (m/s) and tilts less than this (rad): braking from
 * speed it tilts back steeply, and sinking then it would touch down tilted past RC_HELI.CRASH_TILT_RAD and crash
 */
const HELI_FAILSAFE_STILL_MS = 1.5,
  HELI_FAILSAFE_LEVEL_RAD = 0.15;
/** m above the ground under it a helicopter resting on a roof is, at least, so its remote is taken from the range */
const HELI_ON_ROOF_M = 0.5;
/** s the rotor takes to spin up or down to what the collective asks */
const ROTOR_RESPONSE_S = 0.4;
/** the rotor's share of its full turns resting with the remote in your hand, and hovering */
const ROTOR_IDLE = 0.3,
  ROTOR_HOVER = 0.75;

/** A flying toy's pose: the plane's or the helicopter's, as it is or between two steps. */
type FlyerPose = { x: number; y: number; z: number; h: number; pitch: number; roll: number };
type PlanePose = FlyerPose;
/** The flying toys' names on the build mode's plate and the speed plate. */
const PLANE_NAME = 'RC-plan',
  HELI_NAME = 'RC-helikopter';

export class RcLab {
  private readonly g: RcLabDeps;
  readonly car: Car;
  readonly plane: RcPlane;
  private readonly firstStand: Point; // where stand 0 is, and the way every stand faces
  private readonly standH: number;
  private standNow = 0; // the stand the toys belong to: 0 alone, another in a room where another player holds 0
  private readonly carHome = { x: 0, z: 0, h: 0 };
  private readonly planeHome = { x: 0, z: 0, h: 0 };
  private readonly sent: Toys; // what toys() gives, reused
  private now: ToyKind | null = null;
  private readonly stood = { x: 0, z: 0 }; // where you stood when you took the remote
  private carBrokenT = 0; // s until a wrecked or drowned car is back at its stand; 0 while it's whole
  private planeBrokenT = 0;
  private readonly planeBefore: PlanePose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 }; // before the last step, to draw between
  private lastSignal = 1;
  private readonly plateNow: ToyPlate = { ms: 0, name: '', brake: '', down: '' }; // the speed plate, reused
  private plateKey = ''; // what the plate's name was made for: the toy, the signal's bars and the plane's height
  private pitchBefore = 0; // the camera's pitch as you took the remote, given back as you put it down
  /** how many times a toy has broken, and how the plane last came down, for the test hook */
  private breaks = 0;
  private planeEvent: PlaneEvent = PlaneEvent.NONE;
  private readonly camAim = { x: 0, y: 0, z: 0 }; // the cross the camera frames, and the pose that turned it
  private readonly camAimTurn: FlyerPose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  private drawnAlpha = 1; // how far between its last two steps drawnAt last drew the toy, which the camera then frames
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
    aim: null as Readonly<{ x: number; y: number; z: number }> | null,
  };
  private aimYaw = 0; // where the mouse points the plane, flying with it: a heading (rad) and a climb, nose up positive (rad)
  private aimPitch = 0;
  // the throttle and the height over the ground (m) the mouse flew the plane at last step, which cap the climb it flies
  // to (aimedPitch); flown by keys, none, so the aim's square stays on the nose, up to the steepest climb the mouse aims
  private aimThrottle = 1;
  private aimHeightM = Infinity;
  private readonly stick: PlaneStick = { bank: 0, climb: 0, throttle: 0 };
  private planeSpec: PlaneSpec = planeSpecOf(built(DEFAULT_BUILDS.RC_PLANE)); // what the plane's build flies on
  private aimClimbMax = aimClimbMaxRad(this.planeSpec);
  /** the car's own spec, which its build's numbers are put on (the build mode's rows and Lillebror's card, rc-play.ts) */
  readonly carBase: VehicleSpec;
  private readonly builds: Record<ToyKind, ToyBuild> = {
    [ToyKind.CAR]: DEFAULT_BUILDS.RC_CAR,
    [ToyKind.PLANE]: DEFAULT_BUILDS.RC_PLANE,
    [ToyKind.HELI]: DEFAULT_BUILDS.RC_HELI,
  };
  /** The build mode at the toys' stand: open on the toy in front of you, while `building` says which. */
  readonly workshop: ToyWorkshop;
  private buildingNow: ToyKind | null = null;
  private buildYaw = 0; // rad: where the build mode's camera looks from, off the toy's heading, and its pitch
  private buildPitch = BUILD_PITCH_RAD;
  private readonly viewBefore = { yaw: 0, pitch: 0 }; // the camera as the build mode or the preview opened, given back as it closes
  // the toy Lillebror's screen frames, and the build it shows on it, while that screen is open (preview)
  private previewNow: { kind: ToyKind; build: ToyBuild } | null = null;
  // who opened the build mode from Lillebror's screen, told as it closes what Prova put on the toy (null for none)
  private workshopBack: ((tried: ToyBuild | null) => void) | null = null;
  private workshopTried: ToyBuild | null = null;
  private readonly reachNow: ToyReach = { x: 0, z: 0, rangeM: 0, fadeM: 0, toyX: 0, toyZ: 0, heightM: 0, ceilingM: 0 };
  private guns: readonly MountedGun[] = built(DEFAULT_BUILDS.RC_PLANE).guns; // the plane's, left first
  private gunTimers: GunTimers = newGunTimers(this.guns);
  private readonly firing: number[] = []; // the guns that fire this step, reused
  private readonly shot: GunShot = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  private shotsFired = 0; // by the plane's guns, ever: the others in a room fire as many (net/toys.ts)
  private readonly carry = { x: 0, y: 0, z: 0 }; // the velocity of the toy whose guns fire, which its shots carry
  // the helicopter (#703): its hover numbers, its stand, before the last step, and how it last came down
  readonly heli: RcHeli;
  private heliSpec: HeliSpec = heliSpecOf(built(DEFAULT_BUILDS.RC_HELI));
  // its guns (#2116), and their timers, ammo and shots, which the others in a room fire as many of (net/toys.ts, #2089)
  private heliGuns: readonly MountedGun[] = built(DEFAULT_BUILDS.RC_HELI).guns;
  private heliGunTimers: GunTimers = newGunTimers(this.heliGuns);
  private heliAmmo: AmmoId = built(DEFAULT_BUILDS.RC_HELI).ammo;
  private heliShots = 0;
  // its pods (pylons): which kind of missile fires, homing or straight; s until the next may; and how many have, counted
  // apart from the guns' shots, so the others in a room work out each one's pod and colour from its own count
  private heliLaunchers: readonly MountedLauncher[] = built(DEFAULT_BUILDS.RC_HELI).launchers;
  private homingPicked = false;
  private missileT = 0;
  private missilesFired = 0;
  private readonly flight: MissileFlight = { burnS: 0 };
  private heliTop = heliTopMs(this.heliSpec); // m/s at full tilt, for the view widening with speed
  private readonly heliHome = { x: 0, z: 0, h: 0 };
  private heliBrokenT = 0;
  private readonly heliBefore: FlyerPose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
  private heliEvent: HeliEvent = HeliEvent.NONE;
  private readonly heliStick: HeliStick = { lift: 0, forward: 0, side: 0, yaw: 0 };
  private rotor = 0; // the rotor's share of its full turns, easing after the collective
  private ammo: AmmoId = built(DEFAULT_BUILDS.RC_PLANE).ammo; // what the plane's guns fire
  private readonly worn: PlaneSpec = { ...this.planeSpec }; // what a worn plane flies on, reused
  private readonly downedAt: PlaneStick = { bank: 0, climb: 0, throttle: 0 }; // the stick a plane shot down flies on
  // whether the toys are lent to you: until then Lillebror laps Torget with the car and the others wait out of sight
  private isLent = false;
  private readonly lap = newLapState();
  private readonly lapOut: LapIntent = { throttle: 0, steer: 0, brake: false };
  private lapLookT = 0; // s until the laps next look for someone in the way
  private lapBlock: LapBlock = LapBlock.CLEAR;
  private lapLookedBack = false; // whether the last look was behind the car, as it backed out
  // where his car was, and its heading, when a car held it up past backing out (LapState.heldByCar): it waits at home
  // until the way there is clear, or you go out of sight, rather than drive into the same parked car each lap
  private isLapHeld = false;
  private readonly lapHeldAt = { x: 0, z: 0, h: 0 };
  private lapHeldLookT = 0;

  /** Puts the toys at their stand, `at`, facing h: the car first, the plane beside it to its right, the helicopter beyond. */
  constructor(g: RcLabDeps, at: Point, h: number) {
    this.g = g;
    this.workshop = new ToyWorkshop({ ownBuilds: g.ownBuilds, keepOwn: g.keepOwn });
    this.firstStand = { x: at.x, z: at.z };
    this.standH = h;
    this.placeHomes();
    const { carHome, planeHome } = this;
    this.car = g.addCar('rc', carHome.x, carHome.z, h, CarMode.PARKED, null, '#d8262c');
    this.carBase = this.car.T;
    this.car.T = carSpecOf(this.carBase, built(DEFAULT_BUILDS.RC_CAR));
    this.plane = newPlane(planeHome.x, g.world.groundAt(planeHome.x, planeHome.z), planeHome.z, h);
    this.rest(this.plane);
    const { heliHome } = this;
    this.heli = newHeli(heliHome.x, g.world.groundAt(heliHome.x, heliHome.z), heliHome.z, h);
    this.remember();
    this.sent = {
      seat: 0,
      remote: null,
      car: { x: 0, z: 0, h: 0, v: 0, dmg: 0, build: this.builds[ToyKind.CAR] },
      plane: {
        x: 0,
        y: 0,
        z: 0,
        h: 0,
        pitch: 0,
        roll: 0,
        v: 0,
        motor: false,
        broken: false,
        shots: 0,
        wear: 0,
        paint: 0,
        paintAmmo: null,
        build: this.builds[ToyKind.PLANE],
      },
      heli: {
        x: 0,
        y: 0,
        z: 0,
        h: 0,
        pitch: 0,
        roll: 0,
        aim: 0,
        rotor: 0,
        broken: false,
        shots: 0,
        missiles: 0,
        home: false,
        build: this.builds[ToyKind.HELI],
      },
    }; // the builds are read again each time: the build mode puts new ones on
  }

  /** The stand the toys belong to: 0 but in a room (lab multiplayer), where each player's set has its own. */
  get stand() {
    return this.standNow;
  }

  /**
   * Moves the toys' stand to `seat` (standFor): a toy waiting at the old one goes to the new one now, and one that is out
   * goes there the next time it breaks. The build mode, open on a toy that waits, closes: the toy leaves your hands.
   */
  set stand(seat: number) {
    if (seat === this.standNow) return;
    this.standNow = seat;
    this.workshopBack = null; // the toys moved stand under you: nothing to go back to
    this.workshop.close();
    const { car, plane, heli, carHome, planeHome, heliHome } = this,
      carWaits =
        this.now !== ToyKind.CAR &&
        this.carBrokenT <= 0 &&
        Math.hypot(car.x - carHome.x, car.z - carHome.z) < AT_STAND_M,
      planeWaits =
        this.now !== ToyKind.PLANE &&
        this.planeBrokenT <= 0 &&
        this.planeResting &&
        Math.hypot(plane.x - planeHome.x, plane.z - planeHome.z) < AT_STAND_M,
      heliWaits =
        this.now !== ToyKind.HELI &&
        this.heliWhole &&
        heli.onGround &&
        Math.hypot(heli.x - heliHome.x, heli.z - heliHome.z) < AT_STAND_M;
    this.placeHomes();
    if (carWaits || !this.isLent) this.carHomeAgain(); // Lillebror laps only with the first stand's car
    if (planeWaits) this.planeHomeAgain();
    if (heliWaits) this.heliHomeAgain();
  }

  /** The toys as the others in a room are sent them (net/toys.ts): the same object each time, changed in place. */
  get toys(): Readonly<Toys> {
    const { sent, car, plane } = this,
      c = sent.car,
      p = sent.plane;
    sent.seat = this.standNow;
    sent.remote = this.now;
    c.build = this.builds[ToyKind.CAR]; // what the build mode last put on: BuildSender sends it as it changes
    p.build = this.builds[ToyKind.PLANE];
    c.x = car.x;
    c.z = car.z;
    c.h = car.h;
    c.v = car.v;
    c.dmg = car.dmg;
    p.x = plane.x;
    p.y = plane.y - this.g.world.groundAt(plane.x, plane.z);
    p.z = plane.z;
    p.h = plane.h;
    p.pitch = plane.pitch;
    p.roll = plane.roll;
    p.v = plane.v;
    p.motor = plane.thr > MOTOR_RUNS;
    p.broken = this.planeBroken;
    p.shots = this.shotsFired;
    p.wear = plane.wear;
    p.paint = plane.paint;
    p.paintAmmo = plane.paintAmmo;
    p.immune = !plane.onGround && isImmune(plane); // on its wheels it is low enough for the others to pass it anyway
    const { heli } = this,
      hs = sent.heli;
    if (hs) {
      hs.build = this.builds[ToyKind.HELI];
      hs.x = heli.x;
      hs.y = heli.y - this.g.world.groundAt(heli.x, heli.z); // above the ground, as the plane's: on a roof, the roof's height
      hs.z = heli.z;
      hs.h = heli.h;
      hs.pitch = heli.pitch;
      hs.roll = heli.roll;
      hs.aim = clamp(this.heliAim, -HELI_GUN_DIP_MAX_RAD, HELI_GUN_LOFT_MAX_RAD);
      hs.rotor = clamp(this.rotor, 0, 1); // a share, which the others check: never a snapshot of ours refused for a rounding
      hs.broken = !this.heliWhole;
      hs.shots = this.heliShots;
      hs.missiles = this.missilesFired;
      hs.home = this.homingPicked;
    }
    return sent;
  }

  /**
   * `hits` hits on the plane from another player's gun `gun` firing `ammo` (sim/toy-hits.ts), as its owner takes them
   * after their checks; its damage only when `damages` (the room's rule). Returns whether they shot it down.
   */
  struck(ammo: Ammo, gun: Pick<GunPart, 'sizeK' | 'damage'>, hits: number, seed: number, damages: boolean): boolean {
    if (this.planeBroken) return false;
    const p = this.plane;
    if (hits > 0 && !isImmune(p)) this.g.soundHit(ammo.id, p.x, p.y, p.z); // as hitToy has them land
    return hitToy(p, ammo, gun, hits, seed, damages);
  }

  /** Whether the toy you steer has guns, which the trigger fires: the plane or the helicopter, built with them. */
  get gunsInHand(): boolean {
    return (
      (this.now === ToyKind.PLANE && this.guns.length > 0) || (this.now === ToyKind.HELI && this.heliGuns.length > 0)
    );
  }

  /**
   * Where `go rc` puts you: on foot behind the plane's tail at its stand, facing the way it flies, so E throws it. Puts
   * the remote down first, and brings the plane back to its stand when it is anywhere else (landed away, in the air,
   * broken), so it is always there to take.
   */
  readyAtStand(): Point & { h: number; name: string } {
    return this.readyAt(ToyKind.PLANE);
  }

  /**
   * The spot behind `kind` at its stand, facing the way it faces, as `go rc` is for the plane, or beside the car or the
   * helicopter, out of its camera's picture: the remote put down and the toy brought back to its stand first if it is
   * away, broken or on the move. The toys' setup screen (rc-play.ts) puts you there and takes its remote.
   */
  readyAt(kind: ToyKind): Point & { h: number; name: string } {
    if (this.now) this.putDown();
    this.lend();
    const home = kind === ToyKind.CAR ? this.carHome : kind === ToyKind.HELI ? this.heliHome : this.planeHome,
      toy = kind === ToyKind.CAR ? this.car : kind === ToyKind.HELI ? this.heli : this.plane,
      away = Math.hypot(toy.x - home.x, toy.z - home.z) > AT_HOME_M;
    if (kind === ToyKind.CAR && (this.carBrokenT > 0 || away || this.car.v !== 0)) this.carHomeAgain();
    else if (kind === ToyKind.HELI && (this.heliBrokenT > 0 || away || !this.heli.onGround)) this.heliHomeAgain();
    else if (kind === ToyKind.PLANE && (this.planeBrokenT > 0 || !this.planeResting || away)) this.planeHomeAgain();
    const { x, z, h } = home,
      outX = x - this.planeHome.x,
      outZ = z - this.planeHome.z,
      out = Math.hypot(outX, outZ);
    if (kind !== ToyKind.PLANE && out > AT_HOME_M)
      return { x: x + (outX / out) * ASIDE_TOY_M, z: z + (outZ / out) * ASIDE_TOY_M, h, name: "the RC toys' stand" };
    // a heading looks along (sin h, −cos h)
    return {
      x: x - Math.sin(h) * BEHIND_PLANE_M,
      z: z + Math.cos(h) * BEHIND_PLANE_M,
      h,
      name: "the RC toys' stand",
    };
  }

  /**
   * Whether the toys are lent to you: the three at their stand, to take. Until then, and once given back, Lillebror
   * laps Torget with the car, and the plane and the helicopter wait out of sight, not drawn and not to be taken.
   */
  get lent(): boolean {
    return this.isLent;
  }

  /** Lillebror hands the toys over, as every way to them does (readyAt): his car comes home from its laps. */
  lend() {
    if (this.isLent) return;
    this.isLent = true;
    this.carHomeAgain();
  }

  /** The toys given back to Lillebror: the remote put down, each toy home, and his car out on its laps again. */
  giveBack() {
    if (this.now) this.putDown();
    this.workshopBack = null; // the toys are his again: Lillebror's screen isn't opened again on them
    this.workshop.close();
    this.isLent = false;
    this.stand = 0; // in a room, back to the first stand, the one he laps from (a room seats only lent toys)
    this.carHomeAgain();
    this.planeHomeAgain();
    this.heliHomeAgain();
    this.rotor = 0; // stilled at once: its wind-down isn't heard from a stand nothing is drawn at
    this.isLapHeld = false;
  }

  /** Whether Lillebror is out on his laps with the car now, which is heard as when you drive it. */
  get lapping(): boolean {
    return !this.isLent && this.car.mode === CarMode.PLAYER;
  }

  /** The toy you steer, or null. */
  get steering(): ToyKind | null {
    return this.now;
  }

  /** Whether you fly the helicopter with pods on it: it claims C and G for its missiles (TOY_KEYS). */
  get launchersInHand(): boolean {
    return this.now === ToyKind.HELI && this.heliLaunchers.length > 0;
  }

  /** Whether the helicopter's missiles home: the kind the trigger fires, which G swaps. */
  get missilesHome(): boolean {
    return this.homingPicked;
  }

  /**
   * The homing missile the trigger would fire now, written to `out` as it would leave its pod, and how it homes: what the
   * homing lock's brackets work out what it would lock onto from (render/homing-lock.ts). Null while you fly no
   * helicopter with homing pods, it lies broken, or the kind picked is the straight one.
   */
  homingMissileNow(out: GunShot): HomingSpec | null {
    if (!this.launchersInHand || !this.heliWhole || !this.homingPicked) return null;
    const mounted = pickLauncher(this.heliLaunchers, true, this.missilesFired),
      homing = mounted?.launcher.homing;
    if (!mounted || !homing) return null;
    this.carry.x = this.heli.vx;
    this.carry.y = this.heli.vy;
    this.carry.z = this.heli.vz;
    return missileShot(heliGunPose(this.heli, this.heliAim, _heliGuns), this.carry, mounted, out, HELI_GUNS)
      ? homing
      : null;
  }

  /** G while you fly the helicopter: swaps between its straight and homing missiles, when it carries both. */
  swapMissile() {
    if (!this.launchersInHand) return;
    const hasBoth = this.heliLaunchers.some(l => l.launcher.homing) && this.heliLaunchers.some(l => !l.launcher.homing);
    if (hasBoth) this.homingPicked = !this.homingPicked;
    this.g.toast(
      hasBoth
        ? this.homingPicked
          ? 'Homing missiles: they turn after what they fly at.'
          : 'Straight rockets: fast and flat.'
        : `Only ${this.homingPicked ? 'homing missiles' : 'straight rockets'} on this build.`,
      2,
    );
  }

  /** Whether the toy you steer flies, the plane or the helicopter: it claims Q and E to turn (TOY_KEYS). */
  get claimsKeys(): boolean {
    return this.now === ToyKind.PLANE || this.now === ToyKind.HELI;
  }

  /** The letter of the key that puts the remote down, for the prompt: F while a flying toy has E to turn, else E. */
  get putDownKey(): string {
    return this.claimsKeys ? GAME_KEY.ACTION.SECOND_LABEL : GAME_KEY.ACTION.LABEL;
  }

  /** Whether the mouse points the plane where to fly: you fly the plane, with the `fly-with-mouse` setting on and a mouse. */
  get aiming(): boolean {
    return (this.now === ToyKind.PLANE || this.now === ToyKind.HELI) && this.g.mouseFlies && !this.g.coarse;
  }

  /**
   * Moves where the mouse points the plane: `dYaw` right positive and `dPitch` down positive (rad), as the mouse turns
   * the camera on foot. The aim climbs and dives no steeper than the plane can. The helicopter's aim is a heading only:
   * the mouse up and down tilts the camera, as on foot.
   */
  aimBy(dYaw: number, dPitch: number) {
    this.aimYaw = wrap(this.aimYaw + dYaw);
    if (this.now === ToyKind.HELI) {
      this.g.view.camPitch = clamp(this.g.view.camPitch + dPitch, HELI_CAMERA_PITCH_MIN_RAD, HELI_CAMERA_PITCH_MAX_RAD);
      return;
    }
    this.aimPitch = clamp(this.aimPitch - dPitch, -this.planeSpec.PITCH_MAX_RAD, this.aimClimbMax);
  }

  /** The car you steer, while you steer the car: the loop draws the camera after it as it draws the car. */
  get steeredCar(): Car | null {
    return this.now === ToyKind.CAR ? this.car : null;
  }

  /**
   * Where the toy you steer answers its remote, for the minimap and the gauges: round you, out to its range, breaking up
   * from `fadeM`; where the toy is, and how high against its build's ceiling. Null when you steer none. The same object each time, changed in place.
   */
  get reach(): Readonly<ToyReach> | null {
    const kind = this.now;
    if (!kind) return null;
    const toy = kind === ToyKind.CAR ? this.car : kind === ToyKind.PLANE ? this.plane : this.heli,
      r = this.reachNow,
      { player } = this.g;
    r.x = player.x;
    r.z = player.z;
    r.rangeM = RANGE_M[kind];
    r.fadeM = RANGE_M[kind] * SIGNAL_FADE_FROM;
    r.toyX = toy.x;
    r.toyZ = toy.z;
    r.heightM = kind === ToyKind.PLANE ? this.heightNow : kind === ToyKind.HELI ? this.heliHeight : 0;
    r.ceilingM =
      kind === ToyKind.PLANE ? this.planeSpec.CEILING_M : kind === ToyKind.HELI ? this.heliSpec.CEILING_M : 0;
    return r;
  }

  /** The remote's signal to the toy you steer, 0 to 1; 1 when you steer none. */
  get signal() {
    return this.now ? this.lastSignal : 1;
  }

  // whether E may take a remote at all now: on foot, in the open, playing
  private get free() {
    const { game } = this.g;
    return (
      !this.now &&
      !this.workshop.isOpen &&
      game.started &&
      !game.inCar &&
      !game.onRoof &&
      !this.g.inside &&
      game.titleCardT <= 0
    );
  }

  /** The toy within reach of your hands, if you could take its remote now. Asked before the cars, as a car's door is. */
  near(): ToyKind | null {
    if (!this.free || !this.isLent) return null; // not lent: E goes to Lillebror
    const { player } = this.g,
      dCar = this.carBrokenT > 0 ? Infinity : Math.hypot(this.car.x - player.x, this.car.z - player.z),
      dPlane =
        this.planeBrokenT > 0 || !this.planeResting
          ? Infinity
          : Math.hypot(this.plane.x - player.x, this.plane.z - player.z),
      dHeli = this.heliWhole ? Math.hypot(this.heli.x - player.x, this.heli.z - player.z) : Infinity;
    if (Math.min(dCar, dPlane, dHeli) > REACH_M) return null;
    return dHeli < Math.min(dCar, dPlane) ? ToyKind.HELI : dCar <= dPlane ? ToyKind.CAR : ToyKind.PLANE;
  }

  /**
   * Whether you could take back the helicopter's remote from where you stand: in the air, or resting on a roof, out of
   * your hands' reach but within its signal. Asked only after the cars, so E beside a car still takes the car.
   */
  get heliFromRange(): boolean {
    if (!this.free || !this.isLent || !this.heliWhole || !(this.heliOnRoof || !this.heli.onGround)) return false;
    const { player } = this.g,
      d = Math.hypot(this.heli.x - player.x, this.heli.z - player.z);
    // its signal must be clear (not breaking up), so the remote isn't dropped again a moment later
    return d > REACH_M && d < RANGE_M[ToyKind.HELI] * SIGNAL_FADE_FROM;
  }

  /** How far (m) the toy in reach is, for E where its reach overlaps another's (#2219); null with none in reach. */
  get nearM(): number | null {
    const kind = this.near();
    if (!kind) return null;
    const toy = kind === ToyKind.CAR ? this.car : kind === ToyKind.PLANE ? this.plane : this.heli,
      { player } = this.g;
    return Math.hypot(toy.x - player.x, toy.z - player.z);
  }

  /** What E does here, for the prompt: null when it does nothing of the toys'. Asked before the cars. */
  get prompt(): string | null {
    if (this.now) return 'Put the remote down';
    const near = this.near();
    return near === ToyKind.CAR
      ? 'Drive the RC car'
      : near === ToyKind.PLANE
        ? 'Throw the RC plane'
        : near === ToyKind.HELI
          ? 'Fly the RC helicopter'
          : null;
  }

  /** The prompt's second key beside a toy: its build mode. Null when it isn't offered: the helicopter's only on its skids. */
  get buildPrompt(): string | null {
    const near = this.near();
    return near && (near !== ToyKind.HELI || this.heli.onGround) ? 'Bygg om' : null;
  }

  /** The toy the build mode is open on, or null. */
  get building(): ToyKind | null {
    return this.workshop.isOpen ? this.buildingNow : null;
  }

  /** The toy the camera is framed round, for the build mode or Lillebror's screen (preview), or null. */
  get framing(): ToyKind | null {
    // a remote taken from the screen (its Start) is the toy's own camera from then on
    return this.building ?? (this.now ? null : this.previewNow?.kind) ?? null;
  }

  /**
   * Lillebror's screen: the camera round `kind` at its stand, as the build mode's is, with `build` drawn on it, so each
   * pick on the screen shows on the toy. The game is paused under the screen, so the camera is put there at once rather
   * than eased, and the page draws the frame again. Nothing while you steer a toy or its build mode is open.
   */
  preview(kind: ToyKind, build: ToyBuild) {
    if (this.now || this.building) return;
    const { view, player } = this.g,
      toy = this.toyOf(kind);
    if (!this.previewNow) {
      this.viewBefore.yaw = view.camYaw;
      this.viewBefore.pitch = view.camPitch;
      this.buildPitch = BUILD_PITCH_RAD;
    }
    // another toy: from its far side again, as the build mode opens; the same one keeps where a drag turned it
    if (this.previewNow?.kind !== kind)
      this.buildYaw = wrap(Math.atan2(player.x - toy.x, -(player.z - toy.z)) + BUILD_OFF_YOU_RAD - toy.h);
    this.previewNow = { kind, build };
    this.frame(toy);
  }

  /** Lillebror's screen closed: the camera back where it was, unless its Start gave you a remote, whose camera it is now. */
  endPreview() {
    if (!this.previewNow) return;
    this.previewNow = null;
    if (this.now) return;
    this.g.view.camYaw = this.viewBefore.yaw;
    this.g.view.camPitch = this.viewBefore.pitch;
  }

  // the view put at once where the build mode's camera looks at `toy` from
  private frame(toy: { readonly h: number }) {
    const { view } = this.g;
    view.camYaw = wrap(toy.h + this.buildYaw);
    view.camPitch = this.buildPitch;
    view.lookOff = 0;
  }

  /**
   * B at a toy you don't steer: opens the build mode on it, the camera round it. Returns whether it opened. From
   * Lillebror's screen (`rc build`), `on` names the toy, wherever you stand, and the build to start from, and `back` is
   * told as the build mode closes what Prova put on the toy, or null when nothing was.
   */
  openWorkshop(on?: { kind: ToyKind; build: ToyBuild; back(tried: ToyBuild | null): void }): boolean {
    const kind = on ? on.kind : this.near();
    if (!kind || this.now || this.building || (kind === ToyKind.HELI && !this.heli.onGround)) return false; // the helicopter on its skids
    this.endPreview();
    this.workshopBack = on?.back ?? null;
    this.workshopTried = null;
    const { view, player } = this.g,
      toy = this.toyOf(kind);
    this.buildingNow = kind;
    this.stood.x = player.x;
    this.stood.z = player.z;
    this.viewBefore.yaw = view.camYaw;
    this.viewBefore.pitch = view.camPitch;
    const toYou = Math.atan2(player.x - toy.x, -(player.z - toy.z)); // the heading from the toy to you
    this.buildYaw = wrap(toYou + BUILD_OFF_YOU_RAD - toy.h);
    this.buildPitch = BUILD_PITCH_RAD;
    // the view cuts to the toy as it opens, as the camera's target does: no swing round it
    view.camYaw = wrap(toy.h + this.buildYaw);
    view.camPitch = this.buildPitch;
    view.lookOff = 0;
    this.workshop.open(
      {
        name: kind === ToyKind.CAR ? this.car.T.name : kind === ToyKind.PLANE ? PLANE_NAME : HELI_NAME,
        motion: MOTION_OF[kind],
        build: on?.build ?? this.builds[kind],
        base: kind === ToyKind.CAR ? this.carBase : null,
      },
      b => {
        if (!this.applyBuild(kind, b)) return false;
        this.workshopTried = b;
        return true;
      },
    );
    return true;
  }

  /**
   * A drag while the build mode or the preview is open: `dx` px right swings the camera round the toy, `dy` px down
   * tilts it down. The preview's, under a paused game, is put there at once.
   */
  spinWorkshop(dx: number, dy: number) {
    const kind = this.framing;
    if (!kind) return;
    this.buildYaw = wrap(this.buildYaw + dx * BUILD_SPIN_RAD_PER_PX);
    this.buildPitch = clamp(this.buildPitch + dy * BUILD_TILT_RAD_PER_PX, BUILD_PITCH_MIN_RAD, BUILD_PITCH_MAX_RAD);
    if (!this.building) this.frame(this.toyOf(kind));
  }

  /** What `kind` is built of now. */
  buildOf(kind: ToyKind): ToyBuild {
    return this.builds[kind];
  }

  /**
   * What to draw `kind` as: while its build mode is open, the build you try on it, so it changes as you pick, and on
   * Lillebror's screen the build picked there.
   */
  shownBuildOf(kind: ToyKind): ToyBuild {
    if (this.building === kind) return this.workshop.shown ?? this.builds[kind];
    return (this.previewNow?.kind === kind ? this.previewNow.build : null) ?? this.builds[kind];
  }

  /**
   * Puts `build` on `kind`: the car's pull and top speed, the plane's flight and the steepest climb the mouse aims it at,
   * the helicopter's hover, and the guns of either. Refused (false) while you steer that toy, for a build that can't be
   * made, and for one that moves another way.
   */
  applyBuild(kind: ToyKind, build: ToyBuild): boolean {
    if (this.now === kind) return false;
    const n: ToyNumbers | null = buildToy(build).numbers;
    if (!n || n.motion !== MOTION_OF[kind]) return false;
    if (kind === ToyKind.CAR) this.car.T = carSpecOf(this.carBase, n);
    else if (kind === ToyKind.HELI) {
      this.heliSpec = heliSpecOf(n);
      this.heliTop = heliTopMs(this.heliSpec);
      this.heliGuns = n.guns;
      this.heliGunTimers = newGunTimers(n.guns);
      this.heliAmmo = n.ammo;
      this.heliLaunchers = n.launchers;
      this.pickAvailableMissile();
    } else {
      this.planeSpec = planeSpecOf(n);
      this.aimClimbMax = aimClimbMaxRad(this.planeSpec);
      this.guns = n.guns;
      this.gunTimers = newGunTimers(n.guns);
      this.ammo = n.ammo;
    }
    this.builds[kind] = build;
    return true;
  }

  /** What E does for the helicopter from range, for the prompt: null when nothing. Asked after the cars. */
  get rangePrompt(): string | null {
    return this.heliFromRange ? 'Fly the RC helicopter' : null;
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

  /** E with no car near: takes back the helicopter's remote from range. Returns whether it did. */
  pressFromRange(): boolean {
    if (!this.heliFromRange) return false;
    this.take(ToyKind.HELI);
    return true;
  }

  /**
   * Takes the remote of `kind`: the car starts where it stands; the plane is thrown from your hand the way you face; the
   * helicopter waits on its skids for the collective.
   */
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
          ? 'Joystick: drive and steer · Brake: slow down, even in a turn · Use: put the remote down'
          : 'W/S: throttle and reverse · A/D: steer · Space: brake, even in a turn · E: put the remote down',
        5,
      );
    } else if (kind === ToyKind.HELI) this.takeHeli();
    else {
      // thrown from your hand where the camera looks, which is where you aim it before you press E
      throwPlane(this.plane, player.x, world.groundAt(player.x, player.z), player.z, this.g.view.camYaw);
      this.copyPlane(this.planeBefore);
      this.aimYaw = this.plane.h;
      this.aimPitch = this.plane.pitch;
      this.aimThrottle = 1; // not flown yet: the last flight's glide no longer caps the aim
      this.aimHeightM = Infinity;
      const forwardClimbs = !this.g.invertClimb,
        climb = forwardClimbs ? 'up climbs, down dives' : 'up dives, down climbs',
        fire = this.guns.length ? 'Click or X: fire · ' : '',
        fireTouch = this.guns.length ? 'Fire: fire · ' : '';
      toast(
        this.aiming
          ? `Mouse: point where to fly · ${fire}W/S, A/D: fly by keys · Q/E: rudder · Space: motor off, to glide and land · F: put the remote down`
          : this.g.coarse
            ? `Joystick: left and right bank, ${climb} · ${fireTouch}Glide: motor off, to land · Use: put the remote down`
            : `A/D: bank and turn · ${forwardClimbs ? 'W: climb · S: dive' : 'W: dive · S: climb'} · Q/E: rudder · ${fire}Space: motor off, to glide and land · F: put the remote down`,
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
    copyPose(this.heli, this.heliBefore);
  }

  /**
   * One fixed step: the toy you steer answers the stick (`throttle` forward positive, `steer` right positive, `brake` the
   * car's brake, the plane's motor off and the helicopter's collective up), the plane and the helicopter fly on alone
   * when you don't, and a broken toy goes back to its stand. Out of range, the remote drops.
   */
  step(dt: number, throttle: number, steer: number, brake: boolean) {
    const { game, player, drive, world, toast } = this.g;
    this.settleWorkshop();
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
      const toy = steering === ToyKind.CAR ? this.car : steering === ToyKind.PLANE ? this.plane : this.heli,
        d = Math.hypot(toy.x - player.x, toy.z - player.z);
      this.lastSignal = signalAt(d, RANGE_M[steering]);
      player.h = Math.atan2(toy.x - player.x, -(toy.z - player.z)); // you face what you steer
      if (this.lastSignal <= 0) {
        this.putDown();
        toast(
          steering === ToyKind.CAR
            ? 'Out of range: the RC car stops. Walk closer to take it again.'
            : steering === ToyKind.PLANE
              ? 'Out of range: the RC plane glides down on its own.'
              : 'Out of range: the RC helicopter sinks down on its own.',
          3,
        );
      }
    }
    // the car: only while you steer it; put down, it stands where it stopped
    if (this.now === ToyKind.CAR) {
      drive(this.car, throttle, steer, brake, dt, true);
      if (this.car.wet || wrecked(this.car)) {
        if (this.car.wet) this.splashCar(); // a wreck is heard as it crashes (crashes.ts)
        toast(this.car.wet ? 'The RC car is in the water. It’s back at its stand.' : 'The RC car is broken.', 3);
        this.putDown();
        this.carBrokenT = BROKEN_S;
        this.breaks++;
      }
    } else if (this.carBrokenT > 0) {
      this.carBrokenT -= dt;
      if (this.carBrokenT <= 0) this.carHomeAgain();
    } else if (this.car.wet || wrecked(this.car)) {
      if (this.car.wet) this.splashCar();
      if (this.car.mode !== CarMode.PARKED) this.parkCar(); // broken on a lap: it lies still, not driven
      this.carBrokenT = BROKEN_S; // shoved into the lake while parked, or shot to bits
    } else if (!this.isLent && this.standNow === 0) this.stepLap(dt);

    this.stepHeliToy(dt, throttle, steer, brake);

    // the plane: steered, or alone with its failsafe (motor off, wings level, a gentle glide) until it rests
    if (this.planeBrokenT > 0) {
      this.planeBrokenT -= dt;
      if (this.planeBrokenT <= 0) {
        if (this.now === ToyKind.PLANE) this.putDown();
        this.planeHomeAgain();
      }
    } else if (this.now === ToyKind.PLANE || !this.planeResting) {
      const flying = this.now === ToyKind.PLANE,
        turn = flying ? this.g.turn : 0,
        // the stick's keys win while held. Q/E's rudder adds to the mouse instead: it turns the aim with the nose
        // (below), so E alone yaws the plane round clockwise and the mouse still flies it meanwhile
        byMouse = flying && this.aiming && throttle === 0 && steer === 0;
      // Q/E's share of the nose's turn only, as far as the wing lifts, so the bank's share still closes on the aim; none
      // shot down, where the rudder turns nothing. Rolling on the ground the rudder steers the wheels, and the aim stays on the nose
      if (byMouse && turn !== 0 && !this.plane.downed)
        this.aimYaw = this.plane.onGround
          ? this.plane.h
          : wrap(this.aimYaw + turn * this.planeSpec.RUDDER_RAD_S * liftShare(this.plane.v, this.planeSpec) * dt);
      if (!byMouse) {
        // flown by keys, or with the setting off: the aim stays on the nose, so the mouse takes over from where it points
        this.aimYaw = this.plane.h;
        this.aimPitch = Math.min(this.plane.pitch, this.aimClimbMax);
      }
      const stick = this.stick;
      stick.rudder = turn;
      this.aimThrottle = byMouse && brake ? 0 : 1;
      this.aimHeightM = byMouse ? this.plane.y - world.groundAt(this.plane.x, this.plane.z) : Infinity;
      if (byMouse) stickToward(this.plane, this.aimYaw, this.aimPitch, this.aimThrottle, this.aimHeightM, stick);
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
      // shot down, it spirals with its motor dead, whoever holds the stick, and breaks if it is still up after a while.
      // How fast it flew into it is read first, as breaking stops it
      const intoMs = this.plane.v,
        event = stepHits(this.plane, dt)
          ? breakUp(this.plane, PlaneEvent.CRASHED, world)
          : stepPlane(
              this.plane,
              this.plane.downed ? downedStick(this.plane, stick, this.planeSpec.BANK_MAX_RAD, this.downedAt) : stick,
              world,
              dt,
              wornSpec(this.planeSpec, this.plane, this.worn),
            );
      if (event !== PlaneEvent.NONE) this.planeEvent = event;
      if (event === PlaneEvent.CRASHED || event === PlaneEvent.SPLASHED) {
        const { x, y, z } = this.plane;
        this.g.soundBreak(x, y, z, intoMs, event === PlaneEvent.SPLASHED);
        this.planeBrokenT = BROKEN_S;
        this.breaks++;
        toast(
          event === PlaneEvent.SPLASHED ? 'Plask! The RC plane is in the water.' : 'Krasch! The RC plane is in pieces.',
          3,
        );
      }
    } else stepHits(this.plane, dt); // resting where it landed: its paint wears off all the same
    this.fireGuns(dt);
    this.fireMissiles(dt);
  }

  // the guns of the toy you fly while you hold the trigger: the plane's, each shot from its gun's muzzle as the plane is
  // after the step, or the helicopter's
  private fireGuns(dt: number) {
    const held = this.g.fireHeld,
      planeHeld = held && this.now === ToyKind.PLANE && !this.plane.broken && !this.plane.downed,
      n = stepGuns(this.gunTimers, this.guns, planeHeld, dt, this.firing);
    for (let k = 0; k < n; k++) {
      const mounted = this.guns[this.firing[k]],
        seed = toyShotSeed(this.standNow, this.shotsFired); // as the others in a room work it out: the same colour there
      this.g.fireShot(
        gunShot(this.plane, alongNose(this.plane, this.plane.v, this.carry), mounted, this.g.rnd, this.shot),
        mounted.gun.sizeK,
        seed,
        this.ammo,
        null,
        null,
        ToyKind.PLANE,
      );
      this.shotsFired++;
    }
    const heliHeld = held && this.now === ToyKind.HELI && this.heliWhole,
      m = stepGuns(this.heliGunTimers, this.heliGuns, heliHeld, dt, this.firing);
    if (!m) return;
    const level = heliGunPose(this.heli, this.heliAim, _heliGuns);
    this.carry.x = this.heli.vx;
    this.carry.y = this.heli.vy;
    this.carry.z = this.heli.vz;
    for (let k = 0; k < m; k++) {
      const mounted = this.heliGuns[this.firing[k]];
      this.g.fireShot(
        gunShot(level, this.carry, mounted, this.g.rnd, this.shot, HELI_GUNS),
        mounted.gun.sizeK,
        toyShotSeed(this.standNow, this.heliShots, ShotStream.HELI_GUNS), // as the others in a room work it out
        this.heliAmmo,
        null,
        null,
        ToyKind.HELI,
      );
      this.heliShots++;
    }
  }

  // the helicopter's missiles, while you fly it and hold the right mouse button or C: one at a time, of the kind picked,
  // from its pods of that kind in turn (pickLauncher, as the others in a room pick it), each as it waits its pod's coolS
  private fireMissiles(dt: number) {
    const held = this.g.missileHeld && this.launchersInHand && this.heliWhole;
    this.missileT = Math.max(0, this.missileT - dt);
    if (!held || this.missileT > 0) return;
    const mounted = pickLauncher(this.heliLaunchers, this.homingPicked, this.missilesFired);
    if (!mounted) return;
    const { launcher } = mounted;
    this.carry.x = this.heli.vx;
    this.carry.y = this.heli.vy;
    this.carry.z = this.heli.vz;
    const shot = missileShot(
      heliGunPose(this.heli, this.heliAim, _heliGuns),
      this.carry,
      mounted,
      this.shot,
      HELI_GUNS,
    );
    if (!shot) return;
    this.flight.homing = launcher.homing;
    this.flight.burnS = launcher.burnS;
    this.g.fireShot(
      shot,
      launcher.sizeK,
      toyShotSeed(this.standNow, this.missilesFired, ShotStream.HELI_MISSILES),
      this.heliAmmo,
      missileFlare(launcher),
      this.flight,
      ToyKind.HELI,
    );
    this.missileT = launcher.coolS;
    this.missilesFired++;
  }

  // the kind of missile the trigger fires, one the helicopter carries: straight first, homing when that's all it has
  private pickAvailableMissile() {
    const ls = this.heliLaunchers;
    if (!ls.some(l => !!l.launcher.homing === this.homingPicked)) this.homingPicked = ls.some(l => l.launcher.homing);
  }

  // the car into the water, heard where it went in
  private splashCar() {
    const { x, z, v } = this.car;
    this.g.soundBreak(x, this.g.world.groundAt(x, z), z, v, true);
  }

  // the car, the plane or the helicopter
  private toyOf(kind: ToyKind) {
    return kind === ToyKind.CAR ? this.car : kind === ToyKind.PLANE ? this.plane : this.heli;
  }

  /**
   * Where the aim's cross is drawn this frame, `alpha` of the way from the toy's last step to this one, and the pose it
   * is turned by into `turn`: where the guns' shots meet ahead of the plane or the helicopter you fly. False while you
   * fly neither, it has no guns or it lies broken.
   */
  aimMark(alpha: number, out: { x: number; y: number; z: number }, turn: FlyerPose): boolean {
    if (this.now === ToyKind.HELI) {
      if (!this.heliGuns.length || !this.heliWhole) return false;
      const level = heliGunPose(this.heliPose(alpha, turn), this.heliAim, turn);
      this.carry.x = this.heli.vx;
      this.carry.y = this.heli.vy;
      this.carry.z = this.heli.vz;
      aimPoint(level, this.carry, this.heliGuns[0].gun, out, HELI_GUNS);
      return true;
    }
    if (this.now !== ToyKind.PLANE || !this.guns.length || this.plane.broken) return false;
    const p = this.planePose(alpha, turn);
    aimPoint(p, alongNose(p, this.plane.v, this.carry), this.guns[0].gun, out);
    return true;
  }

  /**
   * Where the mouse aims, flying with it, drawn this frame: where the guns' cross (aimMark) comes to once the plane's
   * nose, or the helicopter's heading, has come round to the mouse's, so the cross settles on it. The toy turns after
   * the mouse over a moment, and this shows where it is going. A plane without guns gets it too, at the distance their
   * shots would meet, without their lead and drop. The pose it is turned by goes into `turn`. False while you don't fly
   * with the mouse, or the toy is broken, shot down (lab multiplayer) or a helicopter without guns.
   */
  aimTarget(alpha: number, out: { x: number; y: number; z: number }, turn: FlyerPose): boolean {
    if (!this.aiming) return false;
    if (this.now === ToyKind.HELI) {
      if (!this.heliGuns.length || !this.heliWhole) return false;
      const level = heliGunPose(this.heliPose(alpha, turn), this.heliAim, turn);
      level.h = this.aimYaw;
      this.carry.x = this.heli.vx;
      this.carry.y = this.heli.vy;
      this.carry.z = this.heli.vz;
      aimPoint(level, this.carry, this.heliGuns[0].gun, out, HELI_GUNS);
      return true;
    }
    if (this.plane.broken || this.plane.downed) return false;
    const p = this.planePose(alpha, turn);
    p.h = this.aimYaw;
    // the climb the plane really flies to, gliding or near the ground, so the cross settles in the square there too
    p.pitch = aimedPitch(this.aimPitch, this.aimThrottle, this.aimHeightM);
    p.roll = 0;
    aimPoint(p, alongNose(p, this.plane.v, this.carry), this.guns[0]?.gun ?? NO_GUN, out);
    return true;
  }

  // the tilt of the helicopter's guns and pods (rad, nose up positive), as the camera has it: as far down as you tilt it
  // below where it starts (TOY_PITCH_RAD), and up as far above, within their gimbal's range (heliGunPose clamps it)
  private get heliAim() {
    return TOY_PITCH_RAD[ToyKind.HELI] - this.g.view.camPitch;
  }

  /** The steered toy as this frame draws it, `alpha` of the way from its last step to this one; false when you steer none. */
  drawnAt(alpha: number, out: ToyPose): boolean {
    this.drawnAlpha = alpha;
    const { world } = this.g,
      building = this.framing; // the build mode's toy, or the one Lillebror's screen frames
    if (building === ToyKind.CAR) {
      out.x = this.car.x;
      out.z = this.car.z;
      out.h = this.car.h;
      out.y = 0;
      return true;
    }
    if (this.now === ToyKind.PLANE || building === ToyKind.PLANE) {
      const p = this.planePose(alpha, _plane);
      out.x = p.x;
      out.z = p.z;
      out.h = p.h;
      out.y = p.y - world.groundAt(p.x, p.z);
      return true;
    }
    if (this.now === ToyKind.HELI || building === ToyKind.HELI) {
      const p = this.heliPose(alpha, _heli);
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
    return poseBetween(this.planeBefore, this.plane, alpha, out);
  }

  /** How the camera follows the toy you steer; null when you steer none. */
  get camera(): ToyCamera | null {
    const v = this.view,
      building = this.framing;
    if (building) {
      const toy = this.toyOf(building);
      Object.assign(v, BUILD_CAMERA[building]);
      v.upM = 0;
      v.clearM = 0.15;
      v.distPerMs = 0;
      v.v = 0;
      v.topMs = 1;
      v.h = wrap(toy.h + this.buildYaw);
      v.pitch = this.buildPitch;
      v.aim = null;
      return v;
    }
    if (!this.now) return null;
    if (this.now === ToyKind.CAR) {
      Object.assign(v, CAR_CAMERA);
      v.pitch = null;
      v.h = this.car.h - this.car.slip * 0.6;
      v.v = this.car.v;
      v.topMs = this.car.T.max;
    } else if (this.now === ToyKind.HELI) {
      Object.assign(v, HELI_CAMERA);
      v.h = this.aiming ? this.aimYaw : this.heli.h;
      v.pitch = null; // the mouse up and down tilts the camera, flying with it too (aimBy)
      v.v = Math.hypot(this.heli.vx, this.heli.vz);
      v.topMs = this.heliTop;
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
    // the guns' cross where this frame draws it, as the toy the camera follows (drawnAt): the camera looks between the
    // two, so a climb keeps it in view, and the cross doesn't run a step ahead of the toy between steps
    v.aim = this.aimMark(this.drawnAlpha, this.camAim, this.camAimTurn) ? this.camAim : null;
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
      height =
        this.now === ToyKind.PLANE
          ? Math.round(this.heightNow)
          : this.now === ToyKind.HELI
            ? Math.round(this.heliHeight)
            : 0,
      key = `${this.now}:${bars}:${height}`;
    p.ms =
      this.now === ToyKind.CAR
        ? this.car.v
        : this.now === ToyKind.PLANE
          ? this.plane.v
          : Math.hypot(this.heli.vx, this.heli.vz);
    if (key !== this.plateKey) {
      // only when what it says changes: the prompt reads it a few times a second
      this.plateKey = key;
      const signal = '▮'.repeat(bars) + '▯'.repeat(4 - bars);
      p.name =
        this.now === ToyKind.CAR
          ? `${this.car.T.name} · ${signal}`
          : `${this.now === ToyKind.PLANE ? PLANE_NAME : HELI_NAME} · ${height} m · ${signal}`;
      p.brake = this.now === ToyKind.CAR ? 'Brake' : this.now === ToyKind.PLANE ? 'Glide' : 'Up';
      p.down = this.now === ToyKind.HELI ? 'Down' : '';
    }
    return p;
  }

  /** Whether the plane is broken, lying where it hit; the mesh tips it over. */
  get planeBroken() {
    return this.planeBrokenT > 0;
  }

  /** For the test hook: whether they are lent, what you steer or rebuild, the toys' builds, the signal, and where the toys are and how fast they go. */
  get report() {
    const { car, plane } = this;
    return {
      lent: this.isLent, // false while Lillebror laps Torget with the car and the others wait out of sight
      steering: this.now,
      building: this.building,
      builds: {
        [ToyKind.CAR]: { ...this.builds[ToyKind.CAR] },
        [ToyKind.PLANE]: { ...this.builds[ToyKind.PLANE] },
        [ToyKind.HELI]: { ...this.builds[ToyKind.HELI] },
      }, // copies: the hook only reads
      signal: this.signal,
      breaks: this.breaks,
      planeEvent: this.planeEvent,
      shots: this.shotsFired,
      car: { x: car.x, z: car.z, v: car.v, topMs: car.T.max },
      plane: {
        x: plane.x,
        y: plane.y,
        z: plane.z,
        v: plane.v,
        onGround: plane.onGround,
        broken: plane.broken,
        stallMs: this.planeSpec.STALL_MS,
        wear: plane.wear,
        paint: plane.paint,
        downed: plane.downed,
      },
      heliEvent: this.heliEvent,
      heliShots: this.heliShots,
      missiles: this.missilesFired,
      missilesHome: this.homingPicked,
      heli: this.heliReport,
    };
  }

  // the build mode closed (Prova, Avbryt, Esc): the camera back where it was. Or you were moved from where you stood, or
  // the toy broke, under you: it closes
  private settleWorkshop() {
    const kind = this.buildingNow;
    if (!kind) return;
    const { game, player, view } = this.g;
    if (
      this.workshop.isOpen &&
      (game.inCar ||
        this.g.inside ||
        game.titleCardT > 0 ||
        (kind === ToyKind.CAR
          ? this.carBrokenT > 0
          : kind === ToyKind.PLANE
            ? this.planeBrokenT > 0 || !this.planeResting
            : !this.heliWhole || !this.heli.onGround) ||
        Math.hypot(player.x - this.stood.x, player.z - this.stood.z) > STAND_SLACK_M)
    ) {
      this.workshopBack = null; // closed under you (Gripen!, a car, indoors, the toy broke): nothing to go back to
      this.workshop.close();
    }
    if (this.workshop.isOpen) return;
    this.buildingNow = null;
    view.camYaw = this.viewBefore.yaw;
    view.camPitch = this.viewBefore.pitch;
    view.lookOff = 0;
    // a step after it closed, so Prova, which runs after the close, has put its build on
    const back = this.workshopBack;
    this.workshopBack = null;
    back?.(this.workshopTried);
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
    copyPose(this.plane, out);
  }

  // where the car, the plane and the helicopter of the stand the toys belong to stand, out of the buildings
  private placeHomes() {
    const h = this.standH,
      carAt = standFor(this.firstStand, h, this.standNow);
    this.g.collide(carAt, 0.6);
    Object.assign(this.carHome, carAt, { h });
    const planeAt = { x: carAt.x + Math.cos(h) * PLANE_BESIDE_M, z: carAt.z + Math.sin(h) * PLANE_BESIDE_M };
    this.g.collide(planeAt, 0.8);
    Object.assign(this.planeHome, planeAt, { h });
    const heliAt = { x: carAt.x + Math.cos(h) * HELI_BESIDE_M, z: carAt.z + Math.sin(h) * HELI_BESIDE_M };
    this.g.collide(heliAt, 0.5);
    Object.assign(this.heliHome, heliAt, { h });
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

  // Lillebror's laps round Torget with the car (sim/rc-laps.ts), while the toys aren't lent; parked when you are far off
  private stepLap(dt: number) {
    const c = this.car,
      { game, player } = this.g,
      you = game.inCar && game.pcar ? game.pcar : player; // in a car, you are where it is: player stays where you got in
    if (Math.hypot(c.x - you.x, c.z - you.z) > LAP_AWAY_M) {
      if (c.mode !== CarMode.PARKED) this.parkCar();
      this.isLapHeld = false; // out of your sight: he tries again by the time you are back
      return;
    }
    if (this.isLapHeld && !this.lapWayFreed(dt)) return;
    c.mode = CarMode.PLAYER; // driven, as by your remote: drive() moves it, and it is heard (lapping)
    this.lapLookT -= dt;
    const back = lapBacking(this.lap);
    if (this.lapLookT <= 0 || back !== this.lapLookedBack) {
      // looked again at once when it turns to back out, or stops: the way it now drives
      this.lapLookT = LAP_LOOK_S;
      this.lapLookedBack = back;
      this.lapBlock = this.g.lapBlocked?.(c, back ? c.h + Math.PI : c.h) ?? LapBlock.CLEAR;
    }
    const o = this.lapOut;
    if (!lapStep(c, this.lap, this.lapBlock, dt, o)) {
      const byCar = this.lap.heldByCar,
        at = this.lapHeldAt;
      at.x = c.x;
      at.z = c.z;
      at.h = c.h;
      this.carHomeAgain(); // pushed far off its loop, or stuck: back at its stand, to set off again from there
      this.isLapHeld = byCar;
      this.lapHeldLookT = LAP_HELD_LOOK_S;
      return;
    }
    this.g.drive(c, o.throttle, o.steer, o.brake, dt, false);
  }

  // while his car waits at home for a car that held it up: whether the way where it gave up is clear now. Asked
  // by putting the parked car there for the look and back again, as lapBlocked reads where the car is
  private lapWayFreed(dt: number): boolean {
    this.lapHeldLookT -= dt;
    if (this.lapHeldLookT > 0) return false;
    this.lapHeldLookT = LAP_HELD_LOOK_S;
    const c = this.car,
      at = this.lapHeldAt,
      { x, z, h } = c;
    c.x = at.x;
    c.z = at.z;
    c.h = at.h;
    const block = this.g.lapBlocked?.(c, at.h) ?? LapBlock.CLEAR;
    c.x = x;
    c.z = z;
    c.h = h;
    // someone there hides whether the car still is (lapBlocked says SOMEONE first): it waits for a clear way
    if (block !== LapBlock.CLEAR) return false;
    this.isLapHeld = false;
    return true;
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
    // a lap set off afresh from the stand: nothing of the last one carried over, such as how often it backed out
    Object.assign(this.lap, newLapState());
    this.lapLookT = 0; // and it looks at once, not by what was in its way where it was
  }

  private planeHomeAgain() {
    const home = this.planeHome;
    this.planeBrokenT = 0;
    Object.assign(this.plane, newPlane(home.x, 0, home.z, home.h));
    this.rest(this.plane);
    this.remember();
  }

  // ---------- the helicopter ----------

  /** The helicopter as this frame draws it: between its last two steps. */
  heliPose(alpha: number, out: FlyerPose): FlyerPose {
    return poseBetween(this.heliBefore, this.heli, alpha, out);
  }

  /** Whether the helicopter is broken, lying where it hit; the mesh tips it over. */
  get heliBroken() {
    return this.heliBrokenT > 0;
  }

  /** How fast its rotor turns, a share of its full turns: idle in your hand, a hover's in the air, more climbing. */
  get heliRotor() {
    return this.rotor;
  }

  /** The helicopter's collective as it flies on it, −1 sinking to 1 climbing: yours, or its failsafe's put down. */
  get heliLift() {
    return this.heliStick.lift;
  }

  private takeHeli() {
    this.copyHeliNow();
    this.aimYaw = this.heli.h;
    const armed = this.heliGuns.length > 0,
      pods = this.heliLaunchers.length > 0,
      fire =
        (armed ? 'Click or X: fire · ' : '') + (pods ? 'Right-click or C: missile · G: straight or homing · ' : ''),
      fireTouch = armed ? 'Fire: fire · ' : '';
    this.g.toast(
      this.aiming
        ? `Mouse or Q/E: turn · ${fire}W/S: forward and back · A/D: sideways · Space: up · Shift: down · F: put the remote down`
        : this.g.coarse
          ? `Joystick: forward, back and turn · Up and Down: climb and sink · ${fireTouch}Use: put the remote down`
          : `Space: up · Shift: down · W/S: forward and back · A/D: sideways · Q/E: turn · ${fire}F: put the remote down`,
      6,
    );
  }

  // the helicopter: steered, or alone with its failsafe (stick centred, the collective a little low) until it lands
  private stepHeliToy(dt: number, throttle: number, steer: number, brake: boolean) {
    const c = this.heli,
      flying = this.now === ToyKind.HELI;
    if (this.heliBrokenT > 0) {
      this.rotor = 0;
      this.heliBrokenT -= dt;
      if (this.heliBrokenT <= 0) {
        if (flying) this.putDown();
        this.heliHomeAgain();
      }
      return;
    }
    const s = this.heliStick;
    if (flying) {
      const turn = this.g.turn;
      s.lift = (brake ? 1 : 0) - (this.g.descending ? 1 : 0);
      s.forward = throttle;
      // as an RC transmitter: Q/E (and the mouse) turn it and A/D slide it sideways. On touch the joystick's left and
      // right turn it, with no sideways
      s.side = this.g.coarse ? 0 : steer;
      // Q/E from a keyboard on a touch screen too. Flying with the mouse, Q/E add to its aim rather than take over:
      // E alone spins it clockwise on the spot, the aim turning with it, and the mouse still turns it meanwhile.
      // The aim turns by what Q/E add after the clamp: at full stick already it waits for the nose, or the mouse's lead
      // would pile up past half a turn and flip the spin. None on its skids, where it can't turn
      if (this.aiming) {
        const mouseYaw = clamp(wrap(this.aimYaw - c.h) * HELI_AIM_YAW_PER_RAD, -1, 1);
        s.yaw = clamp(turn + mouseYaw, -1, 1);
        if (!c.onGround) this.aimYaw = wrap(this.aimYaw + (s.yaw - mouseYaw) * this.heliSpec.YAW_RAD_S * dt);
      } else {
        s.yaw = turn || (this.g.coarse ? steer : 0);
        this.aimYaw = c.h;
      }
    } else {
      const settled =
        Math.hypot(c.vx, c.vz) < HELI_FAILSAFE_STILL_MS &&
        Math.abs(c.pitch) < HELI_FAILSAFE_LEVEL_RAD &&
        Math.abs(c.roll) < HELI_FAILSAFE_LEVEL_RAD;
      s.lift = c.onGround || !settled ? 0 : HELI_FAILSAFE_LIFT; // level and slow first, then down
      s.forward = s.side = s.yaw = 0;
    }
    const rotorTo = c.onGround
      ? flying
        ? ROTOR_IDLE + (1 - ROTOR_IDLE) * Math.max(0, s.lift)
        : 0
      : ROTOR_HOVER + (1 - ROTOR_HOVER) * s.lift;
    this.rotor += (rotorTo - this.rotor) * (1 - Math.exp(-dt / ROTOR_RESPONSE_S));
    if (!flying && c.onGround) return; // resting: nothing to step
    const intoMs = Math.hypot(c.vx, c.vy, c.vz), // before the step, as breaking stops it
      event = stepHeli(c, s, this.g.world, dt, this.heliSpec);
    if (event !== HeliEvent.NONE) this.heliEvent = event;
    if (event === HeliEvent.CRASHED || event === HeliEvent.SPLASHED) {
      this.g.soundBreak(c.x, c.y, c.z, intoMs, event === HeliEvent.SPLASHED);
      this.heliBrokenT = BROKEN_S;
      this.breaks++;
      this.g.toast(
        event === HeliEvent.SPLASHED
          ? 'Plask! The RC helicopter is in the water.'
          : 'Krasch! The RC helicopter is in pieces.',
        3,
      );
    }
  }

  // m the helicopter's skids are above what they would land on under it: the ground, or a roof
  private get heliHeight() {
    const c = this.heli;
    return Math.max(0, c.y - heliFloorAt(this.g.world, c.x, c.z));
  }

  // whole, not lying broken
  private get heliWhole() {
    return !this.heli.broken && this.heliBrokenT <= 0;
  }

  // resting on a roof, out of your hands' reach, where its remote is taken back from within its range
  private get heliOnRoof() {
    const c = this.heli;
    return c.onGround && c.y - this.g.world.groundAt(c.x, c.z) > HELI_ON_ROOF_M;
  }

  private get heliReport() {
    const c = this.heli;
    return { x: c.x, y: c.y, z: c.z, h: c.h, pitch: c.pitch, roll: c.roll, onGround: c.onGround, broken: c.broken };
  }

  private copyHeliNow() {
    copyPose(this.heli, this.heliBefore);
  }

  private heliHomeAgain() {
    const home = this.heliHome;
    this.heliBrokenT = 0;
    Object.assign(this.heli, newHeli(home.x, this.g.world.groundAt(home.x, home.z), home.z, home.h));
    this.copyHeliNow();
  }
}

// a flying toy's pose as it is now, into `out`: every step, so no new object
function copyPose(p: Readonly<FlyerPose>, out: FlyerPose) {
  out.x = p.x;
  out.y = p.y;
  out.z = p.z;
  out.h = p.h;
  out.pitch = p.pitch;
  out.roll = p.roll;
}

// a flying toy's pose `alpha` of the way from `b`, before its last step, to `p`, after it
function poseBetween(b: Readonly<FlyerPose>, p: Readonly<FlyerPose>, alpha: number, out: FlyerPose): FlyerPose {
  out.x = b.x + (p.x - b.x) * alpha;
  out.y = b.y + (p.y - b.y) * alpha;
  out.z = b.z + (p.z - b.z) * alpha;
  out.h = b.h + wrap(p.h - b.h) * alpha;
  out.pitch = b.pitch + (p.pitch - b.pitch) * alpha;
  out.roll = b.roll + (p.roll - b.roll) * alpha;
  return out;
}

/** the throttle past which the others draw the plane's motor running */
const MOTOR_RUNS = 0.1;
const _plane: PlanePose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
const _heli: FlyerPose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
const _heliGuns: FlyerPose = { x: 0, y: 0, z: 0, h: 0, pitch: 0, roll: 0 };
