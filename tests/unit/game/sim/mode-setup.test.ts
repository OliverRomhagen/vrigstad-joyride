import { describe, expect, it } from 'vitest';
import {
  compareStats,
  fillSlots,
  levelOf,
  type ModeSetup,
  pickedLabel,
  SetupEmphasis,
  SetupFieldKind,
  type SlotsField,
  setupLine,
  shownPicks,
  slotPicks,
  splitFields,
} from '#game/sim/mode-setup';

const LEVEL = {
  kind: SetupFieldKind.LEVEL,
  id: 'level',
  label: 'Difficulty',
  levels: [
    { id: 'easy', label: 'Easy', values: { aim: 0.5, health: 0.5 } },
    { id: 'normal', label: 'Normal', values: { aim: 1, health: 1 } },
  ],
  sliders: [
    { id: 'aim', label: 'Aim', min: 0.25, max: 3, step: 0.05 },
    { id: 'health', label: 'Health', min: 0.25, max: 3, step: 0.05 },
  ],
} as const;

const SETUP: ModeSetup = {
  title: 'A mode',
  command: 'mode play',
  start: 'Go',
  fields: [
    { kind: SetupFieldKind.CHOICE, id: 'course', label: 'Course', options: [{ id: 'open', label: 'Open' }] },
    {
      kind: SetupFieldKind.PICK,
      id: 'kit',
      label: 'Kit',
      options: [
        { id: 'a', label: 'A' },
        { id: 'b', label: 'B' },
      ],
    },
    LEVEL,
  ],
};

describe('mode setup', () => {
  it("makes Start's line from the picks: a choice's id, a pick's ids, a level's slider values, in the fields' order", () => {
    expect(setupLine(SETUP, { course: 'open', kit: ['b', 'a'], level: { aim: 1.25, health: 0.5 } })).toBe(
      'mode play open b,a 1.25 0.5',
    );
    // nothing picked, and what was never set: the first option, the sliders' least
    expect(setupLine(SETUP, { kit: [] })).toBe('mode play open - 0.25 0.25');
  });

  it('fills a loadout from a list, one to a slot, and writes what the slots hold in their order', () => {
    const slots: SlotsField = {
      kind: SetupFieldKind.SLOTS,
      id: 'kit',
      label: 'Kit',
      slots: [
        { id: 'main', label: 'Main', empty: 'None', options: [{ id: 'rifle', label: 'Rifle' }] },
        {
          id: 'side',
          label: 'Side',
          empty: 'None',
          options: [
            { id: 'pistol', label: 'Pistol' },
            { id: 'smg', label: 'SMG' },
          ],
        },
        { id: 'hit', label: 'Hit', empty: 'Fists', options: [{ id: 'shovel', label: 'Shovel' }] },
      ],
    };
    // the first of each slot's options in the list; what fits no slot is left out
    expect(fillSlots(slots, ['smg', 'pistol', 'nothing'])).toEqual({ main: '-', side: 'smg', hit: '-' });
    // in the slots' order, so the main gun is first, in your hands; an id a slot doesn't offer is dropped
    expect(slotPicks(slots, { side: 'pistol', main: 'rifle', hit: 'spoon' })).toEqual(['rifle', 'pistol']);
    const setup: ModeSetup = { title: 'A mode', command: 'mode play', start: 'Go', fields: [slots] };
    expect(setupLine(setup, { kit: { main: '-', side: 'pistol', hit: 'shovel' } })).toBe('mode play pistol,shovel');
    expect(setupLine(setup, { kit: { main: '-', side: '-', hit: '-' } })).toBe('mode play -');
  });

  it("names the level the sliders are at, or none once they're moved off every level", () => {
    expect(levelOf(LEVEL, { aim: 0.5, health: 0.5 })?.id).toBe('easy');
    expect(levelOf(LEVEL, { aim: 1, health: 1.05 })).toBeNull();
  });

  it("sets an option's stats against another's of the same label, as the workshop's rows", () => {
    const rate = { label: 'Rate', value: 6, top: 12, text: '6.0' },
      spread = { label: 'Spread', value: 2, top: 4, text: '2.0°', lowerIsBetter: true };
    const rows = compareStats(
      [rate, spread],
      [
        { ...rate, value: 18, text: '18.0' },
        { ...spread, value: 3, text: '3.0°' },
        { label: 'Blast', value: 5, top: 6, text: '5 m' },
      ],
    );
    // more is better, its bar clamped full past the top
    expect(rows[0]).toEqual({ label: 'Rate', from: '6.0', to: '18.0', fromShare: 0.5, toShare: 1, better: true });
    // a wider spread is worse
    expect(rows[1]).toMatchObject({ from: '2.0°', to: '3.0°', fromShare: 0.5, toShare: 0.75, better: false });
    // a row the other hasn't shows alone, unchanged
    expect(rows[2]).toMatchObject({ from: '5 m', to: '5 m', fromShare: 5 / 6, toShare: 5 / 6, better: true });
    expect(compareStats(null, [rate])).toEqual([
      { label: 'Rate', from: '6.0', to: '6.0', fromShare: 0.5, toShare: 0.5, better: true },
    ]);
  });

  it("draws the hero first and the rest in order, while Start keeps the fields' own order", () => {
    expect(splitFields(SETUP)).toEqual({ hero: undefined, compact: SETUP.fields });
    const kit = { ...SETUP.fields[1]!, emphasis: SetupEmphasis.HERO } as const;
    const withHero: ModeSetup = { ...SETUP, fields: [SETUP.fields[0]!, kit, LEVEL] };
    const { hero, compact } = splitFields(withHero);
    expect([hero?.id, compact.map(f => f.id)]).toEqual(['kit', ['course', 'level']]);
    expect(setupLine(withHero, { course: 'open', kit: ['a'], level: { aim: 1, health: 1 } })).toBe(
      'mode play open a 1 1',
    );
  });

  it("says each field's pick in words, for the summary line", () => {
    const [course, kit] = SETUP.fields;
    expect(pickedLabel(course!, 'open')).toBe('Open');
    expect(pickedLabel(course!, undefined)).toBe('Open'); // the first option, as Start's line takes it
    expect(pickedLabel(kit!, ['b', 'a'])).toBe('A, B');
    expect(pickedLabel(kit!, [])).toBe('');
    expect(pickedLabel(LEVEL, { aim: 0.5, health: 0.5 })).toBe('Easy');
    expect(pickedLabel(LEVEL, { aim: 0.6, health: 0.5 })).toBe('Custom');
  });

  it('moves a pick that a change hid to the first option still shown', () => {
    const setup: ModeSetup = {
      title: 'Toys',
      command: 'toy play',
      start: 'Go',
      fields: [
        {
          kind: SetupFieldKind.CHOICE,
          id: 'toy',
          label: 'Toy',
          options: [
            { id: 'car', label: 'Car' },
            { id: 'plane', label: 'Plane' },
          ],
        },
        {
          kind: SetupFieldKind.CHOICE,
          id: 'play',
          label: 'Play',
          options: [
            { id: 'free', label: 'Free roam' },
            { id: 'trial', label: 'Trial', shownWhen: { field: 'toy', is: ['car'] } },
          ],
        },
      ],
    };
    expect(shownPicks(setup, { toy: 'car', play: 'trial' })).toEqual({ toy: 'car', play: 'trial' });
    expect(shownPicks(setup, { toy: 'plane', play: 'trial' })).toEqual({ toy: 'plane', play: 'free' });
  });
});
