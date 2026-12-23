import { expect, it } from 'vitest';
import { toastSecs } from '#game/sim/toast-secs';

it('keeps a toast up long enough to read, between 3.5 and 8 s', () => {
  expect(toastSecs('Kort.')).toBe(3.5);
  expect(toastSecs('x'.repeat(60))).toBe(5); // 1 s and 60 characters at 15 a second
  expect(toastSecs('x'.repeat(400))).toBe(8);
});
