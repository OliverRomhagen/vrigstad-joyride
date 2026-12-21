import { describe, expect, it } from 'vitest';
import { KioskSide } from '#game/cast/kiosk-keeper';
import { KIOSK_GREETING_LINES, KIOSK_PLAIN_GREETING, KioskVisit, KioskVisits } from '#game/kiosk-visits';
import { makeRnd } from '#world/random';

const NOT_WANTED = false;
const WANTED = true;

describe('the kiosk keeper greeting you back', () => {
  it('greets the first visit with her everyday line', () => {
    expect(new KioskVisits().greet(NOT_WANTED)).toBe(KIOSK_PLAIN_GREETING);
  });

  it('knows you on the 2nd and 3rd visit, and as a regular from the 4th', () => {
    const v = new KioskVisits();
    expect([1, 2, 3, 4, 5].map(() => v.visit(NOT_WANTED))).toEqual(['first', 'again', 'again', 'regular', 'regular']);
  });

  it('says a line from the right list', () => {
    const v = new KioskVisits();
    v.greet(NOT_WANTED);
    expect(KIOSK_GREETING_LINES[KioskVisit.AGAIN]).toContain(v.greet(NOT_WANTED));
  });

  it('gives a regular the plain greeting every other time, so she is not needy', () => {
    const v = new KioskVisits();
    for (let i = 0; i < 3; i++) v.greet(NOT_WANTED);
    const regular = [0, 1, 2, 3].map(() => v.greet(NOT_WANTED));
    expect(KIOSK_GREETING_LINES[KioskVisit.REGULAR]).toContain(regular[0]);
    expect(regular[1]).toBe(KIOSK_PLAIN_GREETING);
    expect(KIOSK_GREETING_LINES[KioskVisit.REGULAR]).toContain(regular[2]);
    expect(regular[3]).toBe(KIOSK_PLAIN_GREETING);
  });

  it('notices the sirens when you come while wanted, whatever the visit', () => {
    const v = new KioskVisits();
    expect(v.visit(WANTED)).toBe(KioskVisit.AFTER_TROUBLE);
    for (let i = 0; i < 4; i++) v.visit(NOT_WANTED);
    expect(v.visit(WANTED)).toBe(KioskVisit.AFTER_TROUBLE);
  });

  it('asks about the night once, after her night side came round between two visits', () => {
    const v = new KioskVisits();
    v.visit(NOT_WANTED);
    v.see(KioskSide.SHUT);
    v.see(KioskSide.NIGHT);
    v.see(KioskSide.DAY);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.AFTER_NIGHT);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.AGAIN);
  });

  it('asks nothing about a night that came before your first visit', () => {
    const v = new KioskVisits();
    v.see(KioskSide.NIGHT);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.FIRST);
  });

  it('never says the same line twice in a row', () => {
    const v = new KioskVisits(() => 0); // a stream that always picks the first line
    v.greet(WANTED);
    const lines = [0, 1, 2, 3, 4, 5].map(() => v.greet(WANTED));
    for (let i = 1; i < lines.length; i++) expect(lines[i]).not.toBe(lines[i - 1]);
  });

  it('rolls only on the stream it is given, once per line it picks', () => {
    let rolls = 0;
    const own = makeRnd(1);
    const v = new KioskVisits(() => {
      rolls++;
      return own();
    });
    for (let i = 0; i < 3; i++) v.greet(NOT_WANTED); // first, again, again: a line each
    v.greet(NOT_WANTED); // the first regular visit: a line
    v.greet(NOT_WANTED); // the plain greeting: no roll
    expect(rolls).toBe(4);
  });

  it('makes a stream of its own when none is given, so the game stream is untouched', () => {
    const game = makeRnd(57355),
      fresh = makeRnd(57355);
    game();
    fresh();
    const v = new KioskVisits();
    for (let i = 0; i < 10; i++) v.greet(i % 3 === 0);
    expect(game()).toBe(fresh());
  });

  it('puts no markup in her lines, as the menu plate takes its title as HTML', () => {
    for (const line of Object.values(KIOSK_GREETING_LINES).flat()) expect(line).not.toMatch(/[<&]/);
  });
});
