// The cars as the game rules see them: the driving model the player and the police share, traffic that follows the street network, and the cars parked along the streets.
// Moved from src/game/main.ts (#177, #283); main.ts passes in how a car is made with its meshes (addCar) and placed (placeCar), what a crash does to you and what ramming the police does. No three.js or DOM here.
// The Fleet owns the list of cars (#297): main.ts's addCar makes one with newCar, gives it its meshes, then adds it.
import { clampInside, insideBounds } from '#world/bounds';
import type { BuildingIndex } from '#world/buildings';
import { OneWay, ROAD_WIDTH_M as ROAD_W, RoadClass, type WorldBounds } from '#world/data';
import { clamp, wrap } from '#world/math';
import { BoundaryKind } from '#world/plot-boundaries';
import { segmentDistance } from '#world/polygon';
import type { Rnd } from '#world/random';
import { nodeKey, type RoadLine, type RoadNetwork } from '#world/roads';
import type { Water } from '#world/water';
import { choice, command, described, optional } from './command-args';
import type { Commands } from './commands';
import { impactSpeed, topSpeedShare, wrecked } from './health';
import { LandingKind, landingKind, stepAir } from './sim/airtime';
import {
  bodyRadius,
  bodyReach,
  type CarBody,
  nearestBetweenSpines,
  PERSON_RADIUS_M,
  pushBodyOut,
  spineAhead,
  spineHalf,
} from './sim/car-body';
import { type CarParts, noParts } from './sim/car-part-types';
import { approach, limitYawRate, rearPivotShift, yawRate } from './sim/handling';
import type { Decal } from './sim/paint-jobs';
import { BASS_BOX_START_STEP } from './sim/parts/bass-box';
import { Keeper } from './sim/riding';
import {
  accelOf,
  brakeShare,
  type CarMods,
  dirtGripShare,
  gripShare,
  landingShare,
  noMods,
  offroadGripShare,
  steerResponseOf,
  topSpeedOf,
} from './sim/upgrades';
import { type CarType, Locomotion, newCarPaints, specFor, type VehicleSpec } from './sim/vehicle-spec';
import { isAground, type ShoreDistance, stepOnWater } from './sim/water-drive';

const WIDEST_ROAD_M = Math.max(...Object.values(ROAD_W)); // the widest road's width (m)

/** the car command parks this far to your side (m), east of you */
export const CAR_BY_YOU_M = 3.5;
const PARK_CLEAR_M = 2.6; // a parked car stands this clear of any wall
/** m: a car the car command parked within this of where it parks the next stands on that spot (a car's width and a little) */
const CAR_SPOT_M = 2;
/** what `car` takes to park a car that isn't yours: taking it is then a theft (the `witness` mode) */
export const SOMEONES_CAR = 'someones';

export const PARK_HALF_LENGTH_M = 2.75; // half the longest model (impala1970, 5.49 m): it can stand across a crossing road's edge

// Drifting (player only): brake plus steering at speed breaks the rear loose. The car keeps sliding along its line of
// travel (c.vh) while the nose (c.h) swings into the turn. Holding a slide charges a mini-turbo, fired when the brake is let go.
/**
 * The driving model's numbers, in one object so the tunables registry can change them while the game runs; drive()
 * reads them every frame as plain properties. Each one's unit, range and meaning are in sim/car-tunables.ts, and only
 * there, so they can't drift apart; the comments here keep the reasons. The wiki shows DRIFT_MIN_V, in m/s.
 */
export const DRIVING = {
  DRIFT_MIN_V: 7.5,
  DRIFT_KEEP_V: 4,
  GRIP: 12,
  DRIFT_GRIP: 1.6,
  DIRT_GRIP: 0.8, // the share of its sideways grip a car keeps on Hagabanan's dirt, so a slide comes cheap
  DRIFT_YAW: 1.7,
  LAT_MAX_MS2: 14, // about 1.4 g of sideways pull: past it a road car's tyres give, so a fast car takes a wider line;
  // 12 felt a little sluggish in #777's playtest
  DRIFT_MAX_SLIP: 1.0, // low enough that a drift never becomes a spin-out
  DRIFT_DRAG: 2.5,
  DRIFT_THR: 0.35,
  BRAKE_MS2: 21, // firm, but a car still carries its weight
  COUNTER_MS2: 17,
  RECOVER_S: 0.9,
  SPIN_DECAY: 2.5, // slow enough to counter-steer and catch the carried yaw
  FLICK_LOOSE: 0.5, // added up to RECOVER_S at most
  FLICK_S: 0.6,
  FLICK_LOAD_S: 0.3, // shorter taps are corrections, not a flick
  FLICK_SPIN: 1.5, // on top of the steering
  CATCH: 0.8,
  TURBO_ACC: 14,
  TURBO_TOP: 1.2,
  SLOPE_MS2: 15, // m/s² at a grade of 1: gravity's 9.8, a little more, so a hill is felt at the grades Vrigstad has (8% adds 1.2 m/s²)
  SLOPE_PROBE_M: 2, // m ahead of a car that the ground is read, to tell how steeply it rolls
  SLOPE_MAX: 0.4, // the steepest grade a car feels (rise over run): a step, a curb or a ramp's lip isn't a hill
  ROLL_DRAG_MS2: 2, // m/s² a coasting car loses on a road
  ROLL_DRAG_OFF_MS2: 5, // m/s² a coasting car loses off the road, on grass or dirt
  OVERSPEED_DRAG: 0.5, // 1/s: on a road, speed over its own limit (after a turbo or down a hill) decays by this share of the excess each second, a time constant of 2 s
  LIMIT_BRAKE_MS2: 14, // m/s² a car over a lower limit than its own loses: a flat tyre, damage, off the road or in water
  FLAT_PULL: 0.15, // enough to feel and correct, not enough to put you in the ditch
  FLAT_TOP: 0.6,
  DIRT_SHARE: 0.5, // #117: on Hagabanan's dirt, better than grass, worse than asphalt
};
/** The most sideways pull a car's tyres hold gripping on dry asphalt (m/s²): its type's own, else DRIVING.LAT_MAX_MS2. */
function latMaxMs2(c: Car): number {
  return c.T.handling.latMaxMs2 ?? DRIVING.LAT_MAX_MS2;
}
/** the fastest a car goes in water (m/s): it wades */
export const WATER_TOP_MS = 2.5;
export const WET_SINK_M = 0.55; // how deep a car in water sits: its wheels on the bed, where the drawn car and the Rapier car stand
/** the fastest a car backs up (m/s) */
export const REVERSE_TOP_MS = 7;
/** how near a road's edge a car counts as on it (m), for its top speed and its rolling drag */
export const ON_ROAD_M = 0.6;
/** the speed (m/s) past which a car that hits a police car rams it, and the driver gets a star for it */
export const RAM_MS = 6;
/**
 * Whether a type's rear can break loose at all, by braking in a turn or by a weight flick: not the cargo moped's, whose
 * top speed is just over the drift's start (a flakmoped doesn't drift), nor a type that `grips`, such as the RC car.
 */
const slides = (T: VehicleSpec) => !T.saddle && !T.grips;
/** Whether braking with this much steering (-1 to 1) would break the rear loose: fast enough, turning, and not in water. */
const startsDrift = (c: Car, steer: number) =>
  slides(c.T) && c.v > DRIVING.DRIFT_MIN_V && Math.abs(steer) > 0.3 && !c.wet;
export const TURBO_AT = [1, 2.2] as const; // s of sliding for a blue / an orange spark
export const TURBO_S = [0.7, 1.3] as const; // s each of those boosts lasts
// a flat tyre (c.flat) takes off top speed, for the player, the police and traffic alike
const flatTop = (c: Car) => (c.flat === NO_FLAT ? 1 : DRIVING.FLAT_TOP);
/** A car's wheels, in the order of its model's wheel nodes (WHEEL_NODES, render/vehicle-registry.ts; a test checks): Car.flat names one. */
export const WHEEL = { FRONT_LEFT: 0, FRONT_RIGHT: 1, REAR_LEFT: 2, REAR_RIGHT: 3 } as const;
export type Wheel = (typeof WHEEL)[keyof typeof WHEEL];
export const NO_FLAT = -1; // Car.flat when every tyre is whole
const RIGHT_WHEELS: readonly number[] = [WHEEL.FRONT_RIGHT, WHEEL.REAR_RIGHT];
/** How hard a flat tyre drags the car's steering toward its side (a share of full lock, + right), 0 with none. */
export const flatPull = (c: Pick<Car, 'flat'>) =>
  c.flat === NO_FLAT ? 0 : (RIGHT_WHEELS.includes(c.flat) ? 1 : -1) * DRIVING.FLAT_PULL;
