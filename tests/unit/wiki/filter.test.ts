import { describe, expect, it } from 'vitest';
import { matchesFilter } from '../../../wiki/src/lib/filter';

const pelle = { title: 'Plåt-Pelle', summary: 'Runs Skroten, the scrapyard.', tags: ['garage', 'money'] };

describe('matchesFilter', () => {
  it('finds every page with an empty query', () => {
    expect(matchesFilter('  ', pelle)).toBe(true);
  });

  it('reads the title, the summary and the tags, in any case and without accents', () => {
    expect(matchesFilter('plat', pelle)).toBe(true);
    expect(matchesFilter('SCRAPYARD', pelle)).toBe(true);
    expect(matchesFilter('money', pelle)).toBe(true);
  });

  it('needs every word, in any order', () => {
    expect(matchesFilter('money pelle', pelle)).toBe(true);
    expect(matchesFilter('pelle kiosk', pelle)).toBe(false);
  });

  it('takes a page with no summary or tags', () => {
    expect(matchesFilter('map', { title: 'The map' })).toBe(true);
  });
});
