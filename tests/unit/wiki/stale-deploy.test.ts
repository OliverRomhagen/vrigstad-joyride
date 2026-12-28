import { describe, expect, it } from 'vitest';
import { takeReload } from '../../../site/src/lib/stale-deploy';

function tabStore() {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
}
const blocked = () => {
  throw new Error('blocked');
};

describe('a file that fails to load (#2350)', () => {
  it('reloads the page once for a newer deploy, and again only for the one after it', () => {
    const store = tabStore();
    expect(takeReload('1', '2', store)).toBe(true);
    expect(takeReload('1', '2', store)).toBe(false); // the reload got the old page again, or two files failed at once
    expect(takeReload('2', '3', store)).toBe(true);
  });

  it('never reloads while the deploy it runs is the newest: the file is gone for good, or its code threw', () => {
    expect(takeReload('1', '1', tabStore())).toBe(false);
  });

  it('never reloads when the newest deploy is unknown, as offline', () => {
    const store = tabStore();
    expect(takeReload('1', null, store)).toBe(false);
    expect(takeReload('1', '2', store)).toBe(true); // back online
  });

  it('never reloads where the tab can’t remember that it did', () => {
    expect(takeReload('1', '2', null)).toBe(false);
    expect(takeReload('1', '2', { getItem: blocked, setItem: blocked })).toBe(false);
    expect(takeReload('1', '2', { getItem: () => null, setItem: blocked })).toBe(false);
  });
});
