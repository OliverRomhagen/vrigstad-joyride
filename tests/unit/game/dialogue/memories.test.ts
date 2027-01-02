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
});
