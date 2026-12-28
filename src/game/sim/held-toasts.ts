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

/**
 * Keeps the toast that was still on screen when a new one is raised while paused, ahead of those held, for the time it
 * had left: shown over, it would otherwise be lost. It's the oldest, so it goes first when the newer ones pass the cap.
 */
export function holdRunningToast(held: HeldToast[], t: HeldToast) {
  held.unshift(t);
  if (held.length > MAX_HELD_TOASTS) held.shift();
}

/** The next held toast to show, taken off the list: only once the game runs and the toast on screen has ended. */
export function nextHeldToast(held: HeldToast[], paused: boolean, toasting: boolean): HeldToast | undefined {
  return paused || toasting ? undefined : held.shift();
}

/** Takes a held toast off the list unshown; false when it isn't held. */
export function dropHeldToast(held: HeldToast[], msg: string): boolean {
  const i = held.findIndex(t => t.msg === msg);
  if (i >= 0) held.splice(i, 1);
  return i >= 0;
}
