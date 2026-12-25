import { describe, expect, it } from 'vitest';
import type { Poi } from '#world/data';
import { NAMES_BY_WORD, signNames } from '#world/sign-names';
import { signFor } from '#world/signage';
import data from '../../../data/vrigstad.json';

const all = Object.values(NAMES_BY_WORD).flat();
const plain = (s: string) => s.toLowerCase().replace(/[^a-zåäöé]/g, '');

describe('signNames', () => {
  const barbers = Array.from({ length: 30 }, (_, i) => ({ id: 612268700 + i, word: 'Frisör' }));

  it('is the same whatever order the places come in, and no two share a name', () => {
    const four = barbers.slice(0, 4),
      names = signNames(four);
    expect(signNames([...four].reverse())).toEqual(names);
    expect(new Set([...names.values()].map(n => n.text + n.small)).size).toBe(4);
  });

  it('signs with the word of the trade once its names are taken, and where it has none', () => {
    const names = [...signNames(barbers).values()];
    expect(names.filter(n => n.text === 'Frisör' && !n.small)).toHaveLength(30 - NAMES_BY_WORD.Frisör.length);
    expect(signNames([{ id: 1, word: 'Apotek' }]).get(1)).toEqual({ text: 'Apotek' });
  });
});

describe('the names', () => {
  it('fit a sign and are all different', () => {
    for (const { text, small } of all) {
      expect(text.length, text).toBeLessThanOrEqual(12);
      expect(small?.length ?? 0, small).toBeLessThanOrEqual(14);
    }
    expect(new Set(all.map(n => plain(n.text + (n.small ?? '')))).size).toBe(all.length);
  });

  it('are for the trades in the village, by the word signFor gives them', () => {
    const words = (data.poi as Poi[]).map(p => signFor(p)?.text);
    for (const word of Object.keys(NAMES_BY_WORD)) expect(words).toContain(word);
  });

  it('are none of the real ones on the map', () => {
    const real = (data.poi as Poi[]).flatMap(p => [p.n, p.br, p.op]).flatMap(n => (n ? [plain(n)] : []));
    for (const { text, small = '' } of all)
      for (const name of [plain(text + small), plain(small + text)]) expect(real).not.toContain(name);
  });
});
