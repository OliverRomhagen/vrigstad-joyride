// Toasts raised while a screen pauses the game (the menu, the bag, the map, build mode): the HUD stands still then, and a
// screen reader may skip what it writes under the screen, so each waits and shows, timed and read out, once the game runs.

/** how many held toasts are kept: past it the oldest goes, as the newest says most about now */
export const MAX_HELD_TOASTS = 3;

/** A toast as Hud.toast takes it. */
export interface HeldToast {
  msg: string;
  secs?: number;
  cls?: string;
}

/** Keeps a toast raised while paused, after those raised before it. */
export function holdToast(held: HeldToast[], t: HeldToast) {
  held.push(t);
  if (held.length > MAX_HELD_TOASTS) held.shift();
}

/** The next held toast to show, taken off the list: only once the game runs and the toast on screen has ended. */
export function nextHeldToast(held: HeldToast[], paused: boolean, toasting: boolean): HeldToast | undefined {
  return paused || toasting ? undefined : held.shift();
}
