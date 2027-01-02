import { describe, expect, it } from 'vitest';
import { MEMORIES_KEY, TalkMemories } from '#game/dialogue/memories';

function storage(raw?: string) {
  const data = new Map<string, string>(raw === undefined ? [] : [[MEMORIES_KEY, raw]]);
  return { data, getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
}
const NEVER_MET = { met: false, flags: [] };

describe('what the characters remember of you', () => {
  it('lasts a reload, each character’s apart', () => {
    const s = storage(),
      first = new TalkMemories(() => s);
    first.of('pastorn').met = true;
    first.of('pastorn').flags.push('asked-bible');
    first.keep();
    const again = new TalkMemories(() => s);
    expect(again.of('pastorn')).toEqual({ met: true, flags: ['asked-bible'] });
    expect(again.of('gunnar')).toEqual(NEVER_MET);
  });

  it('keeps what another tab was told since', () => {
    const s = storage(),
      one = new TalkMemories(() => s),
      two = new TalkMemories(() => s);
    one.of('pastorn');
    two.of('pastorn').flags.push('b');
    two.keep();
    one.of('pastorn').flags.push('a');
    one.keep();
    expect(new TalkMemories(() => s).of('pastorn').flags.sort()).toEqual(['a', 'b']);
  });

  it('reads a damaged save as never met, and writes over it', () => {
    for (const raw of [
      '{',
      '7',
      'null',
      '{"v":1,"talks":null}',
      '{"v":1,"talks":{"pastorn":{"met":"yes","flags":3}}}',
    ]) {
      const s = storage(raw),
        memories = new TalkMemories(() => s);
      expect(memories.of('pastorn'), raw).toEqual(NEVER_MET);
      memories.of('pastorn').met = true;
      memories.keep();
      expect(new TalkMemories(() => s).of('pastorn').met, raw).toBe(true);
    }
  });

  it('leaves a newer game’s save alone', () => {
    const newer = '{"v":2,"talks":{}}',
      s = storage(newer),
      memories = new TalkMemories(() => s);
    memories.of('pastorn').met = true;
    memories.keep();
    expect(s.data.get(MEMORIES_KEY)).toBe(newer);
  });

  it('lasts the visit where the storage is blocked', () => {
    const memories = new TalkMemories(() => {
      throw new Error('blocked');
    });
    memories.of('pastorn').met = true;
    memories.keep();
    expect(memories.of('pastorn').met).toBe(true);
  });

  it('forgets a character for good, in the object already handed out too', () => {
    const s = storage(),
      memories = new TalkMemories(() => s),
      pastorn = memories.of('pastorn');
    pastorn.met = true;
    pastorn.flags.push('asked-bible');
    memories.of('gunnar').met = true;
    memories.keep();
    expect(memories.forget('pastorn')).toBe(true);
    expect(pastorn).toEqual(NEVER_MET);
    const again = new TalkMemories(() => s);
    expect(again.of('pastorn')).toEqual(NEVER_MET);
    expect(again.of('gunnar').met).toBe(true);
  });

  it('forgets every character, one not asked about this visit too', () => {
    const s = storage('{"v":1,"talks":{"pastorn":{"met":true,"flags":[]},"gunnar":{"met":true,"flags":[]}}}'),
      memories = new TalkMemories(() => s),
      pastorn = memories.of('pastorn');
    expect(memories.forget()).toBe(true);
    expect(pastorn).toEqual(NEVER_MET);
    expect(new TalkMemories(() => s).of('gunnar')).toEqual(NEVER_MET);
  });

  it('says when the save stays as it was', () => {
    const newer = '{"v":2,"talks":{}}',
      s = storage(newer);
    expect(new TalkMemories(() => s).forget()).toBe(false);
    expect(s.data.get(MEMORIES_KEY)).toBe(newer);
    const blocked = new TalkMemories(() => {
      throw new Error('blocked');
    });
    const pastorn = blocked.of('pastorn');
    pastorn.met = true;
    expect(blocked.forget()).toBe(false);
    expect(pastorn).toEqual(NEVER_MET); // forgotten for this visit all the same
  });

  it('starts fresh for a visit without losing what is saved', () => {
    const s = storage('{"v":1,"talks":{"pastorn":{"met":true,"flags":["a"]}}}'),
      memories = new TalkMemories(() => s),
      pastorn = memories.of('pastorn');
    memories.fresh('pastorn');
    expect(pastorn).toEqual(NEVER_MET);
    pastorn.met = true;
    pastorn.flags.push('b');
    memories.keep();
    // what was saved doesn't come back into this visit's, and isn't lost from the save either
    expect(pastorn).toEqual({ met: true, flags: ['b'] });
    expect(new TalkMemories(() => s).of('pastorn').flags.sort()).toEqual(['a', 'b']);
  });

  it('starts fresh one not asked about yet', () => {
    const s = storage('{"v":1,"talks":{"pastorn":{"met":true,"flags":[]}}}'),
      memories = new TalkMemories(() => s);
    memories.fresh('pastorn');
    expect(memories.of('pastorn')).toEqual(NEVER_MET);
  });
});
