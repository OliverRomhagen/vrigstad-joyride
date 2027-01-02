import { describe, expect, it } from 'vitest';
import { Commands, type Outcome } from '#game/commands';
import { type Conversation, Fact } from '#game/dialogue/conversation';
import { TalkMemories } from '#game/dialogue/memories';
import { TALK_REFUSAL, TalkCommand, type Talker, Talks } from '#game/dialogue/talks';
import { SAYINGS_MAX, SpeakerKind, Speech } from '#game/sim/speech';

const line = (id: string) => ({ id: 'test.' + id, sv: id });

// a question with two answers: one goes on to a goodbye line, the other ends it without a word
const TEST: Conversation = {
  id: 'test',
  opens: [{ to: 'ask' }],
  nodes: {
    ask: {
      says: [{ line: line('ask') }],
      answers: [{ line: line('a-yes'), to: 'bye' }, { line: line('a-no') }],
    },
    bye: { says: [{ line: line('bye') }], answers: [] },
  },
};

const talker = (id: number, name: string): Talker => ({
  conversation: TEST,
  speaker: { kind: SpeakerKind.PASTORN, id },
  name,
  stillHere: () => true,
});

function setup() {
  const speech = new Speech();
  let showing = false;
  const memories = new TalkMemories(() => ({ getItem: () => null, setItem: () => {} }));
  const talks = new Talks({
    memories,
    facts: { [Fact.NIGHT]: () => false, [Fact.STARS]: () => 0 },
    roll: () => 0,
    speech,
    show: t => (showing = t !== null),
    showing: () => showing,
    run: (): Outcome => ({ ok: true, text: '' }),
  });
  // what is said now, by line id
  const saying = () => speech.now.map(s => s.line.id);
  return { talks, memories, speech, saying, close: () => (showing = false) };
}

describe('a talk', () => {
  it('keeps the question up while its answers show, however long you take', () => {
    const { talks, speech, saying } = setup();
    talks.start(talker(0, 'A'));
    for (let i = 0; i < 60 * 30; i++) speech.step(1 / 60);
    expect(saying()).toEqual(['test.ask']);
  });

  it('keeps the question up when the crowd says more lines than fit at once', () => {
    const { talks, speech, saying } = setup();
    talks.start(talker(0, 'A'));
    for (let id = 0; id < SAYINGS_MAX * 2; id++) speech.say({ kind: SpeakerKind.PEDESTRIAN, id }, line(`passer-${id}`));
    expect(saying()).toContain('test.ask');
    expect(saying()).toHaveLength(SAYINGS_MAX);
  });

  it('hushes the question when you leave without a word, or the plate closes', () => {
    const { talks, saying, close } = setup();
    talks.start(talker(0, 'A'));
    talks.end();
    expect(saying()).toEqual([]);
    expect(talks.with).toBeNull();
    talks.start(talker(0, 'A'));
    close();
    talks.update();
    expect(saying()).toEqual([]);
  });

  it('hushes it when an answer ends the talk without a line', () => {
    const { talks, saying } = setup();
    talks.start(talker(0, 'A'));
    talks.answer(2);
    expect(saying()).toEqual([]);
    expect(talks.with).toBeNull();
  });

  it('refuses a number with no answer as no such answer, and keeps the talk going', () => {
    const { talks, saying } = setup();
    const a = talker(0, 'A');
    talks.start(a);
    expect(talks.answer(4)).toMatchObject({ ok: false, code: TALK_REFUSAL.NO_SUCH_ANSWER });
    expect(talks.with).toBe(a);
    expect(saying()).toEqual(['test.ask']);
  });

  it('says a goodbye line for its usual time, not held up', () => {
    const { talks, speech, saying } = setup();
    talks.start(talker(0, 'A'));
    talks.answer(1);
    expect(saying()).toEqual(['test.bye']);
    for (let i = 0; i < 60 * 30; i++) speech.step(1 / 60);
    expect(saying()).toEqual([]);
  });

  it('runs anyone’s conversation through one answer command', () => {
    const { talks, memories } = setup();
    const registered: string[] = [];
    talks.registerCommands(
      {
        register: name => {
          registered.push(name);
          return () => {};
        },
      },
      [TEST.id],
    );
    expect(registered).toEqual([TalkCommand.ANSWER, TalkCommand.FORGET, TalkCommand.FRESH]);
    const a = talker(0, 'A'),
      b = talker(1, 'B');
    talks.start(a);
    expect(talks.with).toBe(a);
    talks.end();
    expect(talks.start(b)).toBe('B: ”ask”');
    expect(talks.with).toBe(b);
    expect(talks.answer(1)).toBe('You: ”a-yes” B: ”bye”');
    expect(memories.of(TEST.id).met).toBe(true);
  });
});

describe('the console’s talk-forget and talk-fresh', () => {
  const met = () => {
    const t = setup(),
      commands = new Commands();
    t.talks.registerCommands(commands, [TEST.id, 'other']);
    t.talks.start(talker(0, 'A'));
    t.memories.of('other').met = true;
    t.memories.keep();
    return { ...t, commands };
  };

  it('forgets one character, or all of them', () => {
    const one = met();
    expect(one.commands.execute('talk-forget test')).toMatchObject({ ok: true, text: 'test has forgotten you.' });
    expect(one.memories.of(TEST.id).met).toBe(false);
    expect(one.memories.of('other').met).toBe(true);
    const all = met();
    expect(all.commands.execute('talk-forget')).toMatchObject({ ok: true, text: 'Everyone has forgotten you.' });
    expect(all.memories.of(TEST.id).met).toBe(false);
    expect(all.memories.of('other').met).toBe(false);
  });

  it('refuses a name nobody has', () => {
    const { commands, memories } = met();
    expect(commands.execute('talk-forget nobody').ok).toBe(false);
    expect(memories.of(TEST.id).met).toBe(true);
  });

  it('starts one fresh for the visit', () => {
    const { commands, memories } = met();
    expect(commands.execute('talk-fresh test').ok).toBe(true);
    expect(memories.of(TEST.id).met).toBe(false);
  });
});
