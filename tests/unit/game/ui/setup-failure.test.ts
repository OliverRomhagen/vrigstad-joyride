import { afterEach, describe, expect, it, vi } from 'vitest';
import { LOADING_ATTR, showSetupFailure } from '#game/ui/setup-failure';

// the game page's elements it touches, as plain objects: Start is held (LOADING_ATTR) until the setup is done
function page(loading: boolean) {
  const el = (attrs: string[] = []) => ({
    hidden: false,
    textContent: '',
    hasAttribute: (a: string) => attrs.includes(a),
  });
  const els: Record<string, ReturnType<typeof el>> = {
    fail: el(),
    ui: el(),
    intro: el(),
    go: el(loading ? [LOADING_ATTR] : []),
  };
  els.fail!.hidden = true;
  vi.stubGlobal('document', { getElementById: (id: string) => els[id] ?? null });
  return els;
}

afterEach(() => vi.unstubAllGlobals());

describe('a setup that throws (#2196)', () => {
  it('shows the fail message with what broke, as text, over the start screen', () => {
    const els = page(true);
    expect(showSetupFailure(new TypeError('<b>roads</b> is undefined'))).toBe(true);
    expect(els.fail).toMatchObject({ hidden: false });
    expect(els.fail!.textContent).toContain('TypeError: <b>roads</b> is undefined'); // the markup as written, not parsed
    expect(els.ui!.hidden).toBe(true);
    expect(els.intro!.hidden).toBe(true); // Start with it: it can't be pressed for a game that won't come
  });

  it('names a thrown value that is not an Error', () => {
    const els = page(true);
    showSetupFailure('no roads');
    expect(els.fail!.textContent).toContain('no roads');
  });

  it('leaves a game whose setup was done alone', () => {
    const els = page(false);
    expect(showSetupFailure(new Error('late'))).toBe(false);
    expect(els.fail!.hidden).toBe(true);
    expect(els.intro!.hidden).toBe(false);
  });
});
