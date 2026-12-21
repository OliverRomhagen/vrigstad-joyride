import { describe, expect, it } from 'vitest';
import {
  fillStreet,
  PoliceRadio,
  RadioEvent,
  radioLines,
  radioToastSecs,
  STREET,
  withRadio,
} from '#game/sim/police-radio';
import { makeRnd } from '#world/random';

const EVENTS = Object.values(RadioEvent);

describe('the police radio', () => {
  it('picks every moment’s line from its own list, naming the street', () => {
    const radio = new PoliceRadio(makeRnd(3));
    for (const e of EVENTS) {
      const { street, noStreet } = radioLines(e);
      for (let i = 0; i < 20; i++) {
        const said = radio.line(e, 'Storgatan');
        if (street.length) {
          expect(street.map(l => fillStreet(l, 'Storgatan'))).toContain(said);
        } else expect(noStreet).toContain(said); // lost and the safehouse name no street
        expect(said).not.toContain(STREET);
      }
    }
  });

  it('falls back to the lines that name no street off the roads', () => {
    const radio = new PoliceRadio(makeRnd(4));
    for (const e of EVENTS)
      for (const off of [null, '']) {
        const said = radio.line(e, off);
        expect(radioLines(e).noStreet).toContain(said);
      }
  });

  it('never says the same line twice running for one moment', () => {
    const radio = new PoliceRadio(() => 0); // a stream that would pick the first line every time
    for (const e of EVENTS) {
      let last = '';
      for (let i = 0; i < 10; i++) {
        const said = radio.line(e, 'Storgatan');
        expect(said).not.toBe(last);
        last = said;
      }
    }
  });

  it('puts the line on its own line after the game’s message, or nothing without one', () => {
    expect(withRadio('You lost them.', '”Äh.”')).toBe('You lost them.\nPolice radio: ”Äh.”');
    expect(withRadio('You lost them.', '')).toBe('You lost them.');
    expect(withRadio('You lost them.', undefined)).toBe('You lost them.');
  });

  it('names no one: every line fits whoever you play', () => {
    for (const e of EVENTS) {
      const { street, noStreet } = radioLines(e);
      for (const l of [...street, ...noStreet]) expect(l).not.toMatch(/['’]n\b|\b(han|hon)\b/i);
    }
  });

  it('keeps a toast with a radio line up long enough to read, between 3.5 and 8 s', () => {
    expect(radioToastSecs('Kort.')).toBe(3.5);
    expect(radioToastSecs('x'.repeat(60))).toBe(5); // 1 s and 60 characters at 15 a second
    expect(radioToastSecs('x'.repeat(400))).toBe(8);
  });
});
