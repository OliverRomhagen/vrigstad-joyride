import { describe, expect, it } from 'vitest';
import { HURT_FLASH_GAP_MS, hurtFlashOpacity, nextHurtFlash } from '#game/hurt-flash';

const none = { atMs: -Infinity, opacity: 0 };

describe('nextHurtFlash', () => {
  it('flashes the first hurt, stronger for a harder one', () => {
    expect(nextHurtFlash(2, 1000, none)).toEqual({ atMs: 1000, opacity: hurtFlashOpacity(2) });
    expect(hurtFlashOpacity(30)).toBeGreaterThan(hurtFlashOpacity(2));
  });

  it('skips a hurt as hard inside the gap, and flashes it once the gap has passed', () => {
    const last = nextHurtFlash(5, 1000, none)!;
    expect(nextHurtFlash(5, 1000 + HURT_FLASH_GAP_MS - 1, last)).toBeNull();
    expect(nextHurtFlash(5, 1000 + HURT_FLASH_GAP_MS, last)).not.toBeNull();
  });

  it('shows a big crash right after a scratch, in its place', () => {
    const scratch = nextHurtFlash(1, 1000, none)!;
    expect(nextHurtFlash(30, 1050, scratch)).toEqual({ atMs: 1050, opacity: 1 });
  });

  it('keeps a run of ever harder hits from flashing on every one', () => {
    let last = none,
      flashes = 0;
    for (let i = 0; i < 20; i++) {
      const next = nextHurtFlash(1 + i, 1000 + i * 15, last); // a hurt a point harder every 15 ms, all inside one gap
      if (next) {
        last = next;
        flashes++;
      }
    }
    expect(flashes).toBeLessThanOrEqual(3);
  });
});