// the dev console's names for them (`flat front-left`), and `off` for none
const FLAT_NAMES = {
  'front-left': WHEEL.FRONT_LEFT,
  'front-right': WHEEL.FRONT_RIGHT,
  'rear-left': WHEEL.REAR_LEFT,
  'rear-right': WHEEL.REAR_RIGHT,
  off: NO_FLAT,
} as const;
const _pivot = { dx: 0, dz: 0 }; // rearPivotShift writes here: no allocation per car per frame
const _onC = { x: 0, z: 0 },
  _onO = { x: 0, z: 0 }; // nearestBetweenSpines writes the nearest points of two cars here
const _tip = { x: 0, z: 0 }; // the point of a car's outline that keptOffDeck tries
const noShore: ShoreDistance = () => Number.POSITIVE_INFINITY; // with no lakes to keep to, a hull goes where it's steered
const _touch = { x: 0, z: 0 }; // where a crash touched, handed to `crash`, which reads it at once: the next crash reuses it
/** `_touch` set to `p` moved `r` along the unit direction (dx, dz): a body's surface out from its spine. */
const touchAt = (p: { x: number; z: number }, dx: number, dz: number, r: number) => {
  _touch.x = p.x + dx * r;
  _touch.z = p.z + dz * r;
  return _touch;
};

// Traffic
const TRAFFIC_LIMIT_MS = [13.9, 11, 8.3] as const; // speed limit (m/s) on a primary road, a secondary one and a street (RoadClass); traffic drives on no other
/** traffic gaining speed faster than this share of its acceleration is pulling away: its pedal is down */
const TRAFFIC_PULL_SHARE = 0.05;
/** traffic slower than this (m/s) is standing: its foot on the brake, the pedal up */
const TRAFFIC_ROLLING_MS = 0.5;
// each driver keeps their own share of the limit, rolled once when the car drives in, so a queue has gaps and a slow
// one holds up those behind it, as on a real road: a little under the limit to a little over it
const TRAFFIC_PACE_MIN = 0.85,
  TRAFFIC_PACE_MAX = 1.1;
const TRAFFIC_ACC_MS2 = 3,
  TRAFFIC_BRAKE_MS2 = 9; // how fast traffic speeds up to the limit and slows for what's ahead
// traffic slowing harder than this shows its brake lights (#304): about where a real driver is on the pedal rather than coasting
const BRAKE_LIGHT_DECEL_MS2 = 2.5;
const LOOK_CAR_M = 11,
  LOOK_CAR_SIDE_M = 1.7; // a car this far ahead, and this close to the line ahead, stops traffic
const LOOK_PLAYER_M = 9,
  LOOK_PLAYER_SIDE_M = 1.8; // the same for you on foot, and for anyone else walking: a pedestrian at a crossing or back from a fall
const WALKER_GAP_M = 3; // a fast traffic car's reach past its stopping distance: its position trails its speed by up to 2 m, so it stops about 1 m short
// you on foot this close (m) to a traffic car's driver's door stop it too, when it is slower than DOOR_STOP_MS (m/s), so
// you can take it (#1763); faster, it drives past
const DOOR_PLAYER_M = 2.5,
  DOOR_STOP_MS = 6,
  DOOR_SIDE_M = 1; // the driver's door: this far to the car's left of its middle (m)
export const DOOR_STAND_M = 1.8; // `go traffic` stands you this far to a traffic car's left of its middle (m): at its door, clear of its body
const STUCK_S = 6,
  GHOST_S = 3; // blocked this long, a traffic car drives through what blocks it for GHOST_S
/**
 * What a car keeps of its speed each second it is in a hedge, fence or wall round a plot or a field, by BoundaryKind:
 * hedge, picket fence, board fence, stone wall, chain-link, a field's stone wall, roundpole fence. Far gentler than another car (0.05) or a house (0.02), and it is never
 * pushed out, so a garden is a shortcut that costs something, not a wall. Coasting through a hedge, a car loses about a
 * quarter of its speed at 90 km/h, 40 % at 50 and two thirds at 30; on the throttle, less.
 */
const BOUNDARY_KEEP_PER_S: Record<BoundaryKind, number> = {
  [BoundaryKind.HEDGE]: 0.4,
  [BoundaryKind.PICKET]: 0.65,
  [BoundaryKind.BOARD]: 0.55,
  [BoundaryKind.WALL]: 0.2,
  [BoundaryKind.MESH]: 0.5,
  [BoundaryKind.FIELD_WALL]: 0.2,
  [BoundaryKind.ROUNDPOLE]: 0.5,
};
const BOUNDARY_KINDS = Object.values(BoundaryKind);
const SPAWN_AWAY_M = 260; // new traffic, and a car parked to replace a sold one, appears at least this far from you
const PARKED_CARS = 58; // parked when the village is built
export const SPAWN_CLEAR_M = 7; // a new car, parked or in traffic, appears at least this far from every other car (#409)
const ABANDONED_FAR_M = 400; // a car you got out of and left is taken away once you are this far from it (#70)
const PARK_AWAY_TRIES = 300; // tries at a far kerbside spot before giving up

type Point = { x: number; z: number };
/**
 * Who drives a car: nobody yet (`parked`), nobody since you got out (`idle`), traffic (`ai`), the police, you,
 * another player (`remote`: their client moves it, net/shared-cars.ts), or a crew (`crew`).
 */
export const CarMode = {
  PARKED: 'parked',
  IDLE: 'idle',
  AI: 'ai',
  POLICE: 'police',
  PLAYER: 'player',
  REMOTE: 'remote',
  /** a crew's car: driven by the game along a way of its own, not traffic's road, nor the police's chase */
  CREW: 'crew',
} as const;
export type CarMode = (typeof CarMode)[keyof typeof CarMode];
/** Whether the game drives a car in this mode: traffic, the police or a crew. A new mode the game drives goes here. */
export const drivenByGame = (mode: CarMode) => mode === CarMode.AI || mode === CarMode.POLICE || mode === CarMode.CREW;
/** A car. `h` is where its nose points and `vh` its line of travel (rad, 0 is north; they differ in a slide), `v` its speed along `vh` (m/s). */
export interface Car extends Point {
  type: CarType;
  /** which model it is (render/vehicle-registry.ts), or null for the drawn stand-in body: its engine's sound (#1415) */
  model: string | null;
  T: VehicleSpec;
  h: number;
  vh: number;
  v: number;
  st: number; // steering and throttle as the car answers them, a little behind the input
  thr: number;
  slip: number; // rad the nose points off the line of travel
  air: number; // m above the ground under it (sim/airtime.ts); 0 on the ground
  vy: number; // vertical speed, m/s, up positive
  airT: number; // s in the air this jump
  drift: number; // the side of a drift (-1 or 1), 0 when not drifting
  charge: number; // s of sliding towards a mini-turbo
  yr: number; // yaw rate (rad/s)
  spin: number; // yaw the nose carries out of a slide (rad/s)
  loose: number; // s left before the rear grips again
  flickDir: number; // the last side steered hard to, the time since (s), and how long it was held (s)
  flickT: number;
  flickHeld: number;
  boost: number; // s of turbo left
  mode: CarMode;
  wet: boolean;
  keeper: Keeper; // whose it is (sim/riding.ts): yours once you've taken it, bought it or parked it with the `car` command
  bought: boolean; // Skroten sold it to you: it stays yours, so pruneAbandoned never takes it away
  lent?: boolean; // the donut challenge's loan: Skroten won't buy it
  saleKr: number; // what Plåt-Pelle asks for it on Skroten's lot; 0 when it isn't for sale
  blocked: number; // traffic: s stuck behind something; then it drives through it as a ghost for `ghost` s
  ghost: number;
  stuck: number; // the police's, in police.ts
  rev: number;
  revSteer: number;
  dmg: number; // damage, and the clock (s) of the last hit (health.ts)
  hitAt: number;
  flat: Wheel | typeof NO_FLAT; // the burst tyre (fotanglar burst one)
  color: string; // the paint (sRGB): one of T.cols, one his lot sells cars in (FRESH_COLOURS), or one he painted: a special or a mix (sim/paint-jobs.ts)
  decal: Decal | null; // his flames, stripes or rally number; only his workshop paints them
  mods: CarMods; // Plåt-Pelle's upgrades (sim/upgrades.ts)
  parts: CarParts; // his parts: rims and the like (sim/car-parts.ts); replaced by a new object when one changes
  limiterOff: boolean; // a tuned EPA-traktor's switch under the wheel is on: it drives as fast as a car
  neonOff: boolean; // its neon is switched off with N (flipNeon in sim/upgrades.ts); fitting new neon switches it on
  bassBoxOff: boolean; // its bass box is switched off by its driver (flipBassBox in sim/parts/bass-box.ts)
  bassBoxStep: number; // its bass box's volume knob, 1 to BASS_BOX_STEPS
  turretYaw: number; // how far its mount's turret is turned from facing straight back (rad; sim/car-mount.ts)
  brk: boolean; // the brake lights (#304): the pedal, or traffic slowing harder than BRAKE_LIGHT_DECEL_MS2; written here, read only by car-lamps.ts
  engineOff: boolean; // a crew's car standing switched off, lamps and engine, while they hang beside it (crews-lab.ts); read only in CarMode.CREW, so a car you just took runs at once
}

