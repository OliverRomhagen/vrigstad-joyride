import { describe, expect, it } from 'vitest';
import type { Poi } from '#world/data';
import { LANDMARKS } from '#world/landmarks';
import { NAMES_BY_WORD, signNames, TradeWord } from '#world/sign-names';
import data from '../../../data/vrigstad.json';

type Named = { text: string; small?: string };
const plain = (s: string) => s.toLowerCase().replace(/[^a-zåäöé]/g, ''),
  key = (n: Named) => plain(n.text + (n.small ?? ''));
/** each landmark's names once, however many boards it hangs them on (the foundry's three), but a name on two landmarks twice */
const landmarkNames = (ls: readonly { signs?: readonly Named[] }[]) =>
    ls.flatMap(l => (l.signs ?? []).filter((n, i, a) => a.findIndex(o => key(o) === key(n)) === i)),
  allDifferent = (ns: readonly Named[]) => new Set(ns.map(key)).size === ns.length,
  all = [...Object.values(NAMES_BY_WORD).flat(), ...landmarkNames(LANDMARKS)];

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
    expect(new Set(all.map(key)).size).toBe(all.length);
  });

  it("count a landmark's boards once but a name on two landmarks twice", () => {
    const press = { text: 'Under Press', small: 'Gjuteri' };
    expect(allDifferent(landmarkNames([{ signs: [press, press, press] }, { signs: [{ text: 'Såg' }] }]))).toBe(true);
    expect(allDifferent(landmarkNames([{ signs: [press] }, { signs: [press] }]))).toBe(false);
  });

  it('are none of the real ones on the map', () => {
    const real = (data.poi as Poi[]).flatMap(p => [p.n, p.br, p.op]).flatMap(n => (n ? [plain(n)] : []));
    for (const { text, small = '' } of all)
      for (const name of [plain(text), plain(text + small), plain(small + text)])
        expect(real, name).not.toContain(name);
  });
});
