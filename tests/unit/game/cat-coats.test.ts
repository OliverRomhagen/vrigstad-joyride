import { describe, expect, it } from 'vitest';
import { CAT_COATS, catParts } from '#game/cat-coats';

const BASE_BOXES = 24; // legs 4, body 3, head 8, ears 6, tail 3

describe('catParts', () => {
  it('builds every coat standing on the ground: no box reaches more than a centimetre below y = 0', () => {
    for (const coat of CAT_COATS)
      for (const [, h, , , y] of catParts(coat)) expect(y - h / 2).toBeGreaterThanOrEqual(-0.01);
  });

  it('builds the base cat, a bib for the coats that have one, and each coat’s marks', () => {
    for (const coat of CAT_COATS) {
      const marks = Object.values(coat.marks).reduce((n, m) => n + m.length, 0);
      expect(catParts(coat)).toHaveLength(BASE_BOXES + (coat.bib ? 1 : 0) + marks);
    }
  });

  it('paints the body, both eyes and both ears in the coat’s colours', () => {
    for (const coat of CAT_COATS) {
      const colours = catParts(coat).map(p => p[6]);
      for (const c of [coat.body, coat.legs, ...coat.eyes, ...coat.ears]) expect(colours).toContain(c);
    }
  });
});

describe('CAT_COATS', () => {
  it('has the patterned coats next to the solid ones, each under its own kebab-case id', () => {
    const ids = CAT_COATS.map(c => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/);
    expect(ids).toEqual(expect.arrayContaining(['tuxedo', 'tabby', 'calico', 'tortie', 'bicolour']));
  });
});