/** A new car standing still at (x, z), nose towards h. `color` is the caller's roll from T.cols, so the world's rolls stay in their order. */
export function newCar(
  type: CarType,
  x: number,
  z: number,
  h: number,
  mode: CarMode,
  T: VehicleSpec,
  color: string,
  model: string | null = null,
): Car {
  return {
    type,
    model,
    T,
    x,
    z,
    h,
    vh: h,
    v: 0,
    st: 0,
    thr: 0,
    slip: 0,
    air: 0,
    vy: 0,
    airT: 0,
    drift: 0,
    charge: 0,
    yr: 0,
    spin: 0,
    loose: 0,
    flickDir: 0,
    flickT: 9,
    flickHeld: 0,
    boost: 0,
    mode,
    wet: false,
    keeper: Keeper.VILLAGE,
    bought: false,
    saleKr: 0,
    blocked: 0,
    ghost: 0,
    stuck: 0,
    rev: 0,
    revSteer: 1,
    dmg: 0,
    hitAt: -9,
    flat: NO_FLAT,
    color,
    decal: null,
    mods: noMods(),
    parts: noParts(),
    limiterOff: false,
    neonOff: false,
    bassBoxOff: false,
    bassBoxStep: BASS_BOX_START_STEP,
    turretYaw: 0,
    brk: false,
    engineOff: false,
  };
}
/** Whether someone on foot (dx, dz) from a traffic car facing (fx, fz) stands in its path, close enough that it stops. */
const walkerAhead = (dx: number, dz: number, fx: number, fz: number, c: Car) => {
  const fw = dx * fx + dz * fz,
    // at speed, as far as it needs to stop short of them
    reach = Math.max(
      LOOK_PLAYER_M,
      c.T.lengthM / 2 + PERSON_RADIUS_M + WALKER_GAP_M + (c.v * c.v) / (2 * TRAFFIC_BRAKE_MS2),
    );
  return fw > 0 && fw < reach && Math.abs(-dx * fz + dz * fx) < LOOK_PLAYER_SIDE_M;
};
/** Where a car or a walker is on the street network: road ri, from vertex a towards a + dir. */
export interface OnRoad {
  ri: number;
  a: number;
  dir: number;
}
/** Whether driving `road` from vertex to vertex + dir goes against its one-way. */
const againstOneWay = (road: Pick<RoadLine, 'ow'>, dir: number) => road.ow !== undefined && dir !== road.ow;
/** A car in the traffic, `t` metres along its segment; `first` until its first frame, which puts it on the road at once. */
export interface TrafficCar extends Car, OnRoad {
  t: number;
  first: boolean;
  pace: number; // the share of the speed limit its driver keeps, TRAFFIC_PACE_MIN to TRAFFIC_PACE_MAX; 1 without `paceRnd`
}

/**
 * What the cars read from the rest of the game. The getters are read when used, so main.ts can declare those later.
 * The callbacks are function properties, not methods: the Fleet calls them detached, without `this`.
 */
export interface FleetDeps {
  roads: Pick<RoadNetwork, 'lines' | 'junctions' | 'driveable' | 'nearestRoad' | 'forEachSegmentNear' | 'segmentsAt'>;
  onTrack?: (x: number, z: number) => boolean; // on the raceway's dirt (src/world/race-track.ts); absent in tests
  groundAt?: (x: number, z: number) => number; // the ground a car stands on, for airtime; absent in tests, where cars never leave it
  canLaunch?: (x: number, z: number) => boolean; // a take-off lip (src/world/race-track.ts launchAt)
  /** keeps a car just moved from (x0, z0), `above` m over the ground there, off a jetty it can't climb (Decks.keepOff): true when it did */
  offDeck?: (o: Point, x0: number, z0: number, above: number) => boolean;
  buildings: Pick<BuildingIndex, 'collide'>;
  water: Pick<Water, 'inWater'>;
  shoreDistance?: ShoreDistance; // metres to a lake's waterline, positive on the water (WaterBodies.lakeShoreDistance): what keeps a vehicle that floats on its lake; absent where none does
  bounds: WorldBounds; // the world's [x0, z0, x1, z1] (m)
  rnd: () => number; // the game's seeded stream, so the rolls stay in the order they were
  paceRnd?: () => number; // traffic drivers' own stream for their pace, so rolling it shifts none of `rnd`'s rolls; absent in tests, where every driver keeps the limit
  pick: <T>(a: readonly T[]) => T;
  addCar: (
    type: CarType,
    x: number,
    z: number,
    h: number,
    mode: CarMode,
    model?: string | null,
    colour?: string,
  ) => Car; // makes a car (of that model, or with null of no model, and of that paint, if given), gives it its meshes and adds it with `add`
  placeCar: (c: Car) => void; // has the car's meshes put where the car is, when the frame is drawn (GameLoop's placeAfterSteps)
  crash: (c: Car, o: Car | null, impact: number, at: Point) => void; // c hit o, or a wall, at `impact` m/s, its body touching at `at`: the damage, and what you hear and feel
  rammed: (c: Car, o: Car) => void; // c hit police car o at speed
  canPark: (x: number, z: number) => boolean; // not on a curb, verge or pavement
  boundariesTouching: (x: number, z: number, r: number) => number; // the hedges, fences and walls round the plots and along the fields a circle there touches, as bits: 1 << BoundaryKind
  readonly player: Point;
  /** whether you ride something (game.ride), not on foot */
  readonly riding: boolean;
  /** whether you drive a car (game.inCar): the car is in `cars`, so traffic sees it there. On a horse traffic stops for you, as on foot */
  readonly inCar: boolean;
  /** what to say while you ride: out of the car, or off the horse (Actions.offFirst) */
  offFirst(): string;
  /** the pedestrians, whom traffic stops for as it does for you on foot; one knocked over (down) lies in the ragdolls' hands. Absent, traffic stops for nobody else */
  readonly walkers?: readonly (Point & { down?: boolean })[];
}

/** A car on Skroten's lot: where it stands, nose towards h, its model and paint, and its price (kr). */
export interface CarForSale extends Point {
  type: CarType;
  h: number;
  model: string;
  colour: string;
  kr: number;
}

