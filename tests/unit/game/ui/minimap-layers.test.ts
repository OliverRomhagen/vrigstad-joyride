import { describe, expect, it } from 'vitest';
import { MinimapLayer } from '#game/minimap-layers';
import { PanelId, Panels } from '#game/panels.svelte';
import { minimapSetting, Settings } from '#game/settings.svelte';
import { FocusTo, MinimapLayersMenu } from '#game/ui/minimap-layers.svelte';

const key = (code: string, target: unknown = null) =>
  ({ code, target, preventDefault() {} }) as unknown as KeyboardEvent;

// the list over a real window store and settings, with stand-ins for the view's elements
function setup() {
  const cursor = {
    holds: 0,
    holdCursor() {
      this.holds++;
    },
    releaseCursor() {
      this.holds--;
    },
    relockLater() {},
  };
  const panels = new Panels({ cursor });
  const settings = new Settings(null);
  const focused: string[] = [];
  const menu = new MinimapLayersMenu({ panels, settings, canvas: { focus: () => void focused.push(FocusTo.GAME) } });
  const inside = { inList: true },
    outside = { inList: false };
  menu.attach({
    root: { contains: n => (n as unknown as typeof inside)?.inList === true },
    button: { focus: () => void focused.push(FocusTo.BUTTON) },
  });
  return { menu, panels, settings, cursor, focused, inside, outside };
}

describe('MinimapLayersMenu', () => {
  it('opens as a window that frees the mouse, and closes again', () => {
    const { menu, panels, cursor } = setup();
    menu.toggle();
    expect(menu.isOpen).toBe(true);
    expect(panels.isOpen(PanelId.MINIMAP_LAYERS)).toBe(true);
    expect(cursor.holds).toBe(1);
    menu.toggle();
    expect(menu.isOpen).toBe(false);
    expect(panels.isOpen(PanelId.MINIMAP_LAYERS)).toBe(false);
    expect(cursor.holds).toBe(0);
  });

  it('takes no key while closed, so the game keeps them', () => {
    const { panels, inside } = setup();
    expect(panels.takeKey(key('Escape'))).toBe(false);
    expect(panels.takeKey(key('Space', inside))).toBe(false);
  });

  it('closes on Esc while open, with focus back on its button', () => {
    const { menu, panels, focused } = setup();
    menu.open();
    expect(panels.takeKey(key('Escape'))).toBe(true);
    expect(menu.isOpen).toBe(false);
    expect(focused).toEqual([FocusTo.BUTTON]);
  });

  it('keeps a key pressed in the list from the game, and leaves the game the rest', () => {
    const { menu, panels, inside, outside } = setup();
    menu.open();
    expect(panels.takeKey(key('Space', inside))).toBe(true);
    expect(panels.takeKey(key('KeyW', outside))).toBe(false);
    expect(menu.isOpen).toBe(true);
  });

  it('closes on a press outside it, with focus on the game, and stays open for one inside', () => {
    const { menu, inside, outside, focused } = setup();
    menu.open();
    menu.pressed(inside as unknown as EventTarget);
    expect(menu.isOpen).toBe(true);
    menu.pressed(outside as unknown as EventTarget);
    expect(menu.isOpen).toBe(false);
    expect(focused).toEqual([FocusTo.GAME]);
  });

  it('switches a layer through its setting', () => {
    const { menu, settings } = setup();
    expect(menu.shows(MinimapLayer.CARS)).toBe(true);
    menu.show(MinimapLayer.CARS, false);
    expect(settings.get(minimapSetting(MinimapLayer.CARS))).toBe(false);
    expect(menu.shows(MinimapLayer.CARS)).toBe(false);
  });
});
