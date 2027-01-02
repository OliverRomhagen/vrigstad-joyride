// Time of day (#99). The game's clock has a `real` date and keeps Swedish time (#1677): it runs at the real pace, through
// the night, on the real date, with the moon where it really is. The page sets it from the computer's clock.
// Plain data and functions: src/game/render/daylight.ts turns a Sky into lights and sky colours.
//
// A clock without `real` is the game's own day, which the clock was before #1677 and which gameMomentOf still maps a real
// clock onto: it runs from dawn to dusk and then skips the night, blending from dusk into the next dawn in a few seconds.
import { clamp } from '#world/math';
import { moonAt, moonLit } from '#world/moon';
import { type SunPosition, sunAt } from '#world/sun';
import { arg, choice, command, described, either, group, num, optional } from './command-args';
import { type Call, type CallSource, type Commands, refuse } from './commands';

export const DAWN_H = 5,
  DUSK_H = 19; // local clock hours the day runs between
export const DAY_S = 12 * 60; // real seconds from dawn to dusk
export const NIGHT_S = 10; // real seconds the light takes to blend from dusk into the next dawn
export const START_H = 10;
// 15 July: the sun is up from about 04:15 to 21:45, so both ends of the day are low, warm sun rather than darkness.
// The date doesn't advance; in winter 05:00 and 19:00 are black night.
const SEASON_DAY = 196;
const NIGHT_DIM = 0.35; // how far the ambient light dips halfway through the skip, as a hint of night
const MIN_SUN_Y = 0.1; // about 6°: a lower sun smears its shadows across the whole shadow map

/** `night` is 0 by day, then runs 0 → 1 while the light blends from dusk into dawn. A clock with `real` never skips. */
export interface DayClock {
  hour: number;
  night: number;
  real?: RealDate;
}

/** The date a real clock is on: `day` of `year` (1 = 1 January), on a clock `utcOffsetH` hours ahead of UTC. */
export interface RealDate {
  year: number;
  day: number;
  utcOffsetH: number;
}

/** A unit direction: x east, y up, z south. */
export interface Direction {
  x: number;
  y: number;
  z: number;
}

/**
 * What the renderer needs. Direction is a unit vector toward the light that casts the shadows (x east, y up, z south):
 * the sun, or the moon at night. The rest are 0–1.
 */
export interface Sky {
  x: number;
  y: number;
  z: number;
  sun: number; // direct sunlight, 1 at a high midday sun
  warm: number; // how golden the light and sky are, 1 at a low sun
  light: number; // ambient and sky brightness, 1 at midday
  night: number; // how far into the night, 1 with the sun well below the horizon: the sky's darkness and its stars
  glow: number; // how bright the glow round the light is: the sun's, fading out at sunset, then the moon's
  moon: number; // direct moonlight, 1 under a high full moon
  moonDir: Direction; // toward the moon, wherever it is
  sunDir: Direction; // toward the sun, wherever it is: the moon's lit side faces it
}

/** A Sky to write into, at a high midday sun. */
export const makeSky = (): Sky => ({
  x: 0,
  y: 1,
  z: 0,
  sun: 1,
  warm: 0,
  light: 1,
  night: 0,
  glow: 1,
  moon: 0,
  moonDir: { x: 0, y: -1, z: 0 },
  sunDir: { x: 0, y: 1, z: 0 },
});

/** `?cycle=`: `off` holds the clock at the hour the day starts at. */
export const CycleSetting = { OFF: 'off' } as const;

/** `?sunrays=`: `off` leaves out the sunlight streaks and the sun disc (render/sun-streaks.ts), for comparing with them on. */
export const SunraysSetting = { OFF: 'off' } as const;

export function makeClock(hour = START_H): DayClock {
  return { hour: clamp(Number.isFinite(hour) ? hour : START_H, DAWN_H, DUSK_H), night: 0 };
}

/**
 * How the clock moves: whether it runs, and how many times faster than DAY_S (a real clock: than real time). Apart from
 * the clock, which is only the time. `real`: the page sets the clock from the computer's, and the steps leave it alone.
 * `fromHost`: a room's host sets it (net/room-time.ts), and neither the steps nor the computer's clock move it; the rest
 * are then the host's, as they were last heard.
 */
