import { describe, expect, it, vi } from 'vitest';
import { MenuTab } from '#game/menu-tab';
import { pauseWhenHidden } from '#game/pause-menu';

function fakeDoc() {
  let listener: () => void = () => {};
  const doc = {
    hidden: false,
    addEventListener: (_type: string, fn: () => void) => {
      listener = fn;
    },
  };
  return {
    doc: doc as unknown as Document,
    setHidden: (h: boolean) => {
      doc.hidden = h;
      listener();
    },
  };
}

describe('pauseWhenHidden', () => {
  it('opens the menu on Play when the tab is hidden, not when it is shown', () => {
    const { doc, setHidden } = fakeDoc();
    const pause = { open: vi.fn() };
    pauseWhenHidden(doc, pause);
    setHidden(false);
    expect(pause.open).not.toHaveBeenCalled();
    setHidden(true);
    expect(pause.open).toHaveBeenCalledTimes(1);
    expect(pause.open).toHaveBeenCalledWith(false, MenuTab.PLAY); // you come back to Resume, wherever you were
  });
});