/** The dev console's `flat <wheel|off>`: bursts a tyre of the car you drive, or mends it, to try the pull and Plåt-Pelle's tyre without fotanglar. */
export function registerFlatTyreCommand(commands: Pick<Commands, 'register'>, car: () => Car | null): void {
  commands.register(
    'flat',
    command({
      help: 'burst a tyre of the car you drive, or mend it with off',
      examples: ['flat front-right', 'flat off'],
      args: [choice('wheel', Object.keys(FLAT_NAMES) as (keyof typeof FLAT_NAMES)[])],
      run: ({ wheel }) => {
        const c = car();
        if (!c) return 'Get in a car first.';
        c.flat = FLAT_NAMES[wheel];
        return c.flat === NO_FLAT ? 'Tyres whole.' : `Flat tyre: ${wheel}.`;
      },
    }),
  );
}

/** Every car in the village: parked, in traffic, the police's and yours. */
export class Fleet {
  readonly cars: Car[] = [];
  private readonly g: FleetDeps;
  // cars whose sale parks no new one: the car command's and another player's, which were never the village's, and traffic you
  // took, which replaceTaken already replaced
  private readonly noReplacement = new WeakSet<Car>();
  /** the car command's cars, which the next one on the same spot takes the place of while nobody has got in (dropCommandCarAt) */
  private readonly commandParked = new WeakSet<Car>();
  private readonly collideBuildings = (o: Point, r: number) => this.g.buildings.collide(o, r); // once, not a bind per car per frame

  constructor(g: FleetDeps) {
    this.g = g;
  }

  /**
   * car [model] [paint]: parks a car next to you, already yours, so getting in gives no star: for trying out Skroten, the models and
   * the paints. They come in either order, and one left out is rolled. `models` maps each model's id to its type; `paints` each paint's name to its colours
   * (skroten.ts paintsByName); `facing` is the way the car points; `carName` names it in the reply. With `drop`, which
   * takes a car out of the game, a car the command parked before and that still stands where the new one parks goes, so
   * a mode run twice (witness) parks no car inside another, and `car` again swaps the car beside you.
   */
  registerCommands(
    commands: Pick<Commands, 'register'>,
    models: ReadonlyMap<string, CarType>,
    paints: ReadonlyMap<string, readonly string[]>,
    facing: () => number,
    carName: (c: Car) => string,
    roll: Rnd, // the command's own stream, made in main.ts: the shared `rnd()` repeats the same first rolls on every load (#908)
    drop?: (c: Car) => void,
  ) {
    const pick = <T>(a: readonly T[]) => a[Math.floor(roll() * a.length)]!;
    const ids = [...models.keys()],
      names = [...paints.keys()];
    commands.register(
      'car',
      command({
        help: 'park a car next to you',
        details:
          'Give the model and paint in either order, or one, or neither: what is left out is randomized. It is yours, unless you add ' +
          `${SOMEONES_CAR}: then taking it is a theft, for whoever sees it.`,
        examples: [
          'car',
          'car volvo240',
          'car guldmetallic',
          'car volvo240 guldmetallic',
          `car volvo240 ${SOMEONES_CAR}`,
        ],
        args: [
          optional(described(choice('model', ids), 'traktor is a car type, which picks its model')),
          optional(choice('paint', names)), // no paint shares a model's name (a test checks), so one word is whichever it names
          optional(choice('owner', [SOMEONES_CAR])),
        ],
        run: ({ model, paint, owner }) => {
          if (this.g.riding) return this.g.offFirst();
          const choices = paint === undefined ? undefined : paints.get(paint)!;
          // a model of a type that is itself on the list (jd6820, of traktor) isn't rolled too, or that type comes up twice as often
          const rolled = (i: string) => i === models.get(i) || !models.has(models.get(i)!);
          const id = model ?? pick(ids.filter(rolled)),
            type = models.get(id)!, // choice() only gives back a name from the list
            own = specFor(type).cols, // of a name several paints share, the car's own if it comes in one
            colour = choices
              ? (choices.find(p => own.includes(p)) ?? pick(choices))
              : pick(newCarPaints(specFor(type))); // no paint given: rolled here, not by addCar from the shared stream
          const o = { x: this.g.player.x + CAR_BY_YOU_M, z: this.g.player.z };
          this.g.buildings.collide(o, PARK_CLEAR_M);
          if (drop) this.dropCommandCarAt(o, drop);
          const c = this.g.addCar(type, o.x, o.z, facing(), CarMode.PARKED, id === type ? undefined : id, colour); // a type picks one of its models
          c.keeper = owner === undefined ? Keeper.PLAYER : Keeper.VILLAGE;
          this.noReplacement.add(c);
          this.commandParked.add(c);
          return (
            'Parked ' +
            (c.keeper === Keeper.PLAYER ? 'a ' : "someone's ") +
            carName(c) +
            (paint ? ' in ' + paint : '') +
            ' next to you.'
          );
        },
      }),
    );
  }

