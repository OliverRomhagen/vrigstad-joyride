// Which windows have a light on at night: a hash of where each window is, so the same windows are lit on every visit and
// nothing here uses rnd(). Plain data and functions, so the rules can ask too; render/lit-windows.ts draws the panes.

/** the share of windows that have a light on */
export const LIT_SHARE = 0.3;

/** A number from 0 to 1 from where a window is: its house's middle (x, z) and which window it is there. The same every time. */
export function windowRoll(x: number, z: number, window: number): number {
  const v = Math.sin(x * 12.9898 + z * 78.233 + window * 37.719) * 43758.5453;
  return v - Math.floor(v);
}
