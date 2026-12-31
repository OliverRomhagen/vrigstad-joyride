// The cars' numbers in the tunables registry (#217): the driving model (DRIVING in cars.ts), the jumps (AIRTIME in
// airtime.ts), the crash that throws you off a two-wheeler (THROWN in thrown-rider.ts), floating on water (BOATING in water-drive.ts), the steering lock (STEERING in handling.ts), each car type's speed and response (vehicle-spec.ts) and Plåt-Pelle's upgrades (upgrades.ts). The first slice of #217; other areas follow.
// Pure: no DOM, no three.js.
import { DRIVING } from '#game/cars';
import { THROWN } from '#game/thrown-rider';
import { AIRTIME } from './airtime';
import { STEERING } from './handling';
import { PERFORMANCE } from './parts/performance';
import { TUNING } from './parts/tuning';
import type { TunableSpec, Tunables } from './tunables';
import { UPGRADES } from './upgrades';
import { type CarType, NON_TOY_TYPES, specsOfType, tuneResponse, VEHICLE_SPECS } from './vehicle-spec';
import { BOATING } from './water-drive';

/** Adds every car number to the registry. */
export function registerCarTunables(t: Tunables): void {
  t.addFields('driving', DRIVING, {
    DRIFT_MIN_V: { name: 'drift-start-speed', unit: 'm/s', min: 0, max: 30, help: 'the speed a drift can start at' },
    DRIFT_KEEP_V: {
      name: 'drift-keep-speed',
      unit: 'm/s',
      min: 0,
      max: 30,
      help: 'below this speed a drift fizzles out',
    },
    GRIP: { name: 'grip', unit: '1/s', min: 0.5, max: 50, help: 'how fast the line of travel follows the nose' },
    DRIFT_GRIP: {
      name: 'drift-grip',
      unit: '1/s',
      min: 0.1,
      max: 20,
      help: 'the same, in a drift, on drive(); the car you drive uses physics.drive.drift-line-grip',
    },
    DIRT_GRIP: {
      name: 'dirt-grip',
      unit: '×',
      min: 0.1,
      max: 1,
      help: 'share of the grip a car keeps on the raceway dirt',
    },
    LAT_MAX_MS2: {
      name: 'max-sideways-accel',
      unit: 'm/s²',
      min: 3,
      max: 30,
      help: 'the most sideways pull in a turn, before the car takes a wider line, on drive(); the car you drive uses physics.drive.max-sideways-accel',
    },
    DRIFT_YAW: {
      name: 'drift-yaw',
      unit: '×',
      min: 0.5,
      max: 4,
      help: 'how much faster the nose turns in a drift, on drive(); the car you drive opens a slide at physics.drive.drift-oversteer instead',
    },
    DRIFT_MAX_SLIP: {
      name: 'drift-max-slip',
      unit: 'rad',
      // no narrower than a held slide's least wall (SLIDE_LEAST_WALL_RAD, rapier-drive.ts), as it caps that wall
      min: 0.15,
      max: 1.5,
      help: 'the most the nose points off the line',
    },
    DRIFT_DRAG: { name: 'drift-drag', unit: 'm/s²', min: 0, max: 20, help: 'speed lost to sideways scrub' },
    DRIFT_THR: {
      name: 'drift-throttle',
      unit: 'share',
      min: 0,
      max: 1,
      help: 'of the acceleration left in a slide on drive(); the car you drive uses physics.drive.drift-throttle, bar the donut challenge’s loan car',
    },
    BRAKE_MS2: {
      name: 'brake',
      unit: 'm/s²',
      min: 1,
      max: 60,
      help: 'braking on drive(); the car you drive brakes by physics.drive.brake',
    },
    COUNTER_MS2: { name: 'counter-brake', unit: 'm/s²', min: 1, max: 60, help: 'reverse or throttle against the roll' },
    RECOVER_S: {
      name: 'grip-recovery',
      unit: 's',
      min: 0.1,
      max: 5,
      help: 'for the grip to come back after a drift, on drive(); the car you drive uses physics.drive.grip-recovery',
    },
    SPIN_DECAY: {
      name: 'spin-decay',
      unit: '1/s',
      min: 0,
      max: 20,
      help: 'fade of the yaw the nose carries out of a slide',
    },
    FLICK_LOOSE: {
      name: 'flick-loose',
      unit: 's',
      min: 0,
      max: 2,
      help: 'looseness each quick left-right reversal adds, on drive(); the car you drive uses physics.drive.flick-loose',
    },
    FLICK_S: {
      name: 'flick-window',
      unit: 's',
      min: 0.1,
      max: 2,
      help: 'how far apart a reversal still counts as quick',
    },
    FLICK_LOAD_S: {
      name: 'flick-load',
      unit: 's',
      min: 0,
      max: 2,
      help: 'how long to hold the first direction of a flick',
    },
    FLICK_SPIN: { name: 'flick-spin', unit: 'rad/s', min: 0, max: 6, help: "the rear's swing at full looseness" },
    CATCH: {
      name: 'counter-steer-catch',
      unit: 'share',
      min: 0,
      max: 1,
      help: 'of the grip that counter-steer turns the nose back, on drive(); the car you drive closes a slide by physics.drive.drift-steer-rate',
    },
    TURBO_ACC: { name: 'turbo-acceleration', unit: 'm/s²', min: 0, max: 60, help: 'the mini-turbo push' },
    TURBO_TOP: { name: 'turbo-top-speed', unit: '×', min: 1, max: 3, help: 'top speed while the mini-turbo lasts' },
    SLOPE_MS2: {
      name: 'slope-pull',
      unit: 'm/s²',
      min: 0,
      max: 40,
      help: "what a grade of 1 (45°) adds or takes off a car's speed each second: downhill is faster, uphill slower",
    },
    SLOPE_PROBE_M: {
      name: 'slope-probe',
      unit: 'm',
      min: 0.5,
      max: 10,
      help: 'how far ahead of a car the ground is read to tell how steep the hill is',
    },
    SLOPE_MAX: {
      name: 'slope-max-grade',
      unit: 'grade',
      min: 0.05,
      max: 1,
      help: 'the steepest grade (rise over run) a car feels; a curb or a lip steeper than this is not a hill',
    },
    ROLL_DRAG_MS2: {
      name: 'roll-drag',
      unit: 'm/s²',
      min: 0,
      max: 20,
      help: 'what a coasting car loses each second on a road; also what holds it still on a slope',
    },
    ROLL_DRAG_OFF_MS2: {
      name: 'roll-drag-off-road',
      unit: 'm/s²',
      min: 0,
      max: 20,
      help: 'what a coasting car loses each second on grass or dirt; also what holds it still on a slope',
    },
    OVERSPEED_DRAG: {
      name: 'overspeed-drag',
      unit: '1/s',
      min: 0.05,
      max: 10,
      help: "share of the speed over a car's own top speed that fades each second on a road, as after a turbo or a hill",
    },
    LIMIT_BRAKE_MS2: {
      name: 'limit-brake',
      unit: 'm/s²',
      min: 0,
      max: 40,
      help: 'braking back down to a lower limit: a flat tyre, damage, off the road or in water',
    },
    FLAT_PULL: {
      name: 'flat-pull',
      unit: 'share',
      min: 0,
      max: 1,
      help: 'of full lock a flat tyre steers towards its side',
    },
    FLAT_TOP: { name: 'flat-top-speed', unit: '×', min: 0.1, max: 1, help: 'top speed with a flat tyre' },
    DIRT_SHARE: {
      name: 'dirt-top-speed',
      unit: 'share',
      min: 0,
      max: 1,
      help: "of the way from the off-road top speed to the road's, on the raceway dirt",
    },
  });
  t.addFields('airtime', AIRTIME, {
    CAR_G_MS2: { name: 'gravity', unit: 'm/s²', min: 1, max: 30, help: 'what pulls a car down off a lip' },
    LAUNCH_MIN_MS: {
      name: 'launch-speed',
      unit: 'm/s',
      min: 0,
      max: 10,
      help: 'the least upward speed a lip must throw a car at to launch it',
    },
    SOFT_LAND_MS: { name: 'soft-landing', unit: 'm/s', min: 0, max: 20, help: 'landing up to this fast does nothing' },
    HARD_LAND_MS: {
      name: 'hard-landing',
      unit: 'm/s',
      min: 0,
      max: 40,
      help: 'landing up to this fast jolts the car; faster crashes it',
    },
  });
  t.addFields('thrown', THROWN, {
    OFF_MS: {
      name: 'off-speed',
      unit: 'm/s',
      min: 1,
      max: 40,
      help: 'a crash at this closing speed or more throws you off a two-wheeler',
    },
  });
  t.addFields('boating', BOATING, {
    COAST_DRAG_MS2: {
      name: 'coast-drag',
      unit: 'm/s²',
      min: 0,
      max: 10,
      help: 'how fast a hull slows off the throttle',
    },
    TURN_SCRUB_PER_S: {
      name: 'turn-scrub',
      unit: '1/s',
      min: 0,
      max: 5,
      help: 'speed lost while sliding sideways in a turn',
    },
    STEER_IDLE_SHARE: {
      name: 'steer-idle',
      unit: '×',
      min: 0,
      max: 1,
      help: 'share of the turn a jet keeps off the throttle',
    },
    IDLE_STEER_FULL_MS: {
      name: 'steer-idle-speed',
      unit: 'm/s',
      min: 0.1,
      max: 10,
      help: 'the speed from which a jet keeps its whole idle share of the turn',
    },
    YAW_MAX_RADS: { name: 'yaw-max', unit: 'rad/s', min: 0.2, max: 6, help: 'the fastest a hull turns, at low speed' },
    LAT_MAX_MS2: {
      name: 'lat-max',
      unit: 'm/s²',
      min: 1,
      max: 40,
      help: 'sideways acceleration at full lock: higher turns tighter at speed',
    },
    GRIP: { name: 'grip', unit: '1/s', min: 0.2, max: 20, help: 'how fast the line of travel follows the nose' },
    MAX_SLIP_RAD: {
      name: 'max-slip',
      unit: 'rad',
      min: 0,
      max: 1.2,
      help: 'the most the stern slides out in a turn',
    },
    BRAKE_MS2: { name: 'brake', unit: 'm/s²', min: 0, max: 20, help: 'how hard the reverse bucket slows a hull' },
    REVERSE_ACC_MS2: {
      name: 'reverse-accel',
      unit: 'm/s²',
      min: 0,
      max: 10,
      help: 'acceleration in reverse',
    },
    REVERSE_TOP_MS: { name: 'reverse-top-speed', unit: 'm/s', min: 0, max: 10, help: 'top speed in reverse' },
    SHORE_MARGIN_M: {
      name: 'shore-margin',
      unit: 'm',
      min: 0.3,
      max: 5,
      help: 'how far out from the waterline a hull keeps its middle',
    },
    SHORE_BOUNCE: {
      name: 'shore-bounce',
      unit: '×',
      min: 0,
      max: 1,
      help: 'share of the speed into the shore that comes back out',
    },
    SHORE_FRICTION: {
      name: 'shore-friction',
      unit: '×',
      min: 0,
      max: 1,
      help: 'the speed lost along the shore, as a share of the speed into it',
    },
    BEACH_MS: {
      name: 'beach-speed',
      unit: 'm/s',
      min: 0,
      max: 20,
      help: 'speed into the shore at which a hull rides up onto the bank and is stranded',
    },
    BEACH_FRICTION_MS2: {
      name: 'beach-friction',
      unit: 'm/s²',
      min: 1,
      max: 60,
      help: 'how fast a hull grinding up the bank stops',
    },
  });
  t.addFields('steering', STEERING, {
    MAX_LOCK_RAD: {
      name: 'max-lock',
      unit: 'rad',
      min: 0.1,
      max: 1.2,
      help: 'front-wheel angle at full stick, standing still',
    },
    LOCK_FADE_MS: {
      name: 'lock-fade-speed',
      unit: 'm/s',
      min: 1,
      max: 60,
      help: 'the speed at which the lock has halved',
    },
  });
  t.addFields('part', PERFORMANCE, {
    SMALL_TURBO_TOP: { name: 'small-turbo-top-speed', unit: '×', min: 0.5, max: 2, help: "a small turbo's top speed" },
    SMALL_TURBO_ACC: {
      name: 'small-turbo-acceleration',
      unit: '×',
      min: 0.5,
      max: 3,
      help: "a small turbo's acceleration",
    },
    BIG_TURBO_TOP: { name: 'big-turbo-top-speed', unit: '×', min: 0.5, max: 2, help: "a big turbo's top speed" },
    BIG_TURBO_ACC: { name: 'big-turbo-acceleration', unit: '×', min: 0.5, max: 3, help: "a big turbo's acceleration" },
    BIG_TURBO_GRIP: { name: 'big-turbo-grip', unit: '×', min: 0.3, max: 1.5, help: 'grip with a big turbo' },
    SHORT_GEARBOX_ACC: {
      name: 'short-gearbox-acceleration',
      unit: '×',
      min: 0.5,
      max: 3,
      help: "a short gearbox's acceleration",
    },
    SHORT_GEARBOX_TOP: {
      name: 'short-gearbox-top-speed',
      unit: '×',
      min: 0.3,
      max: 1.5,
      help: "a short gearbox's top speed",
    },
    SPORT_BRAKES: { name: 'sport-brakes', unit: '×', min: 0.5, max: 3, help: 'braking with sport brakes' },
    RACING_BRAKES: { name: 'racing-brakes', unit: '×', min: 0.5, max: 3, help: 'braking with racing brakes' },
    SPORT_TYRES_GRIP: { name: 'sport-tyres-grip', unit: '×', min: 0.5, max: 3, help: 'grip on sport tyres' },
    STUDDED_GRIP: { name: 'studded-tyres-grip', unit: '×', min: 0.5, max: 3, help: 'grip on studded tyres' },
    STUDDED_DIRT_GRIP: {
      name: 'studded-tyres-dirt-grip',
      unit: '×',
      min: 0.5,
      max: 3,
      help: 'of the dirt grip a car keeps, on studded tyres',
    },
    LONG_TRAVEL_LANDING: {
      name: 'long-travel-landing',
      unit: '×',
      min: 0.2,
      max: 1,
      help: "of a landing's speed the bike feels, on long-travel suspension",
    },
    BIG_SPROCKET_ACC: {
      name: 'big-sprocket-acceleration',
      unit: '×',
      min: 0.5,
      max: 3,
      help: "a big sprocket's acceleration",
    },
    BIG_SPROCKET_TOP: {
      name: 'big-sprocket-top-speed',
      unit: '×',
      min: 0.3,
      max: 1.5,
      help: "a big sprocket's top speed",
    },
    SMALL_SPROCKET_ACC: {
      name: 'small-sprocket-acceleration',
      unit: '×',
      min: 0.3,
      max: 1.5,
      help: "a small sprocket's acceleration",
    },
    SMALL_SPROCKET_TOP: {
      name: 'small-sprocket-top-speed',
      unit: '×',
      min: 0.5,
      max: 2,
      help: "a small sprocket's top speed",
    },
    KNOBBLY_GRIP: {
      name: 'knobbly-tyres-grip',
      unit: '×',
      min: 0.3,
      max: 3,
      help: 'grip on knobbly tyres, on any ground',
    },
    KNOBBLY_OFFROAD_GRIP: {
      name: 'knobbly-tyres-offroad-grip',
      unit: '×',
      min: 0.3,
      max: 3,
      help: 'more grip off the road on knobbly tyres',
    },
    SUPERMOTO_GRIP: {
      name: 'supermoto-tyres-grip',
      unit: '×',
      min: 0.3,
      max: 3,
      help: 'grip on supermoto tyres, on any ground',
    },
    SUPERMOTO_OFFROAD_GRIP: {
      name: 'supermoto-tyres-offroad-grip',
      unit: '×',
      min: 0.3,
      max: 3,
      help: 'grip off the road on supermoto tyres',
    },
    PIPE_ACC: { name: 'pipe-acceleration', unit: '×', min: 0.5, max: 3, help: "an expansion chamber's acceleration" },
    PIPE_TOP: { name: 'pipe-top-speed', unit: '×', min: 0.5, max: 2, help: "an expansion chamber's top speed" },
  });
  // the tuning bench's steps (#463): each step from the stock setting moves the number by this share
  t.addFields('part.tune', TUNING, {
    SPRINGS_GRIP_STEP: {
      name: 'springs-grip-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'grip lost per step towards hard springs',
    },
    SPRINGS_STEER_STEP: {
      name: 'springs-steer-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'steering response time cut per step towards hard springs',
    },
    SPRINGS_DIRT_STEP: {
      name: 'springs-dirt-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'dirt grip lost per step towards hard springs',
    },
    GEARING_ACC_STEP: {
      name: 'gearing-acceleration-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'acceleration lost per step towards long gearing',
    },
    GEARING_TOP_STEP: {
      name: 'gearing-top-speed-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'top speed gained per step towards long gearing',
    },
    BRAKE_STEP: {
      name: 'brake-balance-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'braking lost per step towards the rear',
    },
    BRAKE_TURN_STEP: {
      name: 'brake-balance-turn-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'steering response time cut per step towards the rear',
    },
    STEERING_STEP: {
      name: 'steering-step',
      unit: 'share',
      min: 0,
      max: 0.2,
      help: 'steering response time cut per step towards quick',
    },
  });
  t.addFields('upgrade', UPGRADES, {
    ENGINE_TOP: { name: 'engine-top-speed', unit: '×', min: 1, max: 2, help: "a tuned engine's top speed" },
    ENGINE_ACC: { name: 'engine-acceleration', unit: '×', min: 1, max: 3, help: "a tuned engine's acceleration" },
    SPRINGS_GRIP: { name: 'springs-grip', unit: '×', min: 1, max: 3, help: 'grip on sport springs' },
    SPRINGS_STEER: {
      name: 'springs-steer-response',
      unit: '×',
      min: 0.1,
      max: 1,
      help: 'of the steering response time on sport springs',
    },
    EPA_TOP_MS: { name: 'epa-top-speed', unit: 'm/s', min: 8.33, max: 40, help: "a tuned EPA-traktor's top speed" },
    BODY_DAMAGE: {
      name: 'body-damage',
      unit: 'share',
      min: 0,
      max: 1,
      help: 'of the crash damage a reinforced body takes',
    },
  });
  for (const type of NON_TOY_TYPES) registerType(t, type);
}

