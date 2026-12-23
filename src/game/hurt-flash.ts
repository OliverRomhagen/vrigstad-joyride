// When the red hurt flash shows (hud.ts), and how strong. Never more than FLASHES_PER_WINDOW in any FLASH_WINDOW_MS
// (WCAG 2.3.1: a full-screen red flash may come at most three times in any second), however the hurts come: on every
// beat (the bass cannon's), from several at once, or ever harder. Within that, flashes come HURT_FLASH_GAP_MS apart,
// unless a harder hurt comes inside the gap: a big crash right after a scratch still shows, in its place.

/** red flashes come at least this far apart (ms), so steady hits flash under three times a second */
export const HURT_FLASH_GAP_MS = 340;
/** inside the gap, a flash this much stronger (in opacity, 0 to 1) than the one showing takes its place */
const STRONGER_BY = 0.2;
/** at most this many flashes start in any window this long (ms), a flash that takes another's place counted too */
export const FLASHES_PER_WINDOW = 3;
export const FLASH_WINDOW_MS = 1000;

/** The flashes so far: when the last started (ms) and how strong it was (opacity, 0 to 1), and when each of the last
 * FLASHES_PER_WINDOW started (ms, oldest first). */
export interface HurtFlash {
  atMs: number;
  opacity: number;
  startsMs: readonly number[];
}

export const NO_HURT_FLASH: HurtFlash = { atMs: -Infinity, opacity: 0, startsMs: [] };

/** How strong a flash for a hurt of `n` health is (opacity, 0 to 1): stronger for a harder hurt. */
export function hurtFlashOpacity(n: number): number {
  return Math.min(1, 0.45 + n / 40);
}

/** The flash to show for a hurt of `n` health at `nowMs`, after `last`; null for none. */
export function nextHurtFlash(n: number, nowMs: number, last: HurtFlash): HurtFlash | null {
  const opacity = hurtFlashOpacity(n),
    starts = last.startsMs;
  if (starts.length >= FLASHES_PER_WINDOW && nowMs - starts[starts.length - FLASHES_PER_WINDOW] < FLASH_WINDOW_MS)
    return null;
  if (nowMs - last.atMs < HURT_FLASH_GAP_MS && opacity < last.opacity + STRONGER_BY) return null;
  return { atMs: nowMs, opacity, startsMs: [...starts.slice(1 - FLASHES_PER_WINDOW), nowMs] };
}
