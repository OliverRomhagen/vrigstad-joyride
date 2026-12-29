// When a place is open: one rule for every place that keeps hours (#688). Plain data and functions, on the hours of the game's clock
// (hourOf in day-cycle.ts), which run through the night.

import { clockText, DAWN_H } from './day-cycle';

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
