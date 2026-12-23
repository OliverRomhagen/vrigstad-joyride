// When the red hurt flash shows (hud.ts), and how strong: no sooner than HURT_FLASH_GAP_MS after the last, so hits on
// every beat (the bass cannon's) or from several at once never flash more than three times a second (WCAG 2.3.1),
// unless a harder hurt comes inside that time: a big crash right after a scratch still shows.

/** red flashes come at least this far apart (ms): under three a second */
export const HURT_FLASH_GAP_MS = 340;
/** inside the gap, a flash this much stronger (in opacity, 0 to 1) than the one showing takes its place: two at most
 * before full strength, so a run of ever harder hits can't flash on every one */
const STRONGER_BY = 0.2;

/** The last flash: when it started (ms) and how strong it was (opacity, 0 to 1). */
export interface HurtFlash {
  atMs: number;
  opacity: number;
}

/** How strong a flash for a hurt of `n` health is (opacity, 0 to 1): stronger for a harder hurt. */
export function hurtFlashOpacity(n: number): number {
  return Math.min(1, 0.45 + n / 40);
}

/** The flash to show for a hurt of `n` health at `nowMs`, after `last`; null for none. */
export function nextHurtFlash(n: number, nowMs: number, last: HurtFlash): HurtFlash | null {
  const opacity = hurtFlashOpacity(n);
  if (nowMs - last.atMs < HURT_FLASH_GAP_MS && opacity < last.opacity + STRONGER_BY) return null;
  return { atMs: nowMs, opacity };
}
