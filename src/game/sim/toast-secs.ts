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
 * How long (s) a toast given `secs` stays up: its own time, unless it's too long to read within the 3.5 s a toast with
 * no time gets, when it stays up long enough to read. A short one keeps its time, so a quick one (the range's count,
 * the trisslott's scratching) stays quick. No time, or 0, times it by its length.
 */
export const toastSecsFor = (msg: string, secs?: number) => {
  const read = toastSecs(msg);
  return !secs ? read : read > TOAST_MIN_S ? Math.max(secs, read) : secs;
};
