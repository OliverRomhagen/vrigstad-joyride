// Time of day (#99). The clock runs from dawn to dusk and then skips the night: over a few seconds the light blends from
// dusk into the next dawn, dimming a little halfway, so the game never gets dark enough to need headlights.
// Plain data and functions: src/game/render/daylight.ts turns a Sky into lights and sky colours.
import { clamp } from '#world/math';
import { type SunPosition, sunAt } from '#world/sun';
import { arg, choice, command, described, either, group, num, optional } from './command-args';
import type { Commands } from './commands';

export const DAWN_H = 5,
  DUSK_H = 19; // local clock hours the day runs between
export const DAY_S = 12 * 60; // real seconds from dawn to dusk
export const NIGHT_S = 10; // real seconds the light takes to blend from dusk into the next dawn
export const START_H = 10;
// 15 July: the sun is up from about 04:15 to 21:45, so both ends of the day are low, warm sun rather than darkness.
// The date doesn't advance; in winter 05:00 and 19:00 are black night.
export const SEASON_DAY = 196;
const NIGHT_DIM = 0.35; // how far the ambient light dips halfway through the skip, as a hint of night
const MIN_SUN_Y = 0.1; // about 6°: a lower sun smears its shadows across the whole shadow map

/** `night` is 0 by day, then runs 0 → 1 while the light blends from dusk into dawn. */
export interface DayClock {
  hour: number;
  night: number;
}

/** What the renderer needs. Direction is a unit vector toward the sun (x east, y up, z south); the rest are 0–1. */
export interface Sky {
  x: number;
  y: number;
  z: number;
  sun: number; // direct sunlight, 1 at a high midday sun
  warm: number; // how golden the light and sky are, 1 at a low sun
  light: number; // ambient and sky brightness, 1 at midday
}

/** `?cycle=`: `off` holds the clock at the hour the day starts at. */
export const CycleSetting = { OFF: 'off' } as const;

/** `?sunrays=`: `off` leaves out the sunlight streaks and the sun disc (render/sun-streaks.ts), for comparing with them on. */
export const SunraysSetting = { OFF: 'off' } as const;

export function makeClock(hour = START_H): DayClock {
  return { hour: clamp(Number.isFinite(hour) ? hour : START_H, DAWN_H, DUSK_H), night: 0 };
}

/** How the clock moves: whether it runs, and how many times faster than DAY_S. Apart from the clock, which is only the time. */
export interface DayPace {
  running: boolean;
  speed: number;
}
const MIN_SPEED = 0.1,
  MAX_SPEED = 200; // × the normal pace; at 200 a day and its night pass in under 4 s

export function makePace(running = true): DayPace {
  return { running, speed: 1 };
}

/**
 * One fixed step of the game's rules (dt s) at the clock's pace, so it stands still while paused and keeps time with the
 * rules. Returns whether the time moved, so the light is only worked out when it did.
 */
export function stepClock(c: DayClock, pace: DayPace, dt: number): boolean {
  if (!pace.running) return false;
  tickClock(c, dt * pace.speed);
  return true;
}

/** Advances the clock by dt real seconds. Time past dusk or past the skip carries on, so a long step lands where it should. */
export function tickClock(c: DayClock, dt: number) {
  let left = dt;
  while (left > 0) {
    if (c.night > 0 || c.hour >= DUSK_H) {
      const used = Math.min(left, (1 - c.night) * NIGHT_S);
      c.night += used / NIGHT_S;
      left -= used;
      if (left > 0 || c.night >= 1) {
        c.night = 0;
        c.hour = DAWN_H;
      }
    } else {
      const used = Math.min(left, ((DUSK_H - c.hour) * DAY_S) / (DUSK_H - DAWN_H));
      c.hour = left > used ? DUSK_H : c.hour + (used * (DUSK_H - DAWN_H)) / DAY_S;
      left -= used;
    }
  }
}

const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const _now: SunPosition = { x: 0, y: 1, z: 0, elevationDeg: 90 };
// the day's highest sun (°), about 54 on SEASON_DAY, and its hour: the light's warmth runs all the way up to it (#376)
let peak = 0,
  peakH = DAWN_H;