  /**
   * Takes away, through `drop`, the car command's cars that nobody has got into and that stand within CAR_SPOT_M of `o` now.
   * Getting in ends PARKED for good (out again, a car is IDLE), so a car someone drove is kept wherever it is left.
   */
  private dropCommandCarAt(o: Point, drop: (c: Car) => void) {
    // backwards, so a removal doesn't shift the cars still to come
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const c = this.cars[i];
      if (this.commandParked.has(c) && c.mode === CarMode.PARKED && Math.hypot(c.x - o.x, c.z - o.z) <= CAR_SPOT_M)
        drop(c);
    }
  }

  /** Parks Skroten's cars for sale on its lot, at their asking price. Selling one back to Skroten parks no new car in the village. */
  parkForSale(lot: readonly CarForSale[]) {
    for (const s of lot) {
      const c = this.g.addCar(
        s.type,
        s.x,
        s.z,
        s.h,
        CarMode.PARKED,
        s.model === s.type ? undefined : s.model,
        s.colour,
      ); // the tractor's model is its type, which picks its model
      c.saleKr = s.kr;
      this.noReplacement.add(c);
    }
  }

  /**
   * Puts a new car in the village. With `replaceWhenGone: false` its sale, or the far-car prune, parks no new one: for a car
   * that was never the village's, such as one made for another player (multiplayer), which is made again when they
   * drive it, so a replacement each time would grow the village.
   */
  add<C extends Car>(c: C, { replaceWhenGone = true }: { replaceWhenGone?: boolean } = {}): C {
    this.cars.push(c);
    if (!replaceWhenGone) this.noReplacement.add(c);
    return c;
  }
  /** Whether, from now on, selling `c`, or the far-car prune taking it, parks a new car in its place. */
  replaceWhenGone(c: Car, replaces: boolean) {
    if (replaces) this.noReplacement.delete(c);
    else this.noReplacement.add(c);
  }
  /** Whether selling `c`, or the far-car prune taking it, parks a new car in its place. */
  replaces(c: Car) {
    return !this.noReplacement.has(c);
  }
  remove(c: Car) {
    const i = this.cars.indexOf(c);
    if (i >= 0) this.cars.splice(i, 1);
  }

  /**
   * Takes away the cars nobody drives and that are far from `from`: the ones you stole and left, and parked ones you moved, so the
   * list the car loops walk doesn't grow all session (#70). Not `keep` (the car you last got out of, still where you left it), nor
   * one on Skroten's lot, nor one you bought there. `drop` takes each out of the game; it is where the meshes go. A car taken away is
   * replaced as a sale is, so the village keeps its parked cars. `spare` keeps a car it says yes to: in a room, the village's
   * own cars, which the others have a word on (#1404).
   */
  pruneAbandoned(from: Point, keep: Car | null, drop: (c: Car) => void, spare: (c: Car) => boolean = () => false) {
    // backwards, so the removals (and the replacements added at the end) don't shift the cars still to come
    for (let i = this.cars.length - 1; i >= 0; i--) {
      const o = this.cars[i];
      if (
        o.mode !== CarMode.IDLE ||
        o === keep ||
        o.saleKr ||
        o.bought ||
        Math.hypot(o.x - from.x, o.z - from.z) <= ABANDONED_FAR_M ||
        spare(o)
      )
        continue;
      drop(o);
      this.replaceSold(o, from);
    }
  }

  civType(): CarType {
    const r = this.g.rnd();
    return r < 0.45 ? 'volvo' : r < 0.75 ? 'saab' : r < 0.9 ? 'epa' : 'traktor';
  }
  // parked cars along streets and driveways
  parkCars() {
    let count = 0;
    for (let tries = 0; tries < 900 && count < PARKED_CARS; tries++) if (this.parkOne(null)) count++;
  }
  /**
   * Replaces `sold` with a car parked on a street at least SPAWN_AWAY_M from `farFrom`, out of sight, so Skroten's sales don't empty
   * the village. A car the car command made gets none, nor does traffic you took (see replaceTaken).
   */
  replaceSold(sold: Car, farFrom: Point): Car | null {
    if (this.noReplacement.has(sold)) return null;
    for (let tries = 0; tries < PARK_AWAY_TRIES; tries++) {
      const c = this.parkOne(farFrom);
      if (c) return c;
    }
    return null;
  }
  // no car within SPAWN_CLEAR_M of (x, z), so a new one there doesn't stand inside it
  isClear(x: number, z: number) {
    return !this.cars.some(c => Math.hypot(c.x - x, c.z - z) < SPAWN_CLEAR_M);
  }
  // a car at (x, z) reaches onto the asphalt of a road other than `own`: the kerb offset only clears the road a car was placed along, not one crossing it, which a car parked along its street meets end-on
  private onOtherRoad(x: number, z: number, own: RoadLine) {
    let on = false;
    this.g.roads.forEachSegmentNear(x, z, WIDEST_ROAD_M / 2 + PARK_HALF_LENGTH_M, (ax, az, bx, bz, ri) => {
      const road = this.g.roads.lines[ri];
      if (road !== own && segmentDistance(x, z, ax, az, bx, bz) < ROAD_W[road.c] / 2 + PARK_HALF_LENGTH_M) on = true;
    });
    return on;
  }
  // one try at a kerbside spot, the car parked there or null; with farFrom, only one at least SPAWN_AWAY_M from it
  private parkOne(farFrom: Point | null): Car | null {
    const {
      rnd,
      pick,
      roads: { lines: R },
      buildings,
      water,
      bounds,
      canPark,
    } = this.g;
    const r = pick(R);
    if ((r.c !== 2 && r.c !== 3) || r.laid) return null; // not on the square: along its edge is the quay
    const i = 1 + Math.floor(rnd() * (r.p.length - 1)),
      a = r.p[i - 1],
      b = r.p[i],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (L < 6) return null;
    const t = rnd(),
      dx = (b[0] - a[0]) / L,
      dz = (b[1] - a[1]) / L,
      side = rnd() < 0.5 ? 1 : -1,
      off = (ROAD_W[r.c] / 2 + 1.35) * side;
    const o = { x: a[0] + (b[0] - a[0]) * t - dz * off, z: a[1] + (b[1] - a[1]) * t + dx * off };
    if (!insideBounds(bounds, o.x, o.z, 20)) return null;
    const ox = o.x,
      oz = o.z;
    if (buildings.collide(o, PARK_CLEAR_M) || water.inWater(ox, oz) || !canPark(ox, oz)) return null;
    if (farFrom && Math.hypot(ox - farFrom.x, oz - farFrom.z) < SPAWN_AWAY_M) return null;
    if (!this.isClear(ox, oz) || this.onOtherRoad(ox, oz, r)) return null;
    return this.g.addCar(this.civType(), ox, oz, Math.atan2(dx, -dz) + (side < 0 ? Math.PI : 0), CarMode.PARKED);
  }
  // traffic that follows the street network, or walkers on their own `graph`: only traffic keeps to one-way roads (#851)
  advance(c: OnRoad, graph?: Map<string, number[]>) {
    const {
      rnd,
      pick,
      roads: { lines: R, junctions: nodes },
    } = this.g;
    const b = c.a + c.dir,
      l = (graph || nodes).get(nodeKey(R[c.ri].p[b])) || [],
      opts: OnRoad[] = [];
    let straight: OnRoad | null = null;
    for (let i = 0; i < l.length; i += 2) {
      const ri = l[i],
        vi = l[i + 1],
        len = R[ri].p.length;
      for (const dir of [1, -1]) {
        if (dir > 0 ? vi >= len - 1 : vi <= 0) continue;
        if (ri === c.ri && vi === b && dir === -c.dir) continue;
        if (!graph && againstOneWay(R[ri], dir)) continue;
        const o = { ri, a: vi, dir };
        opts.push(o);
        // straight on is the car's own road in its own direction: from the same vertex, or else from the
        // other end of a ring where it closes, as vertex b has no road ahead there (#851)
        if (ri === c.ri && dir === c.dir && (vi === b || !straight)) straight = o;
      }
    }
    // A dead end turns the car back, even onto a one-way it may not drive against: a last resort the
    // current data never reaches, as every one-way has a legal way on at both ends.
    const o = straight && rnd() < 0.65 ? straight : opts.length ? pick(opts) : { ri: c.ri, a: b, dir: -c.dir };
    c.ri = o.ri;
    c.a = o.a;
    c.dir = o.dir;
  }
  /** You took `taken` from traffic: a new car drives in out of sight of `farFrom`, so selling `taken` later parks none. */
  replaceTaken(taken: Car, farFrom: Point) {
    if (this.spawnTraffic(farFrom)) this.noReplacement.add(taken); // with no room for traffic, selling it parks one instead
  }
  spawnTraffic(farFrom: Point | null) {
    const {
      rnd,
      pick,
      roads: { lines: R, driveable },
    } = this.g;
    for (let t = 0; t < 40; t++) {
      const ri = pick(driveable),
        r = R[ri],
        dir = r.ow ?? OneWay.FORWARD,
        a = Math.floor(rnd() * (r.p.length - 1)) + (dir === OneWay.BACKWARD ? 1 : 0), // never the vertex the road ends at
        p = r.p[a];
      if (farFrom && Math.hypot(p[0] - farFrom.x, p[1] - farFrom.z) < SPAWN_AWAY_M) continue;
      if (!this.isClear(p[0], p[1])) continue;
      const type = rnd() < 0.5 ? 'volvo' : rnd() < 0.7 ? 'saab' : 'epa';
      const { paceRnd } = this.g,
        pace = paceRnd ? TRAFFIC_PACE_MIN + paceRnd() * (TRAFFIC_PACE_MAX - TRAFFIC_PACE_MIN) : 1;
      return Object.assign(this.g.addCar(type, p[0], p[1], 0, CarMode.AI), { ri, a, dir, t: 0, first: true, pace });
    }
  }
  /**
   * For `go traffic` (dev): stops the traffic car nearest `p` where it is, and gives the spot by its driver's door, where
   * it waits for you (#1763); null with no traffic, or only wrecks.
   */
  stopNearestTraffic(p: Point): Point | null {
    let best: Car | null = null,
      bd = Infinity;
    for (const c of this.cars) {
      if (c.mode !== CarMode.AI || wrecked(c)) continue;
      const d = Math.hypot(c.x - p.x, c.z - p.z);
      if (d < bd) {
        bd = d;
        best = c;
      }
    }
    if (!best) return null;
    best.v = 0;
    // its left: (-cos h, -sin h)
    return { x: best.x - Math.cos(best.h) * DOOR_STAND_M, z: best.z - Math.sin(best.h) * DOOR_STAND_M };
  }

  /** Whether (x, z) is on a road traffic drives, within half its width of its centre line. */
  private onCarriageway(x: number, z: number) {
    const { roads } = this.g;
    const list = roads.segmentsAt(x, z); // a plain loop: a visitor would be a new closure every frame
    if (list)
      for (let i = 0; i < list.length; i += 5) {
        const r = roads.lines[list[i + 4]!]!;
        if (
          r.c <= RoadClass.STREET &&
          segmentDistance(x, z, list[i]!, list[i + 1]!, list[i + 2]!, list[i + 3]!) < ROAD_W[r.c] / 2
        )
          return true;
      }
    return false;
  }

  updateTraffic(c: TrafficCar, dt: number) {
    const {
        roads: { lines: R },
      } = this.g,
      cars = this.cars;
    const r = R[c.ri];
    let A = r.p[c.a],
      B = r.p[c.a + c.dir],
      L = Math.max(0.01, Math.hypot(B[0] - A[0], B[1] - A[1]));
    const fx = Math.sin(c.h),
      fz = -Math.cos(c.h);
    let blocked = false,
      follow = Infinity; // the speed (m/s) of the slowest car driving on ahead, which this one keeps to rather than stopping for
    if (c.ghost > 0) c.ghost -= dt;
    else {
      for (const o of cars) {
        if (o === c) continue;
        const dx = o.x - c.x,
          dz = o.z - c.z,
          fw = dx * fx + dz * fz;
        if (fw > 0 && fw < LOOK_CAR_M && Math.abs(-dx * fz + dz * fx) < LOOK_CAR_SIDE_M) {
          // drivers keep different paces, so a faster one catches up a slower one: it follows it, and only what stands
          // or comes the other way stops it, and so can make it a ghost after STUCK_S
          const oh = o.mode === CarMode.AI ? o.h : o.vh, // traffic steers by h alone; any other car moves along vh
            away = o.v * (Math.sin(oh) * fx - Math.cos(oh) * fz);
          if (away > TRAFFIC_ROLLING_MS) follow = Math.min(follow, away);
          else {
            blocked = true;
            break;
          }
        }
      }
      if (!blocked && !this.g.inCar) {
        const { player } = this.g, // getters: read only when this car can see the player
          dx = player.x - c.x,
          dz = player.z - c.z;
        if (walkerAhead(dx, dz, fx, fz, c) && this.onCarriageway(player.x, player.z)) blocked = true;
        // at its driver's door, on its left: (fz, -fx)
        else if (c.v < DOOR_STOP_MS && Math.hypot(dx - fz * DOOR_SIDE_M, dz + fx * DOOR_SIDE_M) < DOOR_PLAYER_M)
          blocked = true;
      }
      // anyone walking in its lane (on the carriageway: at a bend the far pavement is straight ahead too): it waits for them rather than push them along in front of it
      if (!blocked && this.g.walkers)
        for (const n of this.g.walkers)
          if (!n.down && walkerAhead(n.x - c.x, n.z - c.z, fx, fz, c) && this.onCarriageway(n.x, n.z)) {
            blocked = true;
            break;
          }
    }
    c.blocked = blocked ? c.blocked + dt : 0;
    if (c.blocked > STUCK_S) {
      c.ghost = GHOST_S;
      c.blocked = 0;
    }
    const target =
      blocked || wrecked(c)
        ? 0
        : Math.min(
            c.T.max * topSpeedShare(c.dmg) * flatTop(c),
            TRAFFIC_LIMIT_MS[R[c.ri].c as 0 | 1 | 2] * c.pace,
            follow,
          );
    const v0 = c.v;
    c.v += clamp(target - c.v, -TRAFFIC_BRAKE_MS2 * dt, TRAFFIC_ACC_MS2 * dt);
    // slowing hard, or standing with a foot on the brake behind what holds it up, so a queue shows a row of red
    c.brk = (dt > 0 && (v0 - c.v) / dt > BRAKE_LIGHT_DECEL_MS2) || (target === 0 && c.v < TRAFFIC_ROLLING_MS);
    // the pedal as its engine is heard (#1181): down as it pulls away, holding its speed and slowing gently (for a
    // corner, a car ahead), lifted only as it brakes. How hard the engine works on it, a pull or a cruise, the engine's
    // sound works out from the speed, as for the car you drive (followLoad in sim/sounds/revs.ts)
    const pull = dt > 0 ? (c.v - v0) / (TRAFFIC_ACC_MS2 * dt) : 0;
    c.thr = pull > TRAFFIC_PULL_SHARE || (c.v > TRAFFIC_ROLLING_MS && !c.brk) ? 1 : 0;
    c.t += c.v * dt;
    for (let g = 0; c.t >= L && g < 8; g++) {
      c.t -= L;
      this.advance(c);
      const q = R[c.ri];
      A = q.p[c.a];
      B = q.p[c.a + c.dir];
      L = Math.max(0.01, Math.hypot(B[0] - A[0], B[1] - A[1]));
    }
    const dx = (B[0] - A[0]) / L,
      dz = (B[1] - A[1]) / L,
      off = R[c.ri].c === 2 ? 1.4 : 2;
    const tx = A[0] + dx * c.t - dz * off,
      tz = A[1] + dz * c.t + dx * off,
      k = c.first ? 1 : Math.min(1, dt * 7);
    c.x += (tx - c.x) * k;
    c.z += (tz - c.z) * k;
    c.h = c.first ? Math.atan2(dx, -dz) : c.h + wrap(Math.atan2(dx, -dz) - c.h) * Math.min(1, dt * 5);
    c.first = false;
    this.g.placeCar(c);
  }
  // shared driving model for the player and the police; only the player passes canDrift
  /**
   * On a two-wheeler Space slides rather than brakes (#299): held with the steering at drift speed it starts a slide,
   * and holding it keeps one going. A tap, or Space held without steering, pops a hop instead (render/bike-rider.ts), and
   * S brakes. A car gets Space as held: the player's, on rapier-drive.ts, slides with it at speed with the wheel turned,
   * and otherwise brakes softly on its rear wheels, while S is its foot brake (#2866); drive(), which the car falls back
   * on without Rapier, still brakes with it. Returns the `brake` to drive with.
   */
  spaceBrakes(c: Car, held: boolean, steer: number) {
    if (!c.T.twoWheel) return held;
    return held && (c.drift !== 0 || startsDrift(c, steer));
  }
  /**
   * Keeps a car just driven from (x0, z0), heading h0, over ground at g0, off a jetty's side: its middle, and the
   * corners and midpoints of both flanks, so they don't move in under the planks; a point already under them (a car that
   * drove off and landed beside them) is let go. All step up by where the car's wheels are, so a car on the deck is never
   * held. True when stopped.
   */
  private keptOffDeck(c: Car, x0: number, z0: number, h0: number, g0: number) {
    const { offDeck, groundAt } = this.g;
    if (!offDeck) return false;
    let held = offDeck(c, x0, z0, c.air);
    const halfW = bodyRadius(c);
    for (let end = -1; end <= 1; end++)
      for (let side = -1; side <= 1; side += 2) {
        const reach = spineAhead(c) + (end * c.T.lengthM) / 2,
          out = side * halfW,
          wasX = x0 + Math.sin(h0) * reach + Math.cos(h0) * out,
          wasZ = z0 - Math.cos(h0) * reach + Math.sin(h0) * out,
          x = c.x + Math.sin(c.h) * reach + Math.cos(c.h) * out,
          z = c.z - Math.cos(c.h) * reach + Math.sin(c.h) * out,
          above = g0 + c.air - (groundAt?.(wasX, wasZ) ?? 0);
        _tip.x = wasX;
        _tip.z = wasZ;
        if (offDeck(_tip, wasX, wasZ, above)) continue; // under them already
        _tip.x = x;
        _tip.z = z;
        if (!offDeck(_tip, wasX, wasZ, above)) continue;
        c.x += _tip.x - x;
        c.z += _tip.z - z;
        held = true;
      }
    return held;
  }

  /**
   * One step of the shared driving model, for the player, the police and traffic: the type's own way of moving
   * (`locomotion`: on the ground, or on water), then what every vehicle runs into, whichever way it moves.
   */
  drive(c: Car, thr: number, steer: number, brake: boolean, dt: number, canDrift = false) {
    if (c.T.locomotion === Locomotion.WATER) this.moveOnWater(c, thr, steer, brake, dt);
    else this.moveOnGround(c, thr, steer, brake, dt, canDrift);
    this.contacts(c, dt);
  }

  /**
   * Moves a vehicle that floats (sim/water-drive.ts): it answers the controls as late as a car does, keeps to the lake,
   * and is never wet the way a car in the lake is, wading on the bed. Run up onto the bank, it is stranded there: its jet
   * neither pushes nor steers, and only handing it back at its gateway floats it again.
   */
  private moveOnWater(c: Car, thr: number, steer: number, brake: boolean, dt: number) {
    const shore = this.g.shoreDistance ?? noShore;
    // the engine is dead, at once, or its jet sucks air: it only glides to a stop
    if (wrecked(c)) thr = c.thr = 0;
    else if (isAground(c, shore)) thr = 0;
    c.thr = Math.abs(thr - c.thr) < 0.02 ? thr : approach(c.thr, thr, c.T.handling.throttleResponseS, dt);
    c.st = approach(c.st, clamp(steer, -1, 1), steerResponseOf(c), dt);
    c.wet = false;
    c.air = c.vy = c.drift = c.boost = c.loose = 0;
    c.brk = brake || (thr < 0 && c.v > 0.5);
    const lx = c.x,
      lz = c.z,
      h0 = c.h,
      // damage takes top speed off, as for a car; a wreck's share is 0, which the drag divides by, and it has no thrust
      top = topSpeedOf(c) * (topSpeedShare(c.dmg) || 1);
    stepOnWater(c, c.thr, c.st, brake, dt, top, accelOf(c), shore);
    clampInside(this.g.bounds, c, 4);
    if (this.keptOffDeck(c, lx, lz, h0, this.g.groundAt?.(lx, lz) ?? 0)) c.v *= 0.02 ** dt; // a jetty's side is a wall to a hull too
  }

  /** Moves a car on wheels: the throttle and brake, the road's and the surface's limits, hills, drifts, airtime and the jetties' sides. */
  private moveOnGround(c: Car, thr: number, steer: number, brake: boolean, dt: number, canDrift: boolean) {
    const { roads, water, bounds } = this.g,
      v0 = c.v;
    c.thr = thr = Math.abs(thr - c.thr) < 0.02 ? thr : approach(c.thr, thr, c.T.handling.throttleResponseS, dt);
    const pull = flatPull(c); // a flat tyre drags the car towards its side
    c.st = approach(c.st, clamp(steer + pull, -1, 1), steerResponseOf(c), dt); // weight: speed and heading answer a little late
    if (wrecked(c)) {
      thr = c.thr = 0;
      c.boost = 0;
    } // the engine is dead: it only rolls to a stop
    const acc = accelOf(c),
      top = topSpeedOf(c); // with Plåt-Pelle's engine tune
    const road = roads.nearestRoad(c.x, c.z).d < ON_ROAD_M;
    const dirt = !road && (this.g.onTrack?.(c.x, c.z) ?? false);
    c.wet = water.inWater(c.x, c.z);
    if (c.drift) {
      if (!brake || c.v < DRIVING.DRIFT_KEEP_V || c.wet) {
        const boostS = c.charge > TURBO_AT[1] ? TURBO_S[1] : c.charge > TURBO_AT[0] ? TURBO_S[0] : 0;
        if (!brake && boostS > 0) c.boost = boostS;
        c.drift = 0;
        c.loose = DRIVING.RECOVER_S;
        c.spin = c.yr;
      }
    } else if (canDrift && brake && startsDrift(c, steer)) {
      c.drift = Math.sign(steer);
      c.charge = 0;
    }
    if (canDrift) {
      c.flickT += dt;
      if (Math.abs(steer) > 0.5) {
        const d = Math.sign(steer); // throwing the weight left-right-left breaks the rear loose a little more each time
        if (
          d !== c.flickDir &&
          c.flickT < DRIVING.FLICK_S &&
          c.flickHeld >= DRIVING.FLICK_LOAD_S &&
          c.v > DRIVING.DRIFT_MIN_V &&
          slides(c.T) &&
          !c.drift &&
          !c.wet
        ) {
          c.loose = Math.min(DRIVING.RECOVER_S, c.loose + DRIVING.FLICK_LOOSE);
          c.spin = d * (Math.abs(c.yr) + (DRIVING.FLICK_SPIN * c.loose) / DRIVING.RECOVER_S);
        }
        c.flickHeld = d === c.flickDir && c.flickT < DRIVING.FLICK_S ? c.flickHeld + dt : 0;
        c.flickDir = d;
        c.flickT = 0;
      }
    }
    if (c.drift) {
      c.v += ((thr > 0 ? acc * DRIVING.DRIFT_THR * thr : 0) - DRIVING.DRIFT_DRAG) * dt;
      if (Math.abs(c.slip) > 0.25) c.charge += dt;
    } else if (brake) c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), DRIVING.BRAKE_MS2 * brakeShare(c.parts) * dt);
    else if (c.loose > 0 && Math.abs(c.slip) > 0.1 && c.v > DRIVING.DRIFT_KEEP_V)
      c.v += ((thr > 0 ? acc * DRIVING.DRIFT_THR * thr : 0) - DRIVING.DRIFT_DRAG) * dt; // still scrubbing sideways, or tapping Space would beat holding it
    else if (thr > 0) c.v += (c.v < 0 ? DRIVING.COUNTER_MS2 : acc * (1 - (0.6 * Math.max(0, c.v)) / top)) * thr * dt;
    else if (thr < 0) c.v += (c.v > 0.5 ? DRIVING.COUNTER_MS2 : acc * 0.6) * thr * dt;
    else
      c.v -= Math.sign(c.v) * Math.min(Math.abs(c.v), (road ? DRIVING.ROLL_DRAG_MS2 : DRIVING.ROLL_DRAG_OFF_MS2) * dt);
    if (c.boost > 0) {
      c.boost -= dt;
      if (c.wet) c.boost = 0;
    } // water puts the turbo out
    const max =
      (c.wet ? WATER_TOP_MS : top * (road ? 1 : dirt ? c.T.off + (1 - c.T.off) * DRIVING.DIRT_SHARE : c.T.off)) *
      (c.boost > 0 ? DRIVING.TURBO_TOP : 1) *
      topSpeedShare(c.dmg) *
      flatTop(c);
    if (c.boost > 0 && c.v < max) c.v = Math.min(max, c.v + DRIVING.TURBO_ACC * dt); // only up to the limit, so it never works against the fade and the brake below
    // on a road, speed over the car's own limit (top speed, times the turbo while it lasts) fades out and the throttle adds nothing
    // to it; below that, a lower limit from damage or a flat tyre, off the road (grass, dirt) and in water brake the car hard, as the surface would
    const roadTop = top * (c.boost > 0 ? DRIVING.TURBO_TOP : 1);
    if (road && !c.wet && c.v > roadTop)
      c.v = Math.max(roadTop, Math.min(c.v, v0) - Math.max(0, v0 - roadTop) * Math.min(1, DRIVING.OVERSPEED_DRAG * dt));
    if (c.v > max && (!road || c.wet || max < roadTop)) c.v = Math.max(max, c.v - DRIVING.LIMIT_BRAKE_MS2 * dt);
    // a hill: downhill adds to the speed, past the flat-ground limit, which fades it out again above; uphill takes it off
    if (this.g.groundAt && c.air <= 0 && !c.wet) {
      const { groundAt } = this.g,
        probe = DRIVING.SLOPE_PROBE_M,
        grade = (groundAt(c.x + Math.sin(c.vh) * probe, c.z - Math.cos(c.vh) * probe) - groundAt(c.x, c.z)) / probe,
        pull = DRIVING.SLOPE_MS2 * clamp(grade, -DRIVING.SLOPE_MAX, DRIVING.SLOPE_MAX);
      // a car standing on the brake or coasting to a halt stays put unless the hill beats the brake or the rolling drag
      const held =
        Math.abs(c.v) < 0.05 &&
        (brake || thr === 0) &&
        Math.abs(pull) <=
          (brake ? DRIVING.BRAKE_MS2 * brakeShare(c.parts) : road ? DRIVING.ROLL_DRAG_MS2 : DRIVING.ROLL_DRAG_OFF_MS2);
      if (!held) c.v -= pull * dt;
    }
    if (c.v < -REVERSE_TOP_MS) c.v = -REVERSE_TOP_MS;
    // what the driver asks for: the brake, or reverse throttle while still rolling forwards (as the counter-throttle above);
    // not the slowing itself, which off-road drag, water and the speed cap do with no foot on the pedal
    c.brk = brake || (thr < 0 && v0 > 0.5);
    const s = c.drift ? c.drift * (0.6 + 0.4 * c.st * c.drift) : c.st; // in a drift the nose always swings the drift's way; steering tightens or widens it
    c.yr = yawRate(c.v, s, c.T.handling.wheelbaseM) * (c.drift ? (c.T.drift?.yaw ?? DRIVING.DRIFT_YAW) : 1); // rad/s
    // the player's car only (canDrift): a police chase never brakes for a turn, so capped it would circle wide. A drift keeps its own slide
    if (canDrift && !c.drift) c.yr = limitYawRate(c.yr, c.v, latMaxMs2(c));
    const maxYaw = c.T.handling.maxYawRadS; // a type's own ceiling, at any speed and for anyone at the wheel
    if (maxYaw) c.yr = clamp(c.yr, -maxYaw, maxYaw);
    const h0 = c.h;
    if (c.loose > 0) {
      c.loose -= dt;
      c.spin *= Math.exp(-DRIVING.SPIN_DECAY * dt);
    } else c.spin = 0;
    c.h = wrap(c.h + (c.yr * c.spin > 0 ? (Math.abs(c.yr) > Math.abs(c.spin) ? c.yr : c.spin) : c.yr + c.spin) * dt); // steering into the slide doesn't stack on the carried yaw; counter-steer cancels it
    const full =
        DRIVING.GRIP *
        gripShare(c.mods, c.parts) *
        (dirt ? DRIVING.DIRT_GRIP * dirtGripShare(c.parts) : 1) *
        (road ? 1 : offroadGripShare(c.parts)), // sport springs and tyres grip harder
      grip = c.drift
        ? DRIVING.DRIFT_GRIP
        : c.loose > 0
          ? DRIVING.DRIFT_GRIP + (full - DRIVING.DRIFT_GRIP) * (1 - c.loose / DRIVING.RECOVER_S) ** 2
          : full; // rear grip comes back slowly, so the slide carries on
    if (canDrift) {
      const fix = wrap(c.h - c.vh) * Math.min(1, grip * dt),
        k = c.loose > 0 ? DRIVING.CATCH * Math.max(0, -steer * Math.sign(c.slip)) : 0;
      c.h = wrap(c.h - fix * k);
      c.vh = wrap(c.vh + fix * (1 - k)); // counter-steer catches the slide: the car straightens along its line instead of carving on
      const most = c.T.drift?.maxSlipRad ?? DRIVING.DRIFT_MAX_SLIP;
      c.slip = clamp(wrap(c.h - c.vh), -most, most);
      c.vh = wrap(c.h - c.slip);
    } else {
      c.vh = c.h;
      c.slip = 0;
    }
    // airtime (#117 part 3): the ground under the car before it moves, and where it was
    const lx = c.x,
      lz = c.z,
      g0 = this.g.groundAt?.(c.x, c.z) ?? 0;
    if (!c.drift && c.loose <= 0) {
      const p = rearPivotShift(h0, c.h, c.T.handling.rearAxleM, _pivot);
      c.x += p.dx;
      c.z += p.dz;
    } // gripping, the car turns about its rear axle; sliding, the rear swings out instead
    c.x += Math.sin(c.vh) * c.v * dt;
    c.z -= Math.cos(c.vh) * c.v * dt;
    clampInside(bounds, c, 4);
    if (this.keptOffDeck(c, lx, lz, h0, g0)) c.v *= 0.02 ** dt; // in the lake at a jetty's side: held as by a wall, with no crash, as it rolled in at wading speed
    if (this.g.groundAt && this.g.canLaunch) {
      const landedMs = stepAir(c, g0, this.g.groundAt(c.x, c.z), dt, this.g.canLaunch(lx, lz));
      const felt = landedMs * landingShare(c.parts); // long-travel suspension takes some of it
      if (felt > 0 && landingKind(felt) === LandingKind.CRASH) this.g.crash(c, null, felt, c); // it lands on its own wheels: the touch is under the car
    }
  }

  /** What a car runs into after it moved, whichever way it moves: walls, hedges and fences, and the other cars. */
  private contacts(c: Car, dt: number) {
    const { crash, rammed, placeCar } = this.g,
      cars = this.cars;
    const vx = Math.sin(c.vh) * c.v,
      vz = -Math.cos(c.vh) * c.v,
      bx = c.x,
      bz = c.z; // velocity and place before any hit: the push out gives the hit's normal
    if (pushBodyOut(c, this.collideBuildings, _touch)) {
      const nx = c.x - bx,
        nz = c.z - bz,
        L = Math.hypot(nx, nz);
      if (L > 1e-6) crash(c, null, impactSpeed(vx, vz, nx / L, nz / L), _touch); // where the circles that hit the wall were
      c.v *= 0.02 ** dt;
      c.drift = c.loose = c.boost = 0;
    } // a wall ends the slide, and the turbo with it (charged or firing)
    const keep = boundaryKeep(c, this.g.boundariesTouching);
    if (keep < 1) c.v *= keep ** dt; // through, never pushed out: a garden is a shortcut that costs a little
    for (const o of cars) {
      if (o === c) continue;
      const reach = bodyReach(c) + bodyReach(o);
      if (Math.abs(c.x - o.x) > reach || Math.abs(c.z - o.z) > reach) continue;
      nearestBetweenSpines(c, o, _onC, _onO);
      let nx = _onC.x - _onO.x,
        nz = _onC.z - _onO.z,
        d = Math.hypot(nx, nz);
      if (d <= 0.01) {
        nx = c.x - o.x; // the spines cross: apart along the centres, the whole way
        nz = c.z - o.z;
        d = 0;
      }
      const apart = bodyRadius(c) + bodyRadius(o),
        L = Math.hypot(nx, nz);
      if (d < apart && L > 0.01) {
        nx /= L;
        nz /= L;
        const push = apart - d,
          oh = o.mode === CarMode.AI ? o.h : o.vh; // traffic steers by h alone
        if (o.T.toy && !c.T.toy) {
          // a toy is shoved aside whole, and neither takes damage: it weighs two kilos
          o.x -= nx * push;
          o.z -= nz * push;
          pushBodyOut(o, this.collideBuildings);
          placeCar(o);
          continue;
        }
        if (c.T.toy && !o.T.toy) {
          // a toy against a car stops dead and moves it not at all, and harms neither
          c.x += nx * push;
          c.z += nz * push;
          c.v *= 0.02 ** dt;
          continue;
        }
        // before the crash, which can stop c dead or take it from you (thrown off the bike, #1447), and the star is still yours
        if (Math.abs(c.v) > RAM_MS && o.mode === CarMode.POLICE) rammed(c, o);
        crash(
          c,
          o,
          impactSpeed(vx - Math.sin(oh) * o.v, vz + Math.cos(oh) * o.v, nx, nz),
          touchAt(_onC, -nx, -nz, bodyRadius(c)), // the nearest point of c's spine, out to its side towards o
        );
        c.x += nx * push;
        c.z += nz * push;
        // a parked car gives a little; one for sale on Skroten's lot stands like a wall, as nothing would stop it leaving the yard
        if ((o.mode === CarMode.PARKED || o.mode === CarMode.IDLE) && !o.saleKr) {
          o.x -= nx * push * 0.4;
          o.z -= nz * push * 0.4;
          pushBodyOut(o, this.collideBuildings); // or shove by shove it would go through a wall or a fence
          placeCar(o);
        }
        c.v *= 0.05 ** dt;
      }
    }
    placeCar(c);
  }
}

/**
 * What car `c` keeps of its speed each second, from the hedges, fences and walls its body touches: the hardest of them, 1
 * when none. Its body as pushBodyOut measures it, circles along its spine.
 */
export function boundaryKeep(c: CarBody, touching: (x: number, z: number, r: number) => number) {
  const s = spineHalf(c),
    r = bodyRadius(c),
    n = Math.ceil((2 * s) / r),
    fx = Math.sin(c.h),
    fz = -Math.cos(c.h);
  let kinds = 0;
  for (let i = 0; i <= n; i++) {
    const t = spineAhead(c) + (n ? -s + (2 * s * i) / n : 0);
    kinds |= touching(c.x + fx * t, c.z + fz * t, r);
  }
  let keep = 1;
  for (const kind of BOUNDARY_KINDS) if (kinds & (1 << kind)) keep = Math.min(keep, BOUNDARY_KEEP_PER_S[kind]);
  return keep;
}
