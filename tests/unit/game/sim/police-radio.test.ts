import { describe, expect, it } from 'vitest';
import { PoliceRadio, RadioEvent, radioLines, withRadio } from '#game/sim/police-radio';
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
          expect(street.map(l => l.replace('{street}', 'Storgatan'))).toContain(said);
        } else expect(noStreet).toContain(said); // lost and the safehouse name no street
        expect(said).not.toContain('{street}');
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

  it('rolls on a stream of its own, so the game’s rolls stay where they were', () => {
    const game = makeRnd(1),
      untouched = makeRnd(1),
      radio = new PoliceRadio();
    for (let i = 0; i < 50; i++) radio.line(RadioEvent.STAR_1, 'Storgatan');
    expect(game()).toBe(untouched());
  });

  it('puts the line after the game’s message, or nothing without one', () => {
    expect(withRadio('You lost them.', '”Äh.”')).toBe('You lost them. Police radio: ”Äh.”');
    expect(withRadio('You lost them.', '')).toBe('You lost them.');
    expect(withRadio('You lost them.', undefined)).toBe('You lost them.');
  });

  it('names no one: every line fits whoever you play', () => {
    for (const e of EVENTS) {
      const { street, noStreet } = radioLines(e);
      for (const l of [...street, ...noStreet]) expect(l).not.toMatch(/’n\b|\bhan\b|\bhon\b/i);
    }
  });
});
