import { describe, expect, it } from 'vitest';
import { characterLabsAsPicker, LAB_EXPERIMENTS, LabFlags, parseLabFlags, withLabFlag, withParam } from '#lab/flags';

describe('parseLabFlags', () => {
  it('is empty without a lab parameter', () => {
    expect(parseLabFlags('')).toEqual([]);
    expect(parseLabFlags('?vehicle=volvo240')).toEqual([]);
  });

  it('reads a comma-separated list, ignoring case, spaces and repeats', () => {
    expect(parseLabFlags('?lab=hello')).toEqual(['hello']);
    expect(parseLabFlags('?lab=%20Hello%20,hello')).toEqual(['hello']);
  });

  it('reads repeated lab parameters', () => {
    expect(parseLabFlags('?lab=nope&lab=hello')).toEqual(['hello']);
  });

  it('ignores ids that are not experiments', () => {
    expect(parseLabFlags('?lab=nope,,')).toEqual([]);
  });
});

describe('the film grain, out of the lab', () => {
  it('ignores the old ?lab=grain, as any id that is not an experiment', () => {
    expect(parseLabFlags('?lab=grain')).toEqual([]);
    expect(parseLabFlags('?lab=grain,hello')).toEqual(['hello']);
  });

  it('ignores the old ?lab=rc, now that the RC toys are out for everyone', () => {
    expect(parseLabFlags('?lab=rc')).toEqual([]);
    expect(parseLabFlags('?lab=rc,hello')).toEqual(['hello']);
  });
});

describe('withLabFlag', () => {
  it('adds the parameter to a query string without one', () => {
    expect(withLabFlag('', 'powers', true)).toBe('?lab=powers');
    expect(withLabFlag('?dev', 'powers', true)).toBe('?dev&lab=powers');
    expect(withLabFlag('?lab=', 'powers', true)).toBe('?lab=powers');
  });

  it('adds a second id, in the order of LAB_EXPERIMENTS', () => {
    expect(withLabFlag('?lab=powers', 'hello', true)).toBe('?lab=hello,powers');
    expect(withLabFlag('?lab=hello', 'hello', true)).toBe('?lab=hello');
  });

  it('removes one id and keeps the rest', () => {
    expect(withLabFlag('?lab=hello,powers', 'hello', false)).toBe('?lab=powers');
    expect(withLabFlag('?lab=powers', 'hello', false)).toBe('?lab=powers');
  });

  it('drops the parameter with the last id', () => {
    expect(withLabFlag('?lab=powers', 'powers', false)).toBe('');
    expect(withLabFlag('?dev&lab=powers&time=16', 'powers', false)).toBe('?dev&time=16');
  });

  it('leaves the other parameters exactly as written, where they were', () => {
    const search = '?dev&at=12.5,-3,1.2&lab=hello&tune=driving.grip:8,vehicle.volvo.top-speed:45&wind=250%2C7';
    expect(withLabFlag(search, 'powers', true)).toBe(search.replace('lab=hello', 'lab=hello,powers'));
    expect(withLabFlag(search, 'hello', false)).toBe(search.replace('&lab=hello', ''));
    expect(withLabFlag('?label=x&lab=powers', 'powers', false)).toBe('?label=x');
  });

  it('gathers repeated lab parameters into the first, without the ids that are not experiments', () => {
    expect(withLabFlag('?lab=nope,powers&dev&lab=hello', 'powers', true)).toBe('?lab=hello,powers&dev');
    expect(withLabFlag('?lab=nope&dev', 'hello', false)).toBe('?dev');
  });

  it('reads back as the flags it wrote', () => {
    expect(parseLabFlags(withLabFlag('?dev', 'powers', true))).toEqual(['powers']);
  });
});

describe('withParam', () => {
  it('sets a parameter where it was, adds a new one last, and takes one out with null', () => {
    expect(withParam('?dev&at=1,2&time=16', 'at', '3,4')).toBe('?dev&at=3,4&time=16');
    expect(withParam('?dev', 'at', '3,4')).toBe('?dev&at=3,4');
    expect(withParam('', 'at', '3,4')).toBe('?at=3,4');
    expect(withParam('?dev&at=1,2', 'at', null)).toBe('?dev');
    expect(withParam('?at=1,2', 'at', null)).toBe('');
  });

  it('leaves a parameter whose name only starts the same', () => {
    expect(withParam('?attic=1&at=1,2', 'at', '3,4')).toBe('?attic=1&at=3,4');
  });
});

describe('LabFlags', () => {
  it('has everything off by default', () => {
    const flags = new LabFlags();
    for (const e of LAB_EXPERIMENTS) expect(flags.on(e.id)).toBe(false);
    expect(flags.list()).toEqual([]);
  });

  it('switches on what the query string names', () => {
    const flags = LabFlags.fromSearch('?lab=hello');
    expect(flags.on('hello')).toBe(true);
    expect(flags.list()).toEqual(['hello']);
  });
});

describe('LAB_EXPERIMENTS', () => {
  it('has unique lower-case ids, each with a name and a cost', () => {
    const ids = LAB_EXPERIMENTS.map(e => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const e of LAB_EXPERIMENTS) {
      expect(e.id).toMatch(/^[a-z][a-z0-9-]*$/);
      expect(e.name).not.toBe('');
      expect(e.cost).not.toBe('');
    }
  });
});

describe('characterLabsAsPicker', () => {
  it('leaves a query string without an older character lab as it was', () => {
    for (const search of ['', '?dev', '?lab=hello', '?lab=characters&character=conny', '?character=kaparen'])
      expect(characterLabsAsPicker(search)).toBe(search);
  });

  it('rewrites each older character lab as the picker with that character', () => {
    expect(characterLabsAsPicker('?lab=conny')).toBe('?lab=characters&character=conny');
    expect(characterLabsAsPicker('?lab=lillebror')).toBe('?lab=characters&character=lillebror');
    expect(characterLabsAsPicker('?lab=KAPAREN')).toBe('?lab=characters&character=kaparen');
    expect(characterLabsAsPicker('?dev&lab=hello,kaparen&at=1,2')).toBe(
      '?dev&lab=hello,characters&at=1,2&character=kaparen',
    );
  });

  it('picks whom the game chose before when several are on: Conny, then lillebror, then Kaparen', () => {
    expect(characterLabsAsPicker('?lab=kaparen,lillebror,conny')).toBe('?lab=characters&character=conny');
    expect(characterLabsAsPicker('?lab=kaparen&lab=lillebror')).toBe('?lab=characters&character=lillebror');
  });

  it('keeps a character already given, and the picker once', () => {
    expect(characterLabsAsPicker('?lab=conny,characters&character=kaparen')).toBe('?lab=characters&character=kaparen');
    expect(characterLabsAsPicker('?lab=Characters,conny')).toBe('?lab=Characters&character=conny');
  });

  it('gives the character when the one given is empty', () => {
    expect(characterLabsAsPicker('?lab=conny&character=')).toBe('?lab=characters&character=conny');
  });
});
