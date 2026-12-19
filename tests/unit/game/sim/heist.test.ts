import { describe, expect, it } from 'vitest';
import {
  abandonHeist,
  caughtInHeist,
  HeistEvent,
  HeistPhase,
  type HeistPlan,
  heistRunning,
  lootInPlace,
  newHeist,
  noteSeen,
  resetHeist,
  startHeist,
  stepHeist,
} from '#game/sim/heist';

// a made-up heist on a line: start at 0, the loot 100 m east, the exit 100 m west
const PLAN: HeistPlan = {
  id: 'test-heist',
  start: { x: 0, z: 0, reachM: 3 },
  loot: { x: 100, z: 0, reachM: 2, name: 'the spoon' },
  exit: { x: -100, z: 0, reachM: 5 },
  nightOnly: false,
};
const START = { x: 0, z: 0 };
const AT_LOOT = { x: 101, z: 1 };
const AT_EXIT = { x: -97, z: 3 };

function started() {
  const s = newHeist(PLAN);
  const events: HeistEvent[] = [];
  startHeist(s, events);
  return { s, events };
}

describe('heist', () => {
  it('starts idle with the loot in place', () => {
    const s = newHeist(PLAN);
    expect(s.planId).toBe('test-heist');
    expect(s.phase).toBe('idle');
    expect(lootInPlace(s)).toBe(true);
    expect(heistRunning(s)).toBe(false);
  });

  it('plays start, grab and escape, with an event for each', () => {
    const { s, events } = started();
    stepHeist(s, PLAN, START, 1, events);
    stepHeist(s, PLAN, AT_LOOT, 1, events);
    expect(s.phase).toBe('carrying');
    expect(lootInPlace(s)).toBe(false);
    stepHeist(s, PLAN, START, 1, events);
    stepHeist(s, PLAN, AT_EXIT, 1, events);
    expect(s.phase).toBe('escaped');
    expect(events).toEqual([HeistEvent.STARTED, HeistEvent.LOOTED, HeistEvent.ESCAPED]);
    expect(s.bestTimeS).toBe(4);
    expect(lootInPlace(s)).toBe(false);
  });

  it('does nothing at the exit without the loot', () => {
    const { s, events } = started();
    stepHeist(s, PLAN, AT_EXIT, 1, events);
    expect(s.phase).toBe('on');
    expect(events).toEqual(['heist-started']);
  });

  it('puts the loot back when caught while carrying, and after a reset', () => {
    const { s, events } = started();
    stepHeist(s, PLAN, AT_LOOT, 1, events);
    expect(caughtInHeist(s, events)).toBe(true);
    expect(s.phase).toBe('caught');
    expect(lootInPlace(s)).toBe(true);
    expect(events).toEqual(['heist-started', 'heist-looted', 'heist-caught']);
    // caught ends it: the exit does nothing now, and it can't start again until reset
    stepHeist(s, PLAN, AT_EXIT, 1, events);
    expect(s.phase).toBe('caught');
    expect(startHeist(s, events)).toBe(false);
    resetHeist(s);
    expect(s.phase).toBe('idle');
    expect(s.timeS).toBe(0);
    expect(lootInPlace(s)).toBe(true);
    expect(startHeist(s, events)).toBe(true);
  });

  it('puts the loot back when given up while carrying, and only while it runs', () => {
    const { s, events } = started();
    stepHeist(s, PLAN, AT_LOOT, 1, events);
    expect(abandonHeist(s, events)).toBe(true);
    expect(s.phase).toBe('abandoned');
    expect(lootInPlace(s)).toBe(true);
    expect(events).toEqual(['heist-started', 'heist-looted', 'heist-abandoned']);
    // it ended: the exit does nothing now, and neither does giving up or being caught again
    stepHeist(s, PLAN, AT_EXIT, 1, events);
    expect(s.phase).toBe('abandoned');
    expect(abandonHeist(s, events)).toBe(false);
    expect(caughtInHeist(s, events)).toBe(false);
    expect(abandonHeist(newHeist(PLAN), [])).toBe(false);
  });

  it('is only caught while it runs', () => {
    const s = newHeist(PLAN);
    const events: HeistEvent[] = [];
    expect(caughtInHeist(s, events)).toBe(false);
    expect(s.phase).toBe(HeistPhase.IDLE);
    expect(events).toEqual([]);
  });

  it('counts the times seen while it runs, and resets them', () => {
    const s = newHeist(PLAN);
    noteSeen(s);
    expect(s.seenCount).toBe(0);
    startHeist(s, []);
    noteSeen(s);
    noteSeen(s);
    expect(s.seenCount).toBe(2);
    caughtInHeist(s, []);
    noteSeen(s);
    expect(s.seenCount).toBe(2);
    resetHeist(s);
    expect(s.seenCount).toBe(0);
  });

  it('runs the clock only while on or carrying', () => {
    const s = newHeist(PLAN);
    const events: HeistEvent[] = [];
    stepHeist(s, PLAN, START, 5, events);
    expect(s.timeS).toBe(0);
    startHeist(s, events);
    stepHeist(s, PLAN, START, 2, events);
    stepHeist(s, PLAN, AT_LOOT, 3, events);
    stepHeist(s, PLAN, START, 4, events);
    expect(s.timeS).toBe(9);
    stepHeist(s, PLAN, AT_EXIT, 1, events);
    stepHeist(s, PLAN, START, 7, events);
    expect(s.timeS).toBe(10);
  });

  it('keeps the quickest escape across resets', () => {
    const { s, events } = started();
    stepHeist(s, PLAN, AT_LOOT, 10, events);
    stepHeist(s, PLAN, AT_EXIT, 10, events);
    expect(s.bestTimeS).toBe(20);
    resetHeist(s);
    startHeist(s, events);
    stepHeist(s, PLAN, AT_LOOT, 20, events);
    stepHeist(s, PLAN, AT_EXIT, 20, events);
    expect(s.bestTimeS).toBe(20);
    resetHeist(s);
    startHeist(s, events);
    stepHeist(s, PLAN, AT_LOOT, 3, events);
    stepHeist(s, PLAN, AT_EXIT, 4, events);
    expect(s.bestTimeS).toBe(7);
  });
});
