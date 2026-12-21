import { describe, expect, it } from 'vitest';
import { KioskSide } from '#game/cast/kiosk-keeper';
import { KIOSK_GREETING_LINES, KIOSK_PLAIN_GREETING, KioskVisit, KioskVisits } from '#game/kiosk-visits';
import { makeRnd } from '#world/random';

const NOT_WANTED = false;
const WANTED = true;
const AWAY = false;
const AT_HATCH = true;

// a step away from her hatch, by day, on a clock without real dates: what makes the next opening a new visit
function walkOff(v: KioskVisits, day: number | null = null) {
  v.see(KioskSide.DAY, AWAY, day);
  v.see(KioskSide.DAY, AT_HATCH, day);
}

describe('the kiosk keeper greeting you back', () => {
  it('greets the first visit with her everyday line', () => {
    expect(new KioskVisits().greet(NOT_WANTED)).toBe(KIOSK_PLAIN_GREETING);
  });

  it('knows you on the 2nd and 3rd visit, and as a regular from the 4th', () => {
    const v = new KioskVisits();
    const kinds = [1, 2, 3, 4, 5].map(() => {
      const k = v.visit(NOT_WANTED);
      walkOff(v);
      return k;
    });
    expect(kinds).toEqual(['first', 'again', 'again', 'regular', 'regular']);
  });

  it('counts nothing when her menu opens again before you have left the hatch', () => {
    const v = new KioskVisits();
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.FIRST);
    v.see(KioskSide.DAY, AT_HATCH, null);
    expect(v.visit(NOT_WANTED)).toBeNull(); // E again, or the plate back after a korv
    expect(v.greet(NOT_WANTED)).toBe(KIOSK_PLAIN_GREETING);
    walkOff(v);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.AGAIN); // the second visit, not the fourth
  });

  it('says a line from the right list', () => {
    const v = new KioskVisits();
    v.greet(NOT_WANTED);
    walkOff(v);
    expect(KIOSK_GREETING_LINES[KioskVisit.AGAIN]).toContain(v.greet(NOT_WANTED));
  });

  it('gives a regular the plain greeting every other time, so she is not needy', () => {
    const v = new KioskVisits();
    for (let i = 0; i < 3; i++) {
      v.greet(NOT_WANTED);
      walkOff(v);
    }
    const regular = [0, 1, 2, 3].map(() => {
      const line = v.greet(NOT_WANTED);
      walkOff(v);
      return line;
    });
    expect(KIOSK_GREETING_LINES[KioskVisit.REGULAR]).toContain(regular[0]);
    expect(regular[1]).toBe(KIOSK_PLAIN_GREETING);
    expect(KIOSK_GREETING_LINES[KioskVisit.REGULAR]).toContain(regular[2]);
    expect(regular[3]).toBe(KIOSK_PLAIN_GREETING);
  });

  it('notices the sirens when you come while wanted, whatever the visit', () => {
    const v = new KioskVisits();
    expect(v.visit(WANTED)).toBe(KioskVisit.AFTER_TROUBLE);
    for (let i = 0; i < 4; i++) {
      walkOff(v);
      v.visit(NOT_WANTED);
    }
    walkOff(v);
    expect(v.visit(WANTED)).toBe(KioskVisit.AFTER_TROUBLE);
  });

  it('asks about the night once, after her night side came round between two visits', () => {
    const v = new KioskVisits();
    v.visit(NOT_WANTED);
    v.see(KioskSide.SHUT, AWAY, null);
    v.see(KioskSide.NIGHT, AWAY, null);
    v.see(KioskSide.DAY, AT_HATCH, null);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.AFTER_NIGHT);
    walkOff(v);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.AGAIN);
  });

  it('asks about the night when the date has moved on, even with no step seen in the night', () => {
    const v = new KioskVisits();
    v.see(KioskSide.DAY, AT_HATCH, 355);
    v.visit(NOT_WANTED);
    walkOff(v, 355);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.AGAIN); // the same day
    walkOff(v, 356); // a tab hidden overnight: the next step is already the next morning
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.AFTER_NIGHT);
  });

  it('asks nothing about a night that came before your first visit', () => {
    const v = new KioskVisits();
    v.see(KioskSide.NIGHT, AWAY, 355);
    v.see(KioskSide.DAY, AT_HATCH, 356);
    expect(v.visit(NOT_WANTED)).toBe(KioskVisit.FIRST);
  });

  it('never says the same line twice in a row', () => {
    const v = new KioskVisits(() => 0); // a stream that always picks the first line
    const lines = [0, 1, 2, 3, 4, 5, 6].map(() => {
      const line = v.greet(WANTED);
      walkOff(v);
      return line;
    });
    for (let i = 1; i < lines.length; i++) expect(lines[i]).not.toBe(lines[i - 1]);
  });

  it('rolls only on the stream it is given, once per line it picks', () => {
    let rolls = 0;
    const own = makeRnd(1);
    const v = new KioskVisits(() => {
      rolls++;
      return own();
    });
    for (let i = 0; i < 4; i++) {
      v.greet(NOT_WANTED); // first, again, again, the first regular visit: a line each
      walkOff(v);
    }
    v.greet(NOT_WANTED); // the plain greeting: no roll
    v.see(KioskSide.DAY, AT_HATCH, null);
    v.greet(NOT_WANTED); // the same visit: no roll
    expect(rolls).toBe(4);
  });

  it('puts no markup in her lines, as the menu plate takes its title as HTML', () => {
    for (const line of Object.values(KIOSK_GREETING_LINES).flat()) expect(line).not.toMatch(/[<&]/);
  });
});
