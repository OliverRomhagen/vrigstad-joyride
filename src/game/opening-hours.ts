// When a place is open: one rule for every place that keeps hours (#688). Plain data and functions, on the hours of the game's clock
// (hourOf in day-cycle.ts), which run through the night.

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
 * When the kiosk keeps its night side (#717): from the evening, an hour before the day ends at 19:00, through the night
 * skip to dawn. The day's light holds until 19:00 and the night itself passes in seconds, so "after dark" starts a little
 * early, or a player would barely catch it. The night sale (#717) may move it.
 */
export const KIOSK_NIGHT_HOURS: OpeningHours = { opensH: 18, closesH: 5 };

/** Whether a place with these hours is open at `hour`: from the moment it opens until the moment it closes. */
export function isOpenAt({ opensH, closesH }: OpeningHours, hour: number): boolean {
  return opensH <= closesH ? hour >= opensH && hour < closesH : hour >= opensH || hour < closesH;
}
