// How busy the village is at each hour (#1779): the crowd's size follows the day, as GTA V's population cycle does.
// Plain data and functions, on the hours of the game's clock (hourOf in day-cycle.ts), which run through the night.
// Opening hours (opening-hours.ts) say whether a place is open; a crowd needs a level, so its hours are a curve.

/**
 * A crowd's size over the day: [hour, multiplier] points in order of hour, 0 to 24, read in a straight line between
 * them and round midnight from the last point back to the first. 1 is the crowd the area's buildings and places give.
 */
export type CrowdHours = readonly (readonly [hour: number, multiplier: number])[];

// Both are 1 at 10:00, when the game starts, so the first crowd a player meets is the one it always was.

/** The village away from its squares: up with the morning, a little busier at lunch and after work, home by dusk. */
export const VILLAGE_CROWD: CrowdHours = [
  [5, 0.25],
  [7, 0.6],
  [10, 1],
  [12, 1.15],
  [14, 0.9],
  [16.5, 1.1],
  [18, 0.75],
  [19, 0.4],
  [23, 0.1],
];

/** Torget: nearly empty at dawn, full around lunch and again late in the afternoon, emptying before dusk. */
export const TORGET_CROWD: CrowdHours = [
  [5, 0.15],
  [8, 0.55],
  [10, 1],
  [12, 1.4],
  [13.5, 1.05],
  [16.5, 1.3],
  [18, 0.6],
  [19, 0.3],
  [23, 0.05],
];

/** The multiplier on a crowd with these hours at `hour` (0 to 24). */
export function crowdAt(hours: CrowdHours, hour: number): number {
  const last = hours.length - 1;
  for (let i = 0; i < last; i++) {
    const [h0, m0] = hours[i],
      [h1, m1] = hours[i + 1];
    if (hour >= h0 && hour < h1) return m0 + ((m1 - m0) * (hour - h0)) / (h1 - h0);
  }
  // round midnight, from the last point to the first one the next day
  const [h0, m0] = hours[last],
    [h1, m1] = hours[0],
    span = h1 + 24 - h0,
    since = hour >= h0 ? hour - h0 : hour + 24 - h0;
  return m0 + ((m1 - m0) * since) / span;
}