for (let h = DAWN_H; h <= DUSK_H; h += 1 / 60) {
  const e = sunAt(SEASON_DAY, h, _now).elevationDeg;
  if (e > peak) [peak, peakH] = [e, h];
}
const PEAK_DEG = peak,
  PEAK_H = peakH;
/**
 * warmth added per game hour from the peak (1/h), up to WARM_DRIFT_CAP_H: the sun's height barely moves around noon, so
 * without it warm held still for about 2.5 game hours; with it the light never stops changing (#376)
 */
const WARM_DRIFT_PER_H = 0.05,
  WARM_DRIFT_CAP_H = 1.5;

// Direction keeps the sun at least MIN_SUN_Y up; the levels are artistic, picked to keep midday as the game was tuned.
// warm ends at the day's peak rather than at 40°, where it held still from about 10:00 to 16:30; light keeps its old
// curve, so mornings and evenings stay as bright as they were tuned.
function skyFor(p: SunPosition, hour: number, out: Sky) {
  const e = p.elevationDeg;
  out.sun = smoothstep(-1, 30, e);
  out.warm = Math.min(
    1,
    1 - smoothstep(8, PEAK_DEG, e) + WARM_DRIFT_PER_H * Math.min(Math.abs(hour - PEAK_H), WARM_DRIFT_CAP_H),
  );
  out.light = 0.6 + 0.4 * smoothstep(-4, 30, e);
  return aim(p.x, p.y, p.z, out);
}

function aim(x: number, y: number, z: number, out: Sky) {
  const h = Math.hypot(x, z) || 1,
    up = Math.max(MIN_SUN_Y, y / Math.hypot(h, y)),
    k = Math.sqrt(1 - up * up) / h;
  out.x = x * k;
  out.y = up;
  out.z = z * k;
  return out;
}

// the date is fixed, so dusk and dawn always look the same: worked out once, not every frame of the skip
const DUSK_SKY = skyFor(sunAt(SEASON_DAY, DUSK_H), DUSK_H, { x: 0, y: 1, z: 0, sun: 1, warm: 0, light: 1 });
const DAWN_SKY = skyFor(sunAt(SEASON_DAY, DAWN_H), DAWN_H, { x: 0, y: 1, z: 0, sun: 1, warm: 0, light: 1 });

/** The light for the clock's current time. Writes into `out`. */
export function skyAt(c: DayClock, out: Sky): Sky {
  if (c.night <= 0) return skyFor(sunAt(SEASON_DAY, c.hour, _now), c.hour, out);
  const t = smoothstep(0, 1, c.night),
    mid = Math.sin(Math.PI * c.night);
  const a = DUSK_SKY,
    b = DAWN_SKY;
  const mix = (u: number, v: number) => u + (v - u) * t;
  // the sun swings round through the north, where it really is at night; it gives no direct light midway
  aim(mix(a.x, b.x), mix(a.y, b.y), mix(a.z, b.z), out);
  out.sun = mix(a.sun, b.sun) * (1 - mid);
  out.warm = mix(a.warm, b.warm);
  out.light = mix(a.light, b.light) * (1 - NIGHT_DIM * mid);
  return out;
}

const DAY_H = 24; // hours in a whole day
/** The hour it is, 0 to 24, through the night too: the skip runs the hours from dusk to the next dawn, while `c.hour` stays at dusk. */
export function hourOf(c: DayClock): number {
  if (c.night <= 0) return c.hour;
  return (DUSK_H + Math.min(1, c.night) * (DAY_H - DUSK_H + DAWN_H)) % DAY_H;
}

const twoDigits = (n: number) => String(n).padStart(2, '0');
const DAY_MIN = DAY_H * 60;
const ROUNDING = 1e-6; // a sum of small steps can land a hair short of a whole hour or minute
/** An hour as the clock shows it, 24-hour HH:MM: 5.5 → '05:30'. The minute it is, not the nearest: 18:59:59 isn't dusk yet. */
export function clockText(hour: number): string {
  const mins = Math.floor(hour * 60 + ROUNDING) % DAY_MIN;
  return `${twoDigits(Math.floor(mins / 60))}:${twoDigits(mins % 60)}`;
}

/**
 * The time the HUD shows, in whole minutes since midnight: to the minute by day, but whole hours in the night skip, whose minutes would
 * flicker by 60 a second. A number, so the HUD can ask every frame and only write the text (clockText) when it changes.
 */
