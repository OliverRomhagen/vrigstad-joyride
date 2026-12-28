import { describe, expect, it } from 'vitest';
import { type BoxPart, TaperTo } from '#game/box-part';
import { allParts, castParts } from '#game/cast/body';
import { DRAGEN, DRAUGR, KnallenCastId, knallen, lifted } from '#game/cast/knallen';

const top = (parts: BoxPart[]) => Math.max(...parts.map(p => p[4] + p[1] / 2));
const bottom = (parts: BoxPart[]) => Math.min(...parts.map(p => p[4] - p[1] / 2));
const colours = (parts: BoxPart[]) => new Set(parts.map(p => p[6]));

describe('Knallen, Dragen and Draugr', () => {
  it('stand on the ground with the drafts’ ids, which seed their grime', () => {
    for (const [p, id] of [
      [knallen(), 'knallen'],
      [DRAGEN, 'dragen'],
      [DRAUGR, 'draugr'],
    ] as const) {
      expect(p.id).toBe(id);
      expect(bottom(allParts(castParts(p)))).toBeCloseTo(0, 1);
    }
    expect(Object.values(KnallenCastId)).toEqual(['knallen', 'dragen', 'draugr']);
  });

  it('raises the staff over his head when armed', () => {
    expect(top(allParts(castParts(knallen(true))))).toBeGreaterThan(top(allParts(castParts(knallen()))));
  });

  it('keeps Dragen’s burgundy and outline on Draugr, hunched lower, with the grin gone', () => {
    const day = allParts(castParts(DRAGEN)),
      night = allParts(castParts(DRAUGR));
    expect(colours(night).has('#8e3b5a')).toBe(true); // the guitar and scarf nobody else wears
    expect(top(night)).toBeLessThan(top(day)); // the headstock no longer over his head
    expect(DRAGEN.face?.teeth).toBe(true);
    expect(DRAUGR.face?.teeth).toBeFalsy();
    // the guitar's headstock scrapes the ground behind him
    expect(night.some(p => p[6] === '#8e3b5a' && p[4] - p[1] / 2 < 0.05 && p[5] < 0)).toBe(true);
  });
});

describe('lifted', () => {
  it('moves a tapered box with its taper', () => {
    const tuft: BoxPart = [0.05, 0.04, 0.05, 0.1, 0.2, 0.3, '#45423e', { to: TaperTo.UP, tip: [0.5, 0.5] }];
    expect(lifted([tuft], 1, 2, 3)).toEqual([
      [0.05, 0.04, 0.05, 1.1, 2.2, 3.3, '#45423e', { to: TaperTo.UP, tip: [0.5, 0.5] }],
    ]);
  });
});
