import { describe, expect, it } from 'vitest';
import { filterShortcut, isFilterShortcut, matchesFilter } from '../../../wiki/src/lib/filter';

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

describe('isFilterShortcut', () => {
  const press = (
    key: string,
    held: Partial<Record<'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey', boolean>> = {},
    code = `Key${key.toUpperCase()}`,
  ) => ({
    key,
    code,
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    ...held,
  });

  it('takes ⌘K on a Mac and Ctrl K elsewhere, in either case', () => {
    expect(isFilterShortcut(press('k', { metaKey: true }), true)).toBe(true);
    expect(isFilterShortcut(press('K', { ctrlKey: true }), false)).toBe(true);
  });

  it('reads a keyboard without Latin letters by the key, and a Latin one by its letter', () => {
    expect(isFilterShortcut(press('л', { ctrlKey: true }, 'KeyK'), false)).toBe(true);
    // Dvorak: the K is where QWERTY has V
    expect(isFilterShortcut(press('k', { ctrlKey: true }, 'KeyV'), false)).toBe(true);
    expect(isFilterShortcut(press('v', { ctrlKey: true }, 'KeyK'), false)).toBe(false);
  });

  it("leaves the other platform's modifier, a bare K and K with another modifier alone", () => {
    expect(isFilterShortcut(press('k', { ctrlKey: true }), true)).toBe(false);
    expect(isFilterShortcut(press('k', { metaKey: true }), false)).toBe(false);
    expect(isFilterShortcut(press('k'), false)).toBe(false);
    expect(isFilterShortcut(press('k', { ctrlKey: true, shiftKey: true }), false)).toBe(false);
  });
});

describe('filterShortcut', () => {
  it("names the shortcut as each platform's keyboard does", () => {
    expect(filterShortcut(true)).toEqual({ hint: '⌘K', aria: 'Meta+K' });
    expect(filterShortcut(false)).toEqual({ hint: 'Ctrl K', aria: 'Control+K' });
  });
});