export function hudMinute(c: DayClock): number {
  const hour = hourOf(c);
  return (c.night > 0 ? Math.floor(hour + ROUNDING) * 60 : Math.floor(hour * 60 + ROUNDING)) % DAY_MIN;
}

// ---------- the dev console's `time` (#575) ----------
const NOON_H = 12;
const NIGHT_MID = 0.5; // halfway through the skip, where the light is dimmest
// the words `time` takes in place of an hour, and where each puts the clock
const MOMENTS = { DAWN: 'dawn', NOON: 'noon', DUSK: 'dusk', NIGHT: 'night' } as const;
type Moment = (typeof MOMENTS)[keyof typeof MOMENTS];
const MOMENT_NAMES: readonly Moment[] = Object.values(MOMENTS);
const MOMENT_AT: Readonly<Record<Moment, { hour: number; night: number }>> = {
  [MOMENTS.DAWN]: { hour: DAWN_H, night: 0 },
  [MOMENTS.NOON]: { hour: NOON_H, night: 0 },
  [MOMENTS.DUSK]: { hour: DUSK_H, night: 0 },
  [MOMENTS.NIGHT]: { hour: DUSK_H, night: NIGHT_MID },
};

/** An hour inside the day, as 16.5, 16,5 or 16:30: the console's `time`, and `url time=`. */
export function clockTime<N extends string>(name: N) {
  const hour = num(name, { min: DAWN_H, max: DUSK_H }); // for its parsing and its range error
  return arg(name, w => {
    const clock = /^(\d{1,2}):([0-5]\d)$/.exec(w);
    return hour.parse(clock ? String(Number(clock[1]) + Number(clock[2]) / 60) : w);
  });
}

function clockLine(c: DayClock, pace: DayPace): string {
  const at = c.night > 0 ? `night, ${Math.round(c.night * 100)}% through` : clockText(c.hour);
  // the speed shows while held too, so `time speed 20` on a held clock says it was taken
  return `Time: ${at}, ${pace.running ? 'running' : 'held'} at ${pace.speed}×.`;
}

/**
 * The dev console's `time`: `time 16:30` jumps to an hour of the day, `time night` to the middle of the night skip,
 * `time hold` and `time run` stop and start the clock, and `time speed 20` runs it that many times faster. `applyLight` runs
 * after a jump, so the light follows while the clock is held.
 */
export function registerDayCommands(
  commands: Pick<Commands, 'register'>,
  c: DayClock,
  pace: DayPace,
  applyLight: () => void,
) {
  const setRunning = (running: boolean) => {
    pace.running = running;
    return clockLine(c, pace);
  };
  commands.register(
    'time',
    group({
      help: 'show or set the time of day, hold the clock, or speed it up',
      details: `The night is a ${NIGHT_S} s skip from dusk to dawn: night jumps to its middle. The clock runs on the game's time, which stands still while paused and falls behind below 15 fps.`,
      examples: ['time', 'time 16:30', 'time dusk', 'time hold', 'time speed 20'],
      args: [
        optional(
          described(
            either('when', clockTime('hour'), choice('moment', MOMENT_NAMES)),
            `an hour from ${DAWN_H} to ${DUSK_H}, as 16.5 or 16:30, or ${MOMENT_NAMES.join(', ')}`,
          ),
        ),
      ],
      run: ({ when }) => {
        if (when !== undefined) {
          const at = typeof when === 'number' ? { hour: when, night: 0 } : MOMENT_AT[when];
          c.hour = at.hour;
          c.night = at.night;
          applyLight();
        }
        return clockLine(c, pace);
      },
      subcommands: {
        hold: command({ help: 'stop the clock where it is', args: [], run: () => setRunning(false) }),
        run: command({ help: 'let the clock run again', args: [], run: () => setRunning(true) }),
        speed: command({
          help: 'run the clock this many times faster',
          examples: ['time speed 20', 'time speed 1'],
          args: [num('factor', { min: MIN_SPEED, max: MAX_SPEED })],
          run: ({ factor }) => {
            pace.speed = factor;
            return clockLine(c, pace);
          },
        }),
      },
    }),
  );
}
