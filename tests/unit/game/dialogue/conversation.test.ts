import { describe, expect, it } from 'vitest';
import {
  ANSWERS_MAX,
  answerTalk,
  type Conversation,
  conversationProblems,
  Fact,
  type Facts,
  holds,
  newMemory,
  openTalk,
  type TalkMemory,
} from '#game/dialogue/conversation';

const line = (id: string) => ({ id: 'test.' + id, sv: id });

// a small conversation to walk: a first greeting and a later one, an answer that sets a flag, one that runs a sale
const TEST: Conversation = {
  id: 'test',
  flags: ['asked-sausage'],
  opens: [
    { when: { fact: Fact.STARS, atLeast: 1 }, to: 'wanted' },
    { when: { not: { fact: Fact.MET } }, to: 'first' },
    { to: 'again' },
  ],
  nodes: {
    wanted: { says: [{ line: line('wanted') }], answers: [] },
    first: {
      says: [{ when: { fact: Fact.NIGHT }, line: line('first-night') }, { line: line('first') }],
      answers: [{ line: line('a-sausage'), sets: ['asked-sausage'], to: 'sausage' }, { line: line('a-bye') }],
    },
    again: {
      says: [{ line: line('again') }],
      answers: [
        { line: line('a-again-sausage'), when: { flag: 'asked-sausage' }, to: 'sausage' },
        { line: line('a-again-bye') },
      ],
    },
    sausage: {
      says: [{ line: line('sausage') }],
      answers: [{ line: line('a-buy'), run: 'buy korv', to: 'thanks', refusedTo: 'broke' }],
    },
    thanks: { says: [{ line: line('thanks') }], answers: [] },
    broke: { says: [{ line: line('broke') }], answers: [] },
  },
};

const facts = (night = false, stars = 0): Facts => ({ [Fact.NIGHT]: () => night, [Fact.STARS]: () => stars });

const ctx = (f: Facts, memory: TalkMemory, roll = () => 0) => ({ facts: f, memory, roll });

describe('a condition', () => {
  const m = newMemory();
  it('holds for a true fact alone, or a number above 0', () => {
    expect(holds({ fact: Fact.NIGHT }, facts(true), m)).toBe(true);
    expect(holds({ fact: Fact.NIGHT }, facts(false), m)).toBe(false);
    expect(holds({ fact: Fact.STARS }, facts(false, 2), m)).toBe(true);
    expect(holds({ fact: Fact.STARS }, facts(false, 0), m)).toBe(false);
  });

  it('compares a value with is, and a number with atLeast', () => {
    expect(holds({ fact: Fact.STARS, is: 2 }, facts(false, 2), m)).toBe(true);
    expect(holds({ fact: Fact.STARS, atLeast: 3 }, facts(false, 2), m)).toBe(false);
    expect(holds({ fact: Fact.NIGHT, atLeast: 1 }, facts(true), m)).toBe(false);
  });

  it('combines with not, all and any, and holds when there is none', () => {
    const night = { fact: Fact.NIGHT } as const;
    const wanted = { fact: Fact.STARS } as const;
    expect(holds({ all: [night, wanted] }, facts(true, 0), m)).toBe(false);
    expect(holds({ any: [night, wanted] }, facts(true, 0), m)).toBe(true);
    expect(holds({ not: night }, facts(true), m)).toBe(false);
    expect(holds(undefined, facts(), m)).toBe(true);
  });

  it('reads met and flags from the memory, not the game', () => {
    const asked = () => {
      throw new Error('asked the game');
    };
    const ask: Facts = { [Fact.NIGHT]: asked, [Fact.STARS]: asked };
    expect(holds({ fact: Fact.MET }, ask, { met: true, flags: [] })).toBe(true);
    expect(holds({ flag: 'x' }, ask, { met: false, flags: ['x'] })).toBe(true);
    expect(holds({ flag: 'y' }, ask, { met: false, flags: ['x'] })).toBe(false);
  });
});