const SPEC: Record<'max' | 'acc' | 'off', TunableSpec & { name: string }> = {
  max: { name: 'top-speed', unit: 'm/s', min: 1, max: 80, help: 'top speed on a road' },
  acc: { name: 'acceleration', unit: 'm/s²', min: 0.5, max: 30, help: 'acceleration from standstill' },
  off: { name: 'off-road', unit: 'share', min: 0.05, max: 1, help: 'of the top speed off the road' },
};
const RESPONSE: Record<'steerResponseS' | 'throttleResponseS', TunableSpec & { name: string }> = {
  steerResponseS: { name: 'steer-response', unit: 's', min: 0, max: 1, help: 'for the steering to follow the stick' },
  throttleResponseS: {
    name: 'throttle-response',
    unit: 's',
    min: 0,
    max: 2,
    help: 'for the throttle to follow the pedal',
  },
};

// A type that drifts its own way (a two-wheeler's `drift`): its numbers in place of DRIVING's, so `driving.drift-yaw`
// doesn't reach it and these do
const DRIFT: Record<'maxSlipRad' | 'yaw', TunableSpec & { name: string }> = {
  maxSlipRad: {
    name: 'drift-max-slip',
    unit: 'rad',
    // no narrower than a held slide's least wall (SLIDE_LEAST_WALL_RAD, rapier-drive.ts), as it caps that wall
    min: 0.15,
    max: 1.5,
    help: 'the most the nose points off the line',
  },
  yaw: { name: 'drift-yaw', unit: '×', min: 0.5, max: 4, help: 'how much faster the nose turns in a drift' },
};