export interface DayPace {
  running: boolean;
  speed: number;
  real?: boolean;
  fromHost?: boolean;
}
export const MIN_SPEED = 0.1,
  MAX_SPEED = 200; // × the normal pace; at 200 a day and its night pass in under 4 s

export function makePace(running = true): DayPace {
  return { running, speed: 1 };
}

/**
 * dt s at the clock's pace: one fixed step of the game's rules, so it keeps time with them, or while paused a frame's real
 * time, so the day doesn't stop behind the menu. Returns whether the time moved, so the light is only worked out when it did.
 */
export function stepClock(c: DayClock, pace: DayPace, dt: number): boolean {
  if (!pace.running || pace.real || pace.fromHost) return false;
  tickClock(c, dt * pace.speed);
  return true;
}

const PAUSED_SKY_MS = 30_000, // how often a paused game draws the sky again at the normal pace: the sun moves 0.1° in that time
  PAUSED_SKY_MIN_MS = 1000; // and at most this often, however fast the clock runs

/**
 * How long a paused game waits before it draws the sky again, in ms: the menu draws the scene only when something changed,
 * and at the normal pace the sun moves too slowly to see, so a phone isn't kept busy for it. A faster clock draws sooner.
 */
export function pausedSkyMs(pace: DayPace): number {
  return Math.max(PAUSED_SKY_MIN_MS, PAUSED_SKY_MS / pace.speed);
}