describe('a conversation', () => {
  it('opens on the first greeting, then remembers you have met', () => {
    const m = newMemory();
    expect(openTalk(TEST, ctx(facts(), m))?.said.id).toBe('test.first');
    expect(m.met).toBe(true);
    expect(openTalk(TEST, ctx(facts(), m))?.said.id).toBe('test.again');
  });

  it('reads MET as it was when the talk began, on its first step and every later one', () => {
    // a line and an answer for strangers only, on the opening step and on the step after it
    const MET_TALK: Conversation = {
      id: 'test',
      opens: [{ to: 'hi' }],
      nodes: {
        hi: {
          says: [{ when: { fact: Fact.MET }, line: line('hi-again') }, { line: line('hi') }],
          answers: [{ line: line('a-who'), when: { not: { fact: Fact.MET } }, to: 'name' }, { line: line('a-bye') }],
        },
        name: {
          says: [{ when: { fact: Fact.MET }, line: line('name-again') }, { line: line('name') }],
          answers: [{ line: line('a-new'), when: { not: { fact: Fact.MET } } }],
        },
      },
    };
    expect(conversationProblems(MET_TALK)).toEqual([]);
    const m = newMemory();
    const first = openTalk(MET_TALK, ctx(facts(), m))!;
    expect(first.said.id).toBe('test.hi');
    expect(first.answers.map(a => a.line.id)).toEqual(['test.a-who', 'test.a-bye']);
    const name = answerTalk(MET_TALK, first, 0, ctx(facts(), m))!.next(false)!;
    expect(name.said.id).toBe('test.name');
    expect(name.answers).toHaveLength(1);
    expect(m.met).toBe(true); // remembered for the next talk,
    const again = openTalk(MET_TALK, ctx(facts(), m))!; // where every step sees you have met
    expect(again.said.id).toBe('test.hi-again');
    expect(again.answers.map(a => a.line.id)).toEqual(['test.a-bye']);
  });

  it('says the first opening that holds, wanted before anything else', () => {
    expect(openTalk(TEST, ctx(facts(false, 1), newMemory()))?.node).toBe('wanted');
  });

  it('says the version of a line that holds: the night one after dark', () => {
    expect(openTalk(TEST, ctx(facts(true), newMemory()))?.said.id).toBe('test.first-night');
  });

  it('offers only the answers whose condition holds', () => {
    const m = newMemory();
    m.met = true;
    expect(openTalk(TEST, ctx(facts(), m))?.answers.map(a => a.line.id)).toEqual(['test.a-again-bye']);
    m.flags.push('asked-sausage');
    expect(openTalk(TEST, ctx(facts(), m))?.answers).toHaveLength(2);
  });

  it('remembers what an answer sets, for the next conversation', () => {
    const m = newMemory();
    const talk = openTalk(TEST, ctx(facts(), m))!;
    const reply = answerTalk(TEST, talk, 0, ctx(facts(), m))!;
    expect(m.flags).toEqual(['asked-sausage']);
    expect(reply.next(false)?.node).toBe('sausage');
    answerTalk(TEST, talk, 0, ctx(facts(), m));
    expect(m.flags).toEqual(['asked-sausage']);
  });

  it('runs an answer’s command, and goes on by whether it was refused', () => {
    const m = newMemory();
    const first = openTalk(TEST, ctx(facts(), m))!;
    const sausage = answerTalk(TEST, first, 0, ctx(facts(), m))!.next(false)!;
    const buy = answerTalk(TEST, sausage, 0, ctx(facts(), m))!;
    expect(buy.answer.run).toBe('buy korv');
    expect(buy.next(false)?.node).toBe('thanks');
    expect(buy.next(true)?.node).toBe('broke');
  });

  it('ends on an answer that leads nowhere, and on a node with nothing to answer', () => {
    const m = newMemory();
    const first = openTalk(TEST, ctx(facts(), m))!;
    expect(answerTalk(TEST, first, 1, ctx(facts(), m))!.next(false)).toBeNull();
    expect(openTalk(TEST, ctx(facts(false, 3), m))?.answers).toEqual([]);
  });

  it('has no answer past the ones offered', () => {
    const m = newMemory();
    expect(answerTalk(TEST, openTalk(TEST, ctx(facts(), m))!, 2, ctx(facts(), m))).toBeNull();
  });

  it('picks from a set of lines with its roll, the last included', () => {
    const pool = [line('hi-1'), line('hi-2'), line('hi-3')];
    const conv: Conversation = {
      id: 'test',
      opens: [{ to: 'hi' }],
      nodes: { hi: { says: [{ line: pool }], answers: [] } },
    };
    expect(
      openTalk(
        conv,
        ctx(facts(), newMemory(), () => 0),
      )?.said.id,
    ).toBe('test.hi-1');
    expect(
      openTalk(
        conv,
        ctx(facts(), newMemory(), () => 0.999),
      )?.said.id,
    ).toBe('test.hi-3');
    expect(conversationProblems(conv)).toEqual([]);
  });

  it('checks clean', () => {
    expect(conversationProblems(TEST)).toEqual([]);
  });
});

describe('the checker', () => {
  it('finds links to nowhere, unreachable nodes, undeclared flags and borrowed or repeated ids', () => {
    const broken: Conversation = {
      id: 'test',
      opens: [{ to: 'a' }],
      nodes: {
        a: {
          says: [{ line: line('a') }],
          answers: [
            { line: line('x'), to: 'nowhere', sets: ['secret'] },
            { line: { id: 'other.y', sv: 'y' } },
            { line: { id: 'test.a', sv: 'not a' } },
          ],
        },
        lonely: { says: [{ line: line('lonely') }], answers: [] },
      },
    };
    const p = conversationProblems(broken).join('\n');
    expect(p).toContain('"nowhere"');
    expect(p).toContain("lonely can't be reached");
    expect(p).toContain('flag "secret"');
    expect(p).toContain('"other.y"');
    expect(p).toContain('two different things');
  });

  it('wants a fallback opening and line, and no more answers than fit', () => {
    const answers = Array.from({ length: ANSWERS_MAX + 1 }, (_, i) => ({ line: line('n' + i) }));
    const p = conversationProblems({
      id: 'test',
      opens: [{ when: { fact: Fact.NIGHT }, to: 'a' }],
      nodes: { a: { says: [{ when: { fact: Fact.NIGHT }, line: line('a') }], answers } },
    }).join('\n');
    expect(p).toContain('last opening');
    expect(p).toContain('could say nothing');
    expect(p).toContain(`more than ${ANSWERS_MAX}`);
  });
});
