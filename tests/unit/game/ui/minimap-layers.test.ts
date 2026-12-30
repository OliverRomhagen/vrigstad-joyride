import { describe, expect, it } from 'vitest';
import { MinimapLayer } from '#game/minimap-layers';
import { PanelId, Panels } from '#game/panels.svelte';
import { minimapSetting, Settings } from '#game/settings.svelte';
import { FocusTo, LAYERS_KEY, MinimapLayersMenu } from '#game/ui/minimap-layers.svelte';

const key = (code: string, target: unknown = null) =>
  ({ code, target, repeat: false, preventDefault() {} }) as unknown as KeyboardEvent;

// the list over a real window store and settings, with stand-ins for the view's elements
function setup({ started = true, mapHidden = false } = {}) {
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
  const menu = new MinimapLayersMenu({
    panels,
    settings,
    canvas: { focus: () => void focused.push(FocusTo.GAME) },
    input: { isGameKey: () => true },
    started,
    mapHidden,
  });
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
    menu.toggle(false);
    expect(menu.isOpen).toBe(true);
    expect(panels.isOpen(PanelId.MINIMAP_LAYERS)).toBe(true);
    expect(cursor.holds).toBe(1);
    menu.toggle(false);
    expect(menu.isOpen).toBe(false);
    expect(panels.isOpen(PanelId.MINIMAP_LAYERS)).toBe(false);
    expect(cursor.holds).toBe(0);
  });

  it('opens by neither O nor its button while the minimap is hidden, and leaves O to the game', () => {
    const { menu, panels } = setup({ mapHidden: true });
    expect(panels.takeKey(key(LAYERS_KEY.CODE))).toBe(false);
    menu.toggle(false);
    expect(menu.isOpen).toBe(false);
    expect(panels.isOpen(PanelId.MINIMAP_LAYERS)).toBe(false);
  });

  it('takes no key while closed, so the game keeps them', () => {
    const { panels, inside } = setup();
    expect(panels.takeKey(key('Escape'))).toBe(false);
    expect(panels.takeKey(key('Space', inside))).toBe(false);
  });

  it('closes on Esc, with focus back where it was opened from: the button from the keyboard, else the game', () => {
    const { menu, panels, focused } = setup();
    menu.toggle(true); // Enter on the button
    expect(panels.takeKey(key('Escape'))).toBe(true);
    expect(menu.isOpen).toBe(false);
    menu.toggle(false); // a click
    panels.takeKey(key('Escape'));
    panels.takeKey(key(LAYERS_KEY.CODE));
    panels.takeKey(key('Escape'));
    expect(focused).toEqual([FocusTo.BUTTON, FocusTo.GAME, FocusTo.GAME]);
  });

  it('keeps the keys the list uses from the game while focus is in it, and leaves the game the rest', () => {
    const { menu, panels, inside, outside } = setup();
    menu.open();
    for (const code of ['Space', 'Tab']) expect(panels.takeKey(key(code, inside))).toBe(true);
    for (const code of ['KeyW', 'KeyE', 'ShiftLeft', 'Enter', 'ArrowDown'])
      expect(panels.takeKey(key(code, inside))).toBe(false); // driving goes on
    expect(panels.takeKey(key('Space', outside))).toBe(false);
    expect(menu.isOpen).toBe(true);
  });

  it('leaves a held brake to the game, so its repeats never flip a switch', () => {
    const { menu, panels, inside } = setup();
    menu.open();
    let prevented = false;
    const held = {
      ...key('Space', inside),
      repeat: true,
      preventDefault: () => {
        prevented = true;
      },
    };
    expect(panels.takeKey(held as KeyboardEvent)).toBe(false);
    expect(prevented).toBe(true);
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

  it('opens on O, from the keyboard, with focus to go into the list, and closes on O with focus on the game', () => {
    const { menu, panels, focused } = setup();
    expect(panels.takeKey(key(LAYERS_KEY.CODE))).toBe(true);
    expect([menu.isOpen, menu.focusList]).toEqual([true, true]);
    expect(panels.takeKey(key(LAYERS_KEY.CODE))).toBe(true);
    expect(menu.isOpen).toBe(false);
    expect(focused).toEqual([FocusTo.GAME]);
  });

  it('leaves O to the game before Start', () => {
    const { menu, panels } = setup({ started: false });
    expect(panels.takeKey(key(LAYERS_KEY.CODE))).toBe(false);
    expect(menu.isOpen).toBe(false);
  });

  it('keeps focus where it is when opened by a click or a tap', () => {
    const { menu } = setup();
    menu.toggle(false);
    expect(menu.focusList).toBe(false);
  });

  it('sends focus to the game when a click on the button closes it, and to the button only for a keyboard press', () => {
    const { menu, focused } = setup();
    menu.toggle(false); // a click opens it
    menu.toggle(false); // a click closes it: Enter afterwards must not land on the button
    menu.toggle(true); // Enter opens it
    menu.toggle(true); // Enter closes it
    expect(focused).toEqual([FocusTo.GAME, FocusTo.BUTTON]);
  });

  it('closes when focus leaves it, but not for a click on its plate', () => {
    const { menu, inside, outside, focused } = setup();
    menu.open();
    menu.focusMoved(null);
    menu.focusMoved(inside as unknown as EventTarget);
    expect(menu.isOpen).toBe(true);
    menu.focusMoved(outside as unknown as EventTarget);
    expect(menu.isOpen).toBe(false);
    expect(focused).toEqual([]);
  });

  it('switches a layer through its setting', () => {
    const { menu, settings } = setup();
    expect(menu.shows(MinimapLayer.CARS)).toBe(true);
    menu.show(MinimapLayer.CARS, false);
    expect(settings.get(minimapSetting(MinimapLayer.CARS))).toBe(false);
    expect(menu.shows(MinimapLayer.CARS)).toBe(false);
  });
});
