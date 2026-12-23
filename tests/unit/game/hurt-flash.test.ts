import { describe, expect, it } from 'vitest';
import {
  FLASH_WINDOW_MS,
  FLASHES_PER_WINDOW,
  HURT_FLASH_GAP_MS,
  hurtFlashOpacity,
  NO_HURT_FLASH,
  nextHurtFlash,
} from '#game/hurt-flash';
import { makeRnd } from '#world/random';

// the flashes that show for hurts of [n, at ms], in order
function flashesFor(hurts: readonly (readonly [number, number])[]): number[] {
  let last = NO_HURT_FLASH;
  const shown: number[] = [];
  for (const [n, atMs] of hurts) {
    const next = nextHurtFlash(n, atMs, last);
    if (!next) continue;
    last = next;
    shown.push(atMs);
  }
  return shown;
}

// the most flashes that start within any window FLASH_WINDOW_MS long
const mostInAWindow = (shown: readonly number[]) =>
  Math.max(0, ...shown.map(t => shown.filter(u => u >= t && u - t < FLASH_WINDOW_MS).length));

describe('nextHurtFlash', () => {
  it('flashes the first hurt, stronger for a harder one', () => {
    expect(nextHurtFlash(2, 1000, NO_HURT_FLASH)).toMatchObject({ atMs: 1000, opacity: hurtFlashOpacity(2) });
    expect(hurtFlashOpacity(30)).toBeGreaterThan(hurtFlashOpacity(2));
  });

  it('skips a hurt as hard inside the gap, and flashes it once the gap has passed', () => {
    expect(
      flashesFor([
        [5, 1000],
        [5, 1000 + HURT_FLASH_GAP_MS - 1],
      ]),
    ).toEqual([1000]);
    expect(
      flashesFor([
        [5, 1000],
        [5, 1000 + HURT_FLASH_GAP_MS],
      ]),
    ).toHaveLength(2);
  });

  it('shows a big crash right after a scratch, in its place', () => {
    const scratch = nextHurtFlash(1, 1000, NO_HURT_FLASH)!;
    expect(nextHurtFlash(30, 1050, scratch)).toMatchObject({ atMs: 1050, opacity: 1 });
  });

  it('keeps ramps of ever harder hits, again and again, to three flashes in any second', () => {
    const ramp = [1, 10, 19];
    const hurts: [number, number][] = [];
    for (let k = 0; k < 6; k++) for (let i = 0; i < 3; i++) hurts.push([ramp[i], k * 566 + i * 113]);
    expect(mostInAWindow(flashesFor(hurts))).toBeLessThanOrEqual(FLASHES_PER_WINDOW);
  });

  it('never flashes more than three times in any second, whatever the hurts and their timing', () => {
    const rnd = makeRnd(23);
    for (let run = 0; run < 300; run++) {
      const hurts: [number, number][] = [];
      let t = 0;
      for (let i = 0; i < 40; i++) {
        t += Math.floor(rnd() * 400);
        hurts.push([1 + Math.floor(rnd() * 40), t]);
      }
      expect(mostInAWindow(flashesFor(hurts))).toBeLessThanOrEqual(FLASHES_PER_WINDOW);
    }
  });
});
