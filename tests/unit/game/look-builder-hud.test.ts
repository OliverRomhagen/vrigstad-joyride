import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Commands } from '#game/commands';
import { BuilderTab, LookBuilder } from '#game/look-builder';
import { LookBuilderHud } from '#game/look-builder-hud';
import { Panels } from '#game/panels.svelte';
import { DEFAULT_APPEARANCE } from '#game/sim/appearance';
import { Playable } from '#game/sim/playable';

// Node has no DOM, so the screen gets stubs that carry only what opening it touches: the two elements it writes its
// view and its live line into, the classes it sets on the page, and a document with no focus in it. What the screen
// draws is checked in a browser; these check what `look` does with its tab.
function element() {
  return {
    innerHTML: '',
    textContent: '',
    hidden: true,
    classList: { add() {}, remove() {}, toggle() {} },
    querySelector: () => null,
    querySelectorAll: () => [],
    contains: () => false,
    addEventListener() {},
  };
}
function hud(opts: { playingAs?: Playable | null; refusal?: string | null } = {}) {
  const view = element(),
    live = element();
  const root = {
    ...element(),
    firstElementChild: view,
    lastElementChild: live,
    ownerDocument: { activeElement: null, getElementById: () => null },
  };
  const builder = new LookBuilder({ look: DEFAULT_APPEARANCE, save() {}, playingAs: opts.playingAs ?? null });
  const panels = new Panels({ cursor: { holdCursor() {}, releaseCursor() {}, relockLater() {} } });
  const commands = new Commands();
  new LookBuilderHud({
    root: root as unknown as HTMLElement,
    body: element() as unknown as HTMLElement,
    builder,
    panels,
    commands,
    refusal: () => opts.refusal ?? null,
    turnCamera() {},
    dress() {},
    preview() {},
    playAs() {},
  });
  return { builder, commands };
}

describe('look', () => {
  // the screen's code names these page globals: instanceof checks and the selector it escapes
  beforeEach(() => {
    vi.stubGlobal('HTMLElement', class {});
    vi.stubGlobal('HTMLButtonElement', class {});
    vi.stubGlobal('CSS', { escape: (s: string) => s });
  });
  afterEach(() => void vi.unstubAllGlobals());

  it('opens on the tab it is given', () => {
    const { builder, commands } = hud({ playingAs: Playable.YOU });
    builder.setTab(BuilderTab.LOOK);
    const out = commands.execute(`look ${BuilderTab.CHARACTERS}`);
    expect(out.ok).toBe(true);
    expect(builder.isOpen).toBe(true);
    expect(builder.tab).toBe('characters');
  });

  it('refuses a tab the builder has not got, and stays shut', () => {
    const { builder, commands } = hud(); // no characters lab: only Your look
    const out = commands.execute(`look ${BuilderTab.CHARACTERS}`);
    expect(out).toMatchObject({ ok: false, code: 'no-tab' });
    expect(builder.isOpen).toBe(false);
  });

  it('refuses with the reason while something else holds you', () => {
    const { builder, commands } = hud({ playingAs: Playable.YOU, refusal: 'You are in a car.' });
    const out = commands.execute(`look ${BuilderTab.CHARACTERS}`);
    expect(out).toEqual({ ok: false, code: 'busy', text: 'You are in a car.' });
    expect(builder.isOpen).toBe(false);
  });
});
