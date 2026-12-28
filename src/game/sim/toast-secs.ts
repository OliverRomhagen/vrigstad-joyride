// How long a message over the game stays up when nothing else says: long enough to read, also while driving.
import { clamp } from '#world/math';

// a second to notice it plus a reading speed of 15 characters a second, held between these
const TOAST_BASE_S = 1,
  READ_CHARS_PER_S = 15,
  TOAST_MIN_S = 3.5,
  TOAST_MAX_S = 8;
/** How long (s) a toast stays up, by its length. */
export const toastSecs = (msg: string) => clamp(TOAST_BASE_S + msg.length / READ_CHARS_PER_S, TOAST_MIN_S, TOAST_MAX_S);
/**
 * How long (s) a toast given `secs` stays up: its own time, or the time it takes to read if that's longer, up to 8 s, so
 * no message goes before it can be read (#2124). A quick one that the next toast replaces (the range's count, the
 * trisslott's scratching, the hot potato's aim) is replaced as before; only the last one stays a little longer. No
 * time, or 0, times it by its length.
 */
export const toastSecsFor = (msg: string, secs?: number) =>
  !secs ? toastSecs(msg) : Math.max(secs, Math.min(TOAST_BASE_S + msg.length / READ_CHARS_PER_S, TOAST_MAX_S));
