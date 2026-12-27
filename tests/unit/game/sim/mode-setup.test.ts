import { describe, expect, it } from 'vitest';
import { levelOf, type ModeSetup, SetupFieldKind, setupLine } from '#game/sim/mode-setup';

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

  it("names the level the sliders are at, or none once they're moved off every level", () => {
    expect(levelOf(LEVEL, { aim: 0.5, health: 0.5 })?.id).toBe('easy');
    expect(levelOf(LEVEL, { aim: 1, health: 1.05 })).toBeNull();
  });
});
