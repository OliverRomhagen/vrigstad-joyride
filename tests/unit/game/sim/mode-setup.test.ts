import { describe, expect, it } from 'vitest';
import {
  fillSlots,
  levelOf,
  type ModeSetup,
  SetupFieldKind,
  type SlotsField,
  setupLine,
  slotPicks,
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
});