/** Advances the clock by dt real seconds. Time past dusk or past the skip carries on, so a long step lands where it should. */
export function tickClock(c: DayClock, dt: number) {
  if (c.real) return tickReal(c, c.real, dt);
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

// ---------- the real clock (#1677) ----------
export const DAY_H = 24; // hours in a whole day
const HOUR_S = 3600;
/** The last hour a real clock is set to: a minute before midnight, for 24. */
export const LAST_HOUR = DAY_H - 1 / 60;
const DAY_MS = 24 * HOUR_S * 1000;
export const CET_H = 1,
  CEST_H = 2; // Sweden's winter and summer time, hours ahead of UTC
const DST_SWITCH_UTC_H = 1; // the EU changes its clocks at 01:00 UTC on the last Sunday of March and of October
const MARCH = 2,
  OCTOBER = 9; // Date's months count from 0

const daysIn = (year: number) => (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / DAY_MS;

/** 01:00 UTC on the last Sunday of `month` (0–11), when the EU's clocks change */
function lastSundayUtc(year: number, month: number) {
  const last = Date.UTC(year, month + 1, 0); // the month's last day
  return last - new Date(last).getUTCDay() * DAY_MS + DST_SWITCH_UTC_H * HOUR_S * 1000;
}

/**
 * The moments one UTC year's dates turn on, in ms since 1970 UTC: worked out once a year, so the page's sync each second
 * (setToUtc) makes no garbage.
 */
interface YearMoments {
  year: number;
  start: number; // 1 January 00:00 UTC
  end: number; // the next 1 January 00:00 UTC
  summerFrom: number; // the switch to summer time, and back
  summerTo: number;
}
const _year: YearMoments = { year: Number.NaN, start: 0, end: 0, summerFrom: 0, summerTo: 0 };

/** `_year`, for the UTC year `utcMs` falls in */
function yearOf(utcMs: number): YearMoments {
  if (utcMs < _year.start || utcMs >= _year.end || Number.isNaN(_year.year)) {
    const year = new Date(utcMs).getUTCFullYear();
    _year.year = year;
    _year.start = Date.UTC(year, 0, 1);
    _year.end = Date.UTC(year + 1, 0, 1);
    _year.summerFrom = lastSundayUtc(year, MARCH);
    _year.summerTo = lastSundayUtc(year, OCTOBER);
  }
  return _year;
}

/** How many hours Swedish time is ahead of UTC at `utcMs`: 2 in summer time, else 1. */
export function swedishUtcOffsetH(utcMs: number): number {
  const y = yearOf(utcMs);
  return utcMs >= y.summerFrom && utcMs < y.summerTo ? CEST_H : CET_H;
}

/**
 * Sets `c` to the Swedish time at `utcMs`, on its date: the page calls it with the computer's clock. Writes into `c.real`.
 * `utcOffsetH`, when given, is the clock's offset instead of the one Swedish time has then: a room's host's (momentOf).
 */
export function setToUtc(c: DayClock, utcMs: number, utcOffsetH = swedishUtcOffsetH(utcMs)) {
  const local = utcMs + utcOffsetH * HOUR_S * 1000; // Swedish time, counted as if it were UTC
  const y = yearOf(utcMs);
  // Swedish time is ahead of UTC, so it is in the same year as UTC or, in the first hours of 1 January, the next
  const nextYear = local >= y.end;
  const year = nextYear ? y.year + 1 : y.year;
  const day = Math.floor((local - (nextYear ? y.end : y.start)) / DAY_MS) + 1;
  const real = c.real ?? { year, day, utcOffsetH };
  real.year = year;
  real.day = day;
  real.utcOffsetH = utcOffsetH;
  c.real = real;
  c.hour = (local - Date.UTC(year, 0, day)) / (HOUR_S * 1000);
  c.night = 0;
}

/** A real clock at `utcMs`, or at `hour` on that day when one is given (`?time=`). */
export function makeRealClock(utcMs: number, hour?: number): DayClock {
  const c: DayClock = { hour: 0, night: 0 };
  setToUtc(c, utcMs);
  if (hour !== undefined && Number.isFinite(hour)) setHour(c, hour);
  return c;
}

/** Sets a real clock to `hour` today, 0 to 24, out of any night: 24 is a minute before midnight, so it stays today. */
export function setHour(c: DayClock, hour: number) {
  c.hour = clamp(hour, 0, LAST_HOUR);
  c.night = 0;
}

/** The moment a real clock shows, in ms since 1970 UTC; null for the game's own day, which has no date. */
export function momentOf(c: DayClock): number | null {
  return c.real ? utcOf(c, c.real) : null;
}

/** The moment a real clock shows, in ms since 1970 UTC. */
function utcOf(c: DayClock, real: RealDate): number {
  return Date.UTC(real.year, 0, real.day) + (c.hour - real.utcOffsetH) * HOUR_S * 1000;
}

/** A real clock runs one second a second, into the next day and the next year; the offset stays until it's set again. */
function tickReal(c: DayClock, real: RealDate, dt: number) {
  c.hour += dt / HOUR_S;
  while (c.hour >= DAY_H) {
    c.hour -= DAY_H;
    real.day += 1;
    if (real.day > daysIn(real.year)) {
      real.year += 1;
      real.day = 1;
    }
  }
}

/** The sun at the clock's time: on the real date, or on SEASON_DAY. Writes into `out`. */
export function sunOf(c: Pick<DayClock, 'hour' | 'real'>, out: SunPosition): SunPosition {
  return c.real ? sunAt(c.real.day, c.hour, out, c.real.utcOffsetH) : sunAt(SEASON_DAY, c.hour, out);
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
const DUSK_SKY = skyFor(sunAt(SEASON_DAY, DUSK_H), DUSK_H, makeSky());
const DAWN_SKY = skyFor(sunAt(SEASON_DAY, DAWN_H), DAWN_H, makeSky());

// The real night: as the sun sinks from just under the horizon to well below it, the ambient light falls to a floor and
// the stars come out. The moon then gives the direct light, by how much of it is lit and how high it stands.
const NIGHT_FROM_DEG = -1,
  NIGHT_FULL_DEG = -12; // from sunset to nautical dusk, when the last of the glow in the sky is gone
// How dark the night is (#888, #1374): dark enough that the street lamps, the lit windows and the car beams are the
// brightest things in view, and light enough that roads, cars and houses still read on a moonless winter night. The tone
// mapping crushes the darkest tones, so a floor that sounds bright still draws unlit asphalt almost black; the dark is
// mostly the sky's, and the ground stays darker than at dusk whatever the moon does. Set by the colours on screen.
const NIGHT_LIGHT = 0.83; // what's left of the ambient light in the night, × the 0.6 of a sunken sun (0.5 × midday's)
const MOON_RISEN_DEG = -1,
  MOON_HIGH_DEG = 12; // the moonlight grows from the moon's rising to this height, as it clears the haze
const MOON_LIGHT = 0.1; // ambient a high full moon adds back, × midday's: with NIGHT_LIGHT no more than a sunken sun's 0.6
const SUN_GLOW_FULL_DEG = 3; // the sun's glow is whole from this height up, and gone at its setting (NIGHT_FROM_DEG)
const MOON_GLOW_PER_LIGHT = 2; // the moon's glow is whole at half its brightest light
const _moon: SunPosition = { x: 0, y: -1, z: 0, elevationDeg: -90 };

/** The light on a real clock's date: the sun's by day, falling to the night's and the moon's after dusk. */
function realSky(c: DayClock, real: RealDate, out: Sky): Sky {
  const sun = sunAt(real.day, c.hour, _now, real.utcOffsetH);
  const moon = moonAt(utcOf(c, real), _moon);
  const night = smoothstep(NIGHT_FROM_DEG, NIGHT_FULL_DEG, sun.elevationDeg);
  const moonUp = smoothstep(MOON_RISEN_DEG, MOON_HIGH_DEG, moon.elevationDeg);
  out.sunDir.x = sun.x;
  out.sunDir.y = sun.y;
  out.sunDir.z = sun.z;
  out.moonDir.x = moon.x;
  out.moonDir.y = moon.y;
  out.moonDir.z = moon.z;
  skyFor(sun, c.hour, out);
  out.night = night;
  out.moon = moonLit(sun, moon) * moonUp * night;
  out.warm *= 1 - night;
  out.light = out.light * (1 - (1 - NIGHT_LIGHT) * night) + MOON_LIGHT * out.moon;
  // once the sun gives no direct light, the shadows and the glow are the moon's: the switch is unseen, as the
  // moonlight starts at 0 and the sun's glow has faded out just before it
  if (out.sun <= 0) {
    aim(moon.x, moon.y, moon.z, out);
    out.glow = Math.min(1, MOON_GLOW_PER_LIGHT * out.moon);
  } else out.glow = smoothstep(NIGHT_FROM_DEG, SUN_GLOW_FULL_DEG, sun.elevationDeg);
  return out;
}

/** A moment on the game's own day: the hour between DAWN_H and DUSK_H by day, or how far through the night's skip. */
export interface GameMoment {
  hour: number;
  night: number;
}

// A real date's sunrise and sunset, as the hours the sun crosses NIGHT_FROM_DEG, where the real night starts and ends.
// At Vrigstad's latitude the sun crosses it twice every day of the year. Worked out once a date, not every frame.
const EDGE_SCAN_H = 0.25,
  EDGE_HALVINGS = 20; // about 0.1 s apart from a quarter of an hour
const _edge: SunPosition = { x: 0, y: 1, z: 0, elevationDeg: 90 };
const edges = { year: 0, day: 0, utcOffsetH: 0, rise: DAWN_H, set: DUSK_H, lowest: 0, deepest: 1 };
const nightAt = (real: RealDate, hour: number) =>
  smoothstep(NIGHT_FROM_DEG, NIGHT_FULL_DEG, sunAt(real.day, hour, _edge, real.utcOffsetH).elevationDeg);
const isDay = (real: RealDate, hour: number) =>
  sunAt(real.day, hour, _edge, real.utcOffsetH).elevationDeg >= NIGHT_FROM_DEG;
/** the hour between `a` and `b` where isDay turns, when it differs at the two */
function turnBetween(real: RealDate, a: number, b: number) {
  const atA = isDay(real, a);
  for (let i = 0; i < EDGE_HALVINGS; i++) {
    const m = (a + b) / 2;
    if (isDay(real, m) === atA) a = m;
    else b = m;
  }
  return (a + b) / 2;
}
function dayEdgesOf(real: RealDate) {
  if (edges.year === real.year && edges.day === real.day && edges.utcOffsetH === real.utcOffsetH) return edges;
  let noonH = 12,
    highest = -90;
  for (let h = 0; h <= DAY_H; h += EDGE_SCAN_H) {
    const e = sunAt(real.day, h, _edge, real.utcOffsetH).elevationDeg;
    if (e > highest) [highest, noonH] = [e, h];
  }
  Object.assign(edges, {
    year: real.year,
    day: real.day,
    utcOffsetH: real.utcOffsetH,
    rise: isDay(real, 0) ? 0 : turnBetween(real, 0, noonH),
    set: isDay(real, DAY_H) ? DAY_H : turnBetween(real, noonH, DAY_H),
    lowest: (noonH + DAY_H / 2) % DAY_H, // the sun's lowest, where the evening's half of the night meets the morning's
  });
  // how deep the night gets, under 1 on a summer night that never gets fully dark
  edges.deepest = nightAt(real, edges.lowest);
  return edges;
}

/** The hours (local, 0 to 24) the sun of a real date rises and sets, as the light has them: 0 and 24 on a day it
 * never sets. Kept for the last date asked, so a caller each step costs nothing. */
export const sunHoursOf = (real: RealDate): Readonly<{ rise: number; set: number }> => dayEdgesOf(real);

/**
 * The clock's moment on the game's own day, for what follows that day and its skip (the birds' chorus, ambience.ts).
 * A real clock's sunrise to sunset is spread over DAWN_H–DUSK_H, and its night (the sky's `night`, 0 → 1 → 0) is
 * run through the skip, scaled to the date's deepest: 0 → ½ in the evening, ½ → 1 in the morning, so a real dawn and dusk meet the day smoothly in
 * every season. Writes into `out`.
 */
export function gameMomentOf<T extends GameMoment>(c: DayClock, out: T): T {
  if (!c.real) {
    out.hour = c.hour;
    out.night = c.night;
    return out;
  }
  const { rise, set, lowest, deepest } = dayEdgesOf(c.real);
  const night = nightAt(c.real, c.hour);
  if (night <= 0) {
    out.hour = DAWN_H + clamp((c.hour - rise) / (set - rise), 0, 1) * (DUSK_H - DAWN_H);
    out.night = 0;
  } else {
    out.hour = DUSK_H;
    const sinceSet = (c.hour - set + DAY_H) % DAY_H;
    const half = Math.min(1, night / deepest) / 2;
    out.night = sinceSet < (lowest - set + DAY_H) % DAY_H ? half : 1 - half;
  }
  return out;
}

/** The light for the clock's current time. Writes into `out`. */
export function skyAt(c: DayClock, out: Sky): Sky {
  if (c.real) return realSky(c, c.real, out);
  out.night = 0;
  out.glow = 1;
  out.moon = 0;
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
const REAL_NIGHT_H = 23; // where `time night` puts a real clock: tonight, not the night just gone
// where `time dawn` and `time dusk` put a real clock: this long after the date's sunrise and before its sunset, a low,
// warm sun as the game's own dawn and dusk were, rather than 05:00 and 19:00, which are black night in winter
const REAL_EDGE_H = 1;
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

/** An hour inside the day, as 16.5, 16,5 or 16:30: the console's `time`, and `url time=`. A real clock takes any hour. */
export function clockTime<N extends string>(name: N, min = DAWN_H, max = DUSK_H) {
  const hour = num(name, { min, max }); // for its parsing and its range error
  return arg(name, w => {
    const clock = /^(\d{1,2}):([0-5]\d)$/.exec(w);
    return hour.parse(clock ? String(Number(clock[1]) + Number(clock[2]) / 60) : w);
  });
}

/** The line the Time settings and the console's `time` give a guest in a room: the time is the host's. */
export const HOST_SETS_TIME = 'In a room, the host sets the time of day.';

/** Why `time` didn't change the clock, by name (`outcome.code`). */
const TIME_REFUSAL = { HELD: 'time-held' } as const;

/**
 * Where a `time` line comes from that a held clock passes over rather than refuses: a macro's (a mode's setup) and a
 * link's, whose later lines would otherwise never run. One the player gives is refused.
 */
const PASSED_SOURCES: readonly CallSource[] = ['script', 'url'];

function clockLine(c: DayClock, pace: DayPace): string {
  const at = c.night > 0 ? `night, ${Math.round(c.night * 100)}% through` : clockText(c.hour);
  if (pace.real && pace.running) return `Time: ${at}, Swedish time.`;
  // the speed shows while held too, so `time speed 20` on a held clock says it was taken
  return `Time: ${at}, ${pace.running ? 'running' : 'held'} at ${pace.speed}×.`;
}

/**
 * The dev console's `time`: `time 16:30` jumps to an hour of the day, `time night` to the middle of the night skip,
 * `time hold` and `time run` stop and start the clock, and `time speed 20` runs it that many times faster. `applyLight` runs
 * after a jump, so the light follows while the clock is held; `changed` after anything the command changes, so the pause
 * menu's Time settings show it. While `heldWhy` gives a reason (a guest in a room, whose time is the host's), every
 * change is refused with it, or from a macro or a link passed over as done with it, and `time` alone still says where
 * the clock is.
 */
export function registerDayCommands(
  commands: Pick<Commands, 'register'>,
  c: DayClock,
  pace: DayPace,
  applyLight: () => void,
  changed: () => void = () => {},
  heldWhy: () => string | null = () => null,
) {
  // while the game holds the clock: the refusal for a line the player gave, or for a script's or a link's the clock as
  // it is with the reason, as done, so a mode's macro that starts with `time noon` still sets up the rest; null while
  // it's this player's to change
  const held = ({ source }: Call) => {
    const why = heldWhy();
    if (why === null) return null;
    return PASSED_SOURCES.includes(source) ? `${clockLine(c, pace)} ${why}` : refuse(TIME_REFUSAL.HELD, why);
  };
  // a line saying where the clock is, once whoever shows the clock has heard of the change
  const told = () => {
    changed();
    return clockLine(c, pace);
  };
  const setRunning = (running: boolean, call: Call) => {
    const no = held(call);
    if (no) return no;
    pace.running = running;
    return told();
  };
  // a real clock takes any hour, and `time night` is late tonight; jumping or changing the speed leaves Swedish time
  const lastHour = c.real ? DAY_H : DUSK_H;
  const firstHour = c.real ? 0 : DAWN_H;
  const momentAt = (m: Moment) => {
    if (!c.real) return MOMENT_AT[m];
    if (m === MOMENTS.NIGHT) return { hour: REAL_NIGHT_H, night: 0 };
    if (m === MOMENTS.NOON) return MOMENT_AT[m];
    const { rise, set } = dayEdgesOf(c.real);
    return { hour: m === MOMENTS.DAWN ? rise + REAL_EDGE_H : set - REAL_EDGE_H, night: 0 };
  };
  const realCommand = command({
    help: 'follow Swedish time again',
    args: [],
    run: (_, call) => {
      const no = held(call);
      if (no) return no;
      pace.real = true;
      pace.speed = 1;
      return setRunning(true, call);
    },
  });
  commands.register(
    'time',
    group({
      help: 'show or set the time of day, hold the clock, or speed it up',
      details: c.real
        ? `The clock keeps Swedish time. dawn and dusk are ${REAL_EDGE_H} h after today's sunrise and before its sunset, night is ${REAL_NIGHT_H}:00. An hour or a speed leaves Swedish time: the clock then runs on the game's time, and on real time while paused, and falls behind below 15 fps, until time real.`
        : `The night is a ${NIGHT_S} s skip from dusk to dawn: night jumps to its middle. The clock runs on the game's time, and on real time while paused, and falls behind below 15 fps.`,
      examples: ['time', 'time 16:30', 'time dusk', 'time hold', 'time speed 20'],
      args: [
        optional(
          described(
            either('when', clockTime('hour', firstHour, lastHour), choice('moment', MOMENT_NAMES)),
            `an hour from ${firstHour} to ${lastHour}, as 16.5 or 16:30, or ${MOMENT_NAMES.join(', ')}`,
          ),
        ),
      ],
      run: ({ when }, call) => {
        if (when !== undefined) {
          const no = held(call);
          if (no) return no;
          const at = typeof when === 'number' ? { hour: Math.min(when, LAST_HOUR), night: 0 } : momentAt(when);
          pace.real = false;
          c.hour = at.hour;
          c.night = at.night;
          applyLight();
          return told();
        }
        return clockLine(c, pace);
      },
      subcommands: {
        hold: command({ help: 'stop the clock where it is', args: [], run: (_, call) => setRunning(false, call) }),
        run: command({ help: 'let the clock run again', args: [], run: (_, call) => setRunning(true, call) }),
        speed: command({
          help: 'run the clock this many times faster',
          examples: ['time speed 20', 'time speed 1'],
          args: [num('factor', { min: MIN_SPEED, max: MAX_SPEED })],
          run: ({ factor }, call) => {
            const no = held(call);
            if (no) return no;
            pace.speed = factor;
            pace.real = false;
            return told();
          },
        }),
        ...(c.real ? { real: realCommand } : {}),
      },
    }),
  );
}
