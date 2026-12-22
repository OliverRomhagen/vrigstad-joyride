// Which windows have a light on at night: a hash of where each window is, so the same windows are lit on every visit and
// nothing here uses rnd(), and when they go out: one by one as the village goes to bed (#1353). Plain data and functions, so the rules can ask too; render/lit-windows.ts draws the panes.

/** the share of windows that have a light on */
export const LIT_SHARE = 0.3;
/** and of shopfronts (#1660): most shops leave the light on behind the glass all night, a few are dark */
export const LIT_SHOP_SHARE = 0.8;

/** A number from 0 to 1 from where a window is: its house's middle (x, z) and which window it is there. The same every time. */
export function windowRoll(x: number, z: number, window: number): number {
  const v = Math.sin(x * 12.9898 + z * 78.233 + window * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * How many of the lit windows are still on, by the hour (0 to 24, from noon on): all of them until the evening is late, a few
 * through the night, and all again once people are up, which in winter is before it is light. Straight lines in between.
 */
const ON_BY_HOUR: readonly (readonly [hoursPastNoon: number, share: number])[] = [
  [9, 1], // 21:00
  [10.5, 0.7],
  [12, 0.3], // midnight
  [13.5, 0.1],
  [17, 0.1], // 05:00
  [18.5, 0.7],
  [19.5, 1], // 07:30
];

/** The share (0 to 1) of the lit windows that are on at `hour` on the game's clock, 0 to 24 (hourOf in day-cycle.ts). */
export function onShareAt(hour: number): number {
  const h = (hour + 12) % 24;
  for (let i = 1; i < ON_BY_HOUR.length; i++) {
    const [h0, s0] = ON_BY_HOUR[i - 1],
      [h1, s1] = ON_BY_HOUR[i];
    if (h >= h0 && h <= h1) return s0 + ((s1 - s0) * (h - h0)) / (h1 - h0);
  }
  return 1;
}

/**
 * How early a lit window goes out, 0 to 1, from its windowRoll: it is on while onShareAt is above this, so one near 1 goes
 * out first and comes on last, and one near 0 is on all night.
 */
export const bedtimeOf = (roll: number) => (roll * 1e2) % 1;
