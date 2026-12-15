import { describe, expect, it } from 'vitest';
import { type PanelEntry, PanelId, PanelKind, Panels } from '#game/panels.svelte';

// A store with a cursor that writes what it's asked into the log, and windows that write the keys they see and their closing
function store() {
  const log: string[] = [];
  const panels = new Panels({
    cursor: {
      holdCursor: () => void log.push('hold'),
      releaseCursor: () => void log.push('release'),
      relockLater: () => void log.push('relock later'),
    },
  });
  // takes: the key codes it uses while open, and those it uses while closed (§ opening the console)
  const add = (id: PanelId, kind: PanelKind, takes: { open?: string[]; closed?: string[] } = {}) => {
    const entry: PanelEntry = {
      id,
      kind,
      needsCursor: true,
      takeKey: e => {
        const used = (panels.isOpen(id) ? takes.open : takes.closed)?.includes(e.code) ?? false;
        if (used) log.push(`${id} ${e.code}`);
        return used;
      },
      close: () => {
        log.push(`close ${id}`);
        panels.close(id);
      },
    };
    panels.register(entry);
  };
  return { panels, log, add };
}
const key = (code: string) => ({ code }) as KeyboardEvent;

describe('Panels', () => {
  it('says what is open, and opens and closes each once', () => {
    const { panels, log, add } = store();
    add(PanelId.CONSOLE, PanelKind.WINDOW);
    add(PanelId.PAUSE, PanelKind.SCREEN);
    panels.open(PanelId.CONSOLE);
    panels.open(PanelId.CONSOLE);
    expect(panels.isOpen(PanelId.CONSOLE)).toBe(true);
    expect(panels.screenOpen).toBe(false); // the console is a window
    panels.close(PanelId.CONSOLE);
    panels.close(PanelId.CONSOLE);
    expect(log).toEqual(['hold', 'release']);
    panels.open(PanelId.PAUSE);
    expect(panels.screenOpen).toBe(true);
  });

  it('closes the open windows when a screen opens, after holding the cursor, so it stays free', () => {
    const { panels, log, add } = store();
    add(PanelId.CONSOLE, PanelKind.WINDOW);
    add(PanelId.MENU_PLATE, PanelKind.SCREEN);
    panels.open(PanelId.CONSOLE);
    panels.open(PanelId.MENU_PLATE);
    expect(log).toEqual(['hold', 'hold', 'close console', 'release']);
    expect(panels.isOpen(PanelId.CONSOLE)).toBe(false);
  });

  it('gives each key to the open ones from the top, then to the closed ones', () => {
    const { panels, log, add } = store();
    add(PanelId.CONSOLE, PanelKind.WINDOW, { open: ['Escape', 'KeyA'], closed: ['Backquote'] });
    add(PanelId.MENU_PLATE, PanelKind.SCREEN, { open: ['Escape', 'Digit1'], closed: ['KeyP'] });
    add(PanelId.GARAGE, PanelKind.SCREEN, { open: ['Escape', 'Digit1'] });
    expect(panels.takeKey(key('Backquote'))).toBe(true); // nothing open: § reaches the closed console
    expect(panels.takeKey(key('KeyW'))).toBe(false); // nobody's key: the game gets it
    panels.open(PanelId.MENU_PLATE);
    panels.open(PanelId.GARAGE); // on top
    panels.takeKey(key('Digit1'));
    panels.takeKey(key('KeyP')); // the open ones leave it, the closed console doesn't want it
    panels.close(PanelId.GARAGE);
    panels.takeKey(key('Escape'));
    expect(log.filter(l => l.includes(' '))).toEqual(['console Backquote', 'garage Digit1', 'menu-plate Escape']);
  });

  it('keeps a window under every screen', () => {
    const { panels, log, add } = store();
    add(PanelId.CONSOLE, PanelKind.WINDOW, { open: ['Escape'] });
    add(PanelId.PAUSE, PanelKind.SCREEN, { open: ['Escape'] });
    panels.open(PanelId.PAUSE);
    panels.open(PanelId.CONSOLE); // the console checks screenOpen first; were it opened anyway, it goes under
    panels.takeKey(key('Escape'));
    expect(log).toContain('pause Escape');
    expect(log).not.toContain('console Escape');
  });

  it('passes on that Esc let go of the lock, for one that needs the cursor', () => {
    const { panels, log, add } = store();
    add(PanelId.PAUSE, PanelKind.SCREEN);
    panels.open(PanelId.PAUSE, true);
    panels.open(PanelId.PAUSE, true); // a browser that also sends the Esc that freed the lock
    expect(log).toEqual(['hold', 'relock later', 'relock later']);
  });

  it('refuses an id registered twice, and one never registered', () => {
    const { panels, add } = store();
    add(PanelId.CONSOLE, PanelKind.WINDOW);
    expect(() => add(PanelId.CONSOLE, PanelKind.WINDOW)).toThrow(/already registered/);
    expect(() => panels.open(PanelId.GARAGE)).toThrow(/isn't registered/);
  });
});
