// When a place is open: one rule for every place that keeps hours (#688). Plain data and functions, on the hours of the game's clock
// (hourOf in day-cycle.ts), which run through the night.

import { clockText, DAWN_H, type RealDate } from './day-cycle';

/**
 * A place's hours, 0 to 24 on the clock. Closing before it opens means it is open over midnight: 20 to 4. Open all day is 0 to 24:
 * opening and closing at the same hour means it never opens.
 */
export interface OpeningHours {
  readonly opensH: number;
  readonly closesH: number;
}

/** When Skroten is open. */
export const SKROTEN_HOURS: OpeningHours = { opensH: 8, closesH: 17 };

/**
 * When Galne Gunnar keeps the range's pavilion, as the arena's gateway (gillet-host.ts): the guild's day. He shuts it at
 * 18:00, an hour before the kiosk's night side opens, so on a summer evening you see him walk home to the club's cottage
 * in daylight.
 */
export const GILLET_HOURS: OpeningHours = { opensH: 8, closesH: 18 };

/** When the kiosk is open on its day side: from dawn until the keeper rolls the shutter down at 17:00. */
export const KIOSK_HOURS: OpeningHours = { opensH: DAWN_H, closesH: 17 };

/**
 * When the kiosk keeps its night side (#717): an hour after it shut, through the night skip to dawn. The day's light
 * holds until 19:00 and the night itself passes in seconds, so "after dark" starts a little early, or a player would
 * barely catch it. Between the two it stands shut; the night sale (#717) puts a knock on the wall there.
 */
export const KIOSK_NIGHT_HOURS: OpeningHours = { opensH: 18, closesH: DAWN_H };

/**
 * When Permanenten, the hair salon on Torget (shop-door.ts), is open: a village salon's day, every day, as OpenStreetMap
 * has no hours for it. Outside them its door is locked from outside and its lamps are out.
 */
export const SALON_HOURS: OpeningHours = { opensH: 9, closesH: 18 };

/**
 * When Nya Gondola, the pizzeria by the main road, is open: 11:00 to 21:00 every day, the hours the listings give the real
 * pizzeria there (Verona, Jönköpingsvägen 4) on most days. They differ on the rest, and one shuts it on Mondays; the game
 * keeps one span for every day, as the salon does. Outside them its door is locked from outside and its lamps are out.
 */
export const PIZZERIA_HOURS: OpeningHours = { opensH: 11, closesH: 21 };

// an hour as a Swede says it: 8 on the hour, 8.30 for half past
const spokenHour = (h: number) => (Number.isInteger(h) ? String(h) : clockText(h).replace(/^0/, '').replace(':', '.'));

/** What whoever keeps a place says when you come outside its hours: it's shut, and when it's open. Every place that
 * keeps hours turns you away with it; how each shuts (Skroten's gate, the kiosk's shutter) is its own. */
export const closedLine = ({ opensH, closesH }: OpeningHours) =>
  '”Dä ä stängt. Ja har öppet ' + spokenHour(opensH) + ' te ' + spokenHour(closesH) + '.”';

/** Whether a place with these hours is open at `hour`: from the moment it opens until the moment it closes. */
export function isOpenAt({ opensH, closesH }: OpeningHours, hour: number): boolean {
  return opensH <= closesH ? hour >= opensH && hour < closesH : hour >= opensH || hour < closesH;
}

/** The days of the week, as a date's getUTCDay counts them: Sunday is 0. */
export const Weekday = {
  SUNDAY: 0,
  MONDAY: 1,
  TUESDAY: 2,
  WEDNESDAY: 3,
  THURSDAY: 4,
  FRIDAY: 5,
  SATURDAY: 6,
} as const;
export type Weekday = (typeof Weekday)[keyof typeof Weekday];
const DAYS_A_WEEK = 7,
  DAY_MS = 24 * 3600 * 1000;

/** A place whose hours change with the day of the week: one OpeningHours a day, by Weekday, Sunday first. */
export type WeekHours = readonly OpeningHours[];

/**
 * When Hemköp at Torget 5 is open, as OpenStreetMap has it: "Mo-Fr 09:00-19:00; Sa 09:00-17:00; Su 11:00-15:00".
 */
export const HEMKOP_HOURS: WeekHours = [
  { opensH: 11, closesH: 15 },
  ...Array.from({ length: 5 }, () => ({ opensH: 9, closesH: 19 })),
  { opensH: 9, closesH: 17 },
];

/**
 * The day of the week a real clock's date falls on. The game's own day (a clock with no real date, ?cycle= and the tests)
 * has no date: it is a Monday, an ordinary weekday.
 */
export function weekdayOf(real: RealDate | undefined): Weekday {
  if (!real) return Weekday.MONDAY;
  // days since 1 January 1970, a Thursday; Date.UTC is a number, so asking every frame makes no garbage
  const days = Math.floor(Date.UTC(real.year, 0, real.day) / DAY_MS);
  return ((((days + Weekday.THURSDAY) % DAYS_A_WEEK) + DAYS_A_WEEK) % DAYS_A_WEEK) as Weekday;
}

/** Whether a place with these week's hours is open on `weekday` at `hour`. */
export const isOpenOn = (week: WeekHours, weekday: Weekday, hour: number) => isOpenAt(week[weekday]!, hour);

/**
 * When a place that is shut now opens next: in how many days (0 later today, 1 tomorrow) and at what hour. Null for a
 * place that never opens.
 */
export function nextOpening(
  week: WeekHours,
  weekday: Weekday,
  hour: number,
): { inDays: number; opensH: number } | null {
  for (let inDays = 0; inDays <= DAYS_A_WEEK; inDays++) {
    const { opensH, closesH } = week[(weekday + inDays) % DAYS_A_WEEK]!;
    if (opensH === closesH) continue;
    if (inDays > 0 || hour < opensH) return { inDays, opensH };
  }
  return null;
}
