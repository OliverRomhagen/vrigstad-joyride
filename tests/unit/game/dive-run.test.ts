// A dive's outcome (#2603): its best kept for each platform between visits, and the one line that says the score.
import { describe, expect, it } from 'vitest';
import { DiveRun } from '#game/dive-run';
import type { MacroStorage } from '#game/macros';
import { RecordsStore } from '#game/records-store';
import { DiveKind, type DiveResult } from '#game/sim/dive';

function memory(): MacroStorage {
  const data = new Map<string, string>();
  return { getItem: key => data.get(key) ?? null, setItem: (key, value) => void data.set(key, value) };
}
const blocked = (): MacroStorage => {
  throw new Error('site data is blocked');
};
const result = (o: Partial<DiveResult>): DiveResult => ({
  kind: DiveKind.CLEAN,
  score: 5,
  halfSomersaults: 2,
  halfTwists: 0,
  offDeg: 6,
  ...o,
});
function run(storage: () => MacroStorage = memory) {
  const said: string[] = [],
    records = new RecordsStore(storage);
  return { said, records, dives: new DiveRun({ records, toast: msg => void said.push(msg) }) };
}

describe('DiveRun', () => {
  it('says a clean dive as its score and what it was, and keeps it as the best', () => {
    const { said, records, dives } = run();
    dives.finish(result({}), 3);
    expect(said[0]).toBe('Dive 5: 1 somersault, 6° off · new best');
    expect(records.best('dive.top')).toBe(5);
    dives.finish(result({ score: 3.5, halfSomersaults: 1, halfTwists: 3, offDeg: 0 }), 3);
    expect(said[1]).toBe('Dive 3.5: ½ somersault, 1½ twists, 0° off · best 5 · 2nd in the top ten');
  });

  it('keeps the bests after a reload, each platform its own', () => {
    const storage = memory();
    run(() => storage).dives.finish(result({ score: 6 }), 3);
    const again = run(() => storage);
    again.dives.finish(result({ score: 2, halfSomersaults: 0 }), 1.2);
    expect(again.said[0]).toBe('Dive 2: a plain drop, 6° off · new best');
    expect(again.records.best('dive.top')).toBe(6);
    expect(again.records.best('dive.low')).toBe(2);
  });

  it('says a best among other players’ dives as the room’s, and gives the best with who made it', () => {
    const { said, records, dives } = run();
    records.others = { changes: 0, entries: () => [{ value: 4, who: 'Ada' }] };
    dives.finish(result({}), 3);
    expect(said[0]).toBe('Dive 5: 1 somersault, 6° off · room best');
    records.others = {
      changes: 1,
      entries: () => [
        { value: 8, who: 'Ada' },
        { value: 99, who: 'Bo' },
      ],
    }; // 99 no dive scores
    dives.finish(result({ score: 3 }), 3);
    expect(said[1]).toBe('Dive 3: 1 somersault, 6° off · best 8 (Ada) · 3rd in the top ten');
  });

  it('says a magplask with the beach groaning in Swedish', () => {
    const { said, records, dives } = run();
    dives.finish(result({ kind: DiveKind.MAGPLASK, score: 1, offDeg: 71.6 }), 3);
    expect(said[0]).toBe('Magplask! 1: 72° off, flat on the water · "Aj aj aj, dä där kändes ända hit!"');
    expect(records.best('dive.top')).toBe(1);
  });

  it('says a bomben by its splash, bigger from the top, and keeps no record of it while no one bathes', () => {
    const { said, records, dives } = run();
    const bomb = result({ kind: DiveKind.BOMB, score: 0 });
    dives.finish(bomb, 3);
    dives.finish(bomb, 1.2);
    expect(said).toEqual(['Bomben! A 4.4 m splash', "Bomben! A 3 m splash · from the top it's 4.4 m"]);
    expect(records.best('dive.top')).toBeNull();
    expect(records.best('dive.low')).toBeNull();
    expect(DiveRun.reachM(1.2)).toBeCloseTo(2.96, 9);
  });

  it('still says the score when the storage refuses, and that it was not saved', () => {
    const { said, dives } = run(blocked);
    dives.finish(result({}), 3);
    expect(said[0]).toBe('Dive 5: 1 somersault, 6° off · new best · not saved: this browser keeps no data');
  });

  it('says how to dive the first time you stand on a platform, with the keys or the touch buttons, and once after a plain fall', () => {
    const keys = run(),
      touch = run();
    keys.dives.onBoard(false);
    keys.dives.onBoard(false);
    touch.dives.onBoard(true);
    expect(keys.said).toEqual(['Walk to the edge, then Space: dive · W/S: somersault · A/D: twist · hold Space: tuck']);
    expect(touch.said).toEqual([
      'Walk to the edge, then Jump: dive · joystick: somersault and twist · hold Jump: tuck',
    ]);
    keys.dives.fellIn(false);
    keys.dives.fellIn(false);
    expect(keys.said.slice(1)).toEqual(['A step off is no dive: press Space to score']);
    touch.dives.fellIn(true);
    expect(touch.said[1]).toBe('A step off is no dive: tap Jump to score');
  });

  it('says nothing scored after landing on the boards', () => {
    const { said, records, dives } = run();
    dives.landedDry();
    expect(said[0]).toBe('No dive: land in the water to score');
    expect(records.best('dive.top')).toBeNull();
  });
});
