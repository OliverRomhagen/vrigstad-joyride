// How busy the village is at each hour (#1779): the crowd's size follows the day, as GTA V's population cycle does.
// Plain data and functions, on the hours of the game's clock (hourOf in day-cycle.ts), which run through the night.
// Opening hours (opening-hours.ts) say whether a place is open; a crowd needs a level, so its hours are a curve.

/**
 * A crowd's size over the day: [hour, multiplier] points in order of hour, 0 to 24, read in a straight line between
 * them and round midnight from the last point back to the first. 1 is the crowd the area's buildings and places give.
 */
export type CrowdHours = readonly (readonly [hour: number, multiplier: number])[];

// The game keeps Swedish time, so a player can start at any hour. Each curve has a floor at 02:00, so the night stays
// quiet until dawn instead of filling up again after the last evening point.

/** The village away from its squares: up with the morning, a little busier at lunch and after work, home by dusk. */
export const VILLAGE_CROWD: CrowdHours = [
  [2, 0.05],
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

/**
 * Torget: nearly empty at dawn, full around lunch and again late in the afternoon, emptying before dusk.
 * Torget's buildings already make it about 1.27 times as busy as the crowd's cap allows (NPC_MAX in pedestrians.ts),
 * so a multiplier above about 0.79 shows as a full square. These are set so that only the lunch peak meets the cap:
 * about 32 people at 10:00, 42 at noon and 40 at 16:30. Measure them again if Torget's density changes.
 */
export const TORGET_CROWD: CrowdHours = [
  [2, 0.02],
  [5, 0.15],
  [8, 0.45],
  [10, 0.6],
  [12, 0.8],
  [13.5, 0.6],
  [16.5, 0.75],
  [18, 0.45],
  [19, 0.3],
  [23, 0.05],
];

/**
 * Slättsjöbadet's bathers (#2602), as a share of the most there are (BATHERS_MAX in bathers.ts), not of a crowd the
 * buildings give: nobody before the morning warms up, all of them from lunch through the afternoon, the last gone by
 * late evening. Starting values, from the issue.
 */
export const SLATTSJON_CROWD: CrowdHours = [
  [2, 0],
  [8, 0],
  [10, 0.3],
  [12, 0.8],
  [13, 1],
  [16.5, 1],
  [18, 0.6],
  [20, 0.2],
  [22, 0],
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

/** A place with hours of its own, such as Torget: they apply in full within r metres of (x, z). */
export interface CrowdZone {
  x: number;
  z: number;
  r: number;
  hours: CrowdHours;
}

/** beyond a zone's r, its hours give way to the village's over this many metres */
export const ZONE_FADE_M = 150;

/** The multiplier on the crowd at (x, z) at `hour`: the village's hours, giving way to a zone's near it. */
export function crowdMultiplierAt(zones: readonly CrowdZone[], x: number, z: number, hour: number): number {
  let m = crowdAt(VILLAGE_CROWD, hour);
  for (const o of zones) {
    const w = Math.min(1, Math.max(0, 1 - (Math.hypot(o.x - x, o.z - z) - o.r) / ZONE_FADE_M));
    if (w > 0) m += (crowdAt(o.hours, hour) - m) * w;
  }
  return m;
}
