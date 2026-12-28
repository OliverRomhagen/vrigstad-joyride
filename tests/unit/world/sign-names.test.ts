import { describe, expect, it } from 'vitest';
import type { Poi } from '#world/data';
import { LANDMARKS } from '#world/landmarks';
import { NAMES_BY_WORD, signNames, TradeWord } from '#world/sign-names';
import data from '../../../data/vrigstad.json';

const plain = (s: string) => s.toLowerCase().replace(/[^a-zåäöé]/g, '');
// one of each name a landmark hangs up more than once: the same name at two places is still a repeat
const landmarks = LANDMARKS.flatMap(l => [
    ...new Map((l.signs ?? []).map(n => [plain(n.text + (n.small ?? '')), n])).values(),
  ]),
  all = [...Object.values(NAMES_BY_WORD).flat(), ...landmarks];
describe('signNames', () => {
  const barbers = Array.from({ length: 30 }, (_, i) => ({ id: 612268700 + i, word: TradeWord.HAIRDRESSER }));

  it('is the same whatever order the places come in, and no two share a name', () => {
    const four = barbers.slice(0, 4),
      names = signNames(four);
    expect(signNames([...four].reverse())).toEqual(names);
    expect(new Set([...names.values()].map(n => n.text + n.small)).size).toBe(4);
  });

  it('signs with the word of the trade once its names are taken, and where it has none', () => {
    const names = [...signNames(barbers).values()];
    expect(names.filter(n => n.text === 'Frisör' && !n.small)).toHaveLength(30 - NAMES_BY_WORD.Frisör!.length);
    expect(signNames([{ id: 1, word: TradeWord.PHARMACY }]).get(1)).toEqual({ text: 'Apotek' });
  });
});

describe('the names', () => {
  it('fit a sign and are all different', () => {
    for (const { text, small } of all) {
      expect(text.length, text).toBeLessThanOrEqual(14);
      expect(small?.length ?? 0, small).toBeLessThanOrEqual(14);
    }
    expect(new Set(all.map(n => plain(n.text + (n.small ?? '')))).size).toBe(all.length);
  });

  it('are none of the real ones on the map', () => {
    const real = (data.poi as Poi[]).flatMap(p => [p.n, p.br, p.op]).flatMap(n => (n ? [plain(n)] : []));
    for (const { text, small = '' } of all)
      for (const name of [plain(text), plain(text + small), plain(small + text)])
        expect(real, name).not.toContain(name);
  });
});
