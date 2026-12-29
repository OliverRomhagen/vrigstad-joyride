import { describe, expect, it } from 'vitest';
import type { Line } from '#game/dialogue/lines';
import { SAYINGS_MAX, type Saying, SpeakerKind, Speech } from '#game/sim/speech';
import { toastSecs } from '#game/sim/toast-secs';

const line = (id: string, sv = 'Hej hej.'): Line => ({ id, sv });
const person = (id: number) => ({ kind: SpeakerKind.PEDESTRIAN, id });

describe('what is being said', () => {
  it('stays as long as it takes to read, unless given a time, then is over', () => {
    const speech = new Speech(),
      long = line('a', 'Dä händer inte mycke på Torget. Men dä som händer, händer där.');
    speech.say(person(1), long);
    speech.say(person(2), line('b'), { secs: 2 });
    expect(speech.now.map(s => s.forS)).toEqual([toastSecs(long.sv), 2]);
    speech.step(2);
    expect(speech.now.map(s => s.line.id)).toEqual(['a']);
    speech.step(toastSecs(long.sv));
    expect(speech.now).toHaveLength(0);
  });

  it('is one line per speaker: a new one replaces theirs', () => {
    const speech = new Speech();
    speech.say(person(1), line('a'));
    speech.say(person(2), line('b'));
    speech.say(person(1), line('c'));
    expect(speech.now.map(s => s.line.id)).toEqual(['b', 'c']);
    expect(speech.saying(SpeakerKind.PEDESTRIAN, 1)?.line.id).toBe('c');
  });

  it('stops when the speaker is hushed', () => {
    const speech = new Speech();
    speech.say(person(1), line('a'));
    speech.hush(SpeakerKind.PEDESTRIAN, 1);
    expect(speech.saying(SpeakerKind.PEDESTRIAN, 1)).toBeNull();
    speech.hush(SpeakerKind.PEDESTRIAN, 7); // nobody: nothing happens
    expect(speech.now).toHaveLength(0);
  });

  it(`keeps at most ${SAYINGS_MAX} lines, dropping the one said longest ago`, () => {
    const speech = new Speech();
    for (let i = 0; i <= SAYINGS_MAX; i++) speech.say(person(i), line(String(i)));
    expect(speech.now).toHaveLength(SAYINGS_MAX);
    expect(speech.saying(SpeakerKind.PEDESTRIAN, 0)).toBeNull();
  });

  it('tells the rest of the game once, as each line is said', () => {
    const heard: Saying[] = [],
      speech = new Speech({ said: s => heard.push(s) });
    speech.say(person(1), line('a'));
    speech.step(1);
    expect(heard.map(s => s.line.id)).toEqual(['a']);
  });
});
