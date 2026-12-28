import { expect, it } from 'vitest';
import { RadioEvent, radioLines, withRadio } from '#game/sim/police-radio';
import { toastSecs, toastSecsFor } from '#game/sim/toast-secs';

it('keeps a toast up long enough to read, between 3.5 and 8 s', () => {
  expect(toastSecs('Kort.')).toBe(3.5);
  expect(toastSecs('x'.repeat(60))).toBe(5); // 1 s and 60 characters at 15 a second
  expect(toastSecs('x'.repeat(400))).toBe(8);
});

it('times a toast with no time of its own, or a time of 0, by its length', () => {
  expect(toastSecsFor('Kort.')).toBe(3.5);
  expect(toastSecsFor('x'.repeat(60), 0)).toBe(5);
});

it('keeps a short toast with a quicker time of its own up long enough to read', () => {
  expect(toastSecsFor('Tre…', 0.95)).toBeCloseTo(1 + 4 / 15); // the range's count, replaced by its next word anyway
  expect(toastSecsFor('Skicka vidare innan dä smäller!', 2)).toBeCloseTo(1 + 31 / 15); // hot potato's start, was 2 s
  expect(toastSecsFor('Du siktar på Lasse…', 0.4)).toBeCloseTo(1 + 19 / 15); // hot potato's aim, replaced by the throw
  expect(toastSecsFor('x'.repeat(37), 2)).toBeCloseTo(1 + 37 / 15);
});

it('keeps a toast’s own time when it is longer than the time to read it', () => {
  expect(toastSecsFor('Kort.', 8)).toBe(8);
  expect(toastSecsFor('Tre…', 2)).toBe(2);
});

it('keeps a long toast with a short time of its own up long enough to read, up to 8 s', () => {
  const police = 'The police can see you. Get further ahead of them before you go inside.'; // 71 characters
  expect(toastSecsFor(police, 3)).toBeCloseTo(1 + 71 / 15);
  expect(toastSecsFor('x'.repeat(400), 3)).toBe(8);
  expect(toastSecsFor('x'.repeat(60), 6)).toBe(6); // a longer time of its own stands
});

it('keeps a police radio message up longer than the old fixed 3.5 s, even if given that time again', () => {
  for (const line of radioLines(RadioEvent.LOST).noStreet) {
    const msg = withRadio('You lost them.', line); // the police's shortest message (police.ts), the radio's line after it
    expect(toastSecsFor(msg)).toBeGreaterThan(3.5);
    expect(toastSecsFor(msg, 3.5)).toBeGreaterThan(3.5);
  }
});
