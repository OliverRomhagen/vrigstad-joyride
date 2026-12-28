import { describe, expect, it } from 'vitest';
import { shouldReload, staleFileFailed } from '../../../site/src/lib/stale-files';

// a tab's sessionStorage, as a plain map
const tabStorage = () => {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
  };
};

describe('shouldReload', () => {
  it('reloads a build once, and again only from a newer build', () => {
    expect(shouldReload('100', null, true)).toBe(true);
    expect(shouldReload('100', '100', true)).toBe(false);
    expect(shouldReload('200', '100', true)).toBe(true);
  });

  it('never reloads offline, where a reload only shows the browser’s error page', () => {
    expect(shouldReload('100', null, false)).toBe(false);
  });
});

describe('staleFileFailed', () => {
  it('reloads once per build, so a page served old again after its reload does not loop', () => {
    const storage = tabStorage();
    let reloads = 0;
    const deps = (version: string) => ({
      version,
      storage: () => storage,
      online: () => true,
      reload: () => void reloads++,
    });
    expect(staleFileFailed(deps('100'))).toBe(true);
    expect(staleFileFailed(deps('100'))).toBe(false);
    expect(reloads).toBe(1);
    // the reload brought the next deploy, which a later deploy then leaves behind in turn
    expect(staleFileFailed(deps('200'))).toBe(true);
    expect(reloads).toBe(2);
  });

  it('does not reload where storage is blocked, as nothing would then stop a loop', () => {
    let reloads = 0;
    const failed = staleFileFailed({
      version: '100',
      storage: () => {
        throw new Error('SecurityError');
      },
      online: () => true,
      reload: () => void reloads++,
    });
    expect(failed).toBe(false);
    expect(reloads).toBe(0);
  });
});
