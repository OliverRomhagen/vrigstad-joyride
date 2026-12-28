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

it('keeps a short toast’s own time, however quick', () => {
  expect(toastSecsFor('Tre…', 0.95)).toBe(0.95); // the range's count
  expect(toastSecsFor('Skrap, skrap, skrap…', 1.5)).toBe(1.5);
  expect(toastSecsFor('Du siktar på Lasse…', 0.4)).toBe(0.4); // hot potato's aim, for what's left of the hold
  expect(toastSecsFor('x'.repeat(37), 2)).toBe(2); // read within the 3.5 s a toast with no time gets
  expect(toastSecsFor('Kort.', 8)).toBe(8);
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