// Each number is written to every spec of the type (specsOfType, tuneResponse), so it reaches cars already driving and
// every model. A model may bring its own response times: a set value, even the type's default, wins over them, and only a
// reset gives each model its own back.
function registerType(t: Tunables, type: CarType): void {
  const base = VEHICLE_SPECS[type];
  for (const field of Object.keys(SPEC) as (keyof typeof SPEC)[]) {
    const { name, ...spec } = SPEC[field];
    t.add(
      `vehicle.${type}.${name}`,
      spec,
      () => base[field],
      v => {
        for (const s of specsOfType(type)) s[field] = v; // no model changes these
      },
    );
  }
  for (const field of Object.keys(RESPONSE) as (keyof typeof RESPONSE)[]) {
    const { name, ...spec } = RESPONSE[field];
    const defaultValue = base.handling[field];
    t.add(
      `vehicle.${type}.${name}`,
      spec,
      () => base.handling[field],
      v => tuneResponse(type, field, v, defaultValue),
      () => tuneResponse(type, field, undefined, defaultValue),
    );
  }
  const drift = base.drift;
  if (!drift) return;
  for (const field of Object.keys(DRIFT) as (keyof typeof DRIFT)[]) {
    const { name, ...spec } = DRIFT[field];
    t.add(
      `vehicle.${type}.${name}`,
      spec,
      () => drift[field],
      v => {
        for (const s of specsOfType(type)) if (s.drift) s.drift[field] = v; // every spec of the type, whatever its model
      },
    );
  }
}
