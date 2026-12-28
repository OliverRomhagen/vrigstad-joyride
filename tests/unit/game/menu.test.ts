import { describe, expect, it } from 'vitest';
import { esc, MenuPlate, type MenuPlateDeps, menuOwnsKey, menuSharesKey } from '#game/menu';
import { Panels } from '#game/panels.svelte';
import type { MenuItem, Pet } from '#game/pets';

// Node has no DOM, so the plate gets a stub that carries only what the plate touches: the buttons it writes into its HTML,
// the title it puts the name field after, and what it contains.
type Button = { dataset: { k: string } };
type Field = {
  value: string;
  type: string;
  autocomplete: string;
  spellcheck: boolean;
  focused: boolean;
  setAttribute(): void;
  focus(): void;
  select(): void;
};
function plate() {
  let buttons: Button[] = [],
    field: Field | null = null;
  const kmenu = {
    hidden: true,
    set innerHTML(html: string) {
      buttons = [...html.matchAll(/data-k="([^"]*)"/g)].map(m => ({ dataset: { k: m[1] } }));
      field = null;
    },
    querySelectorAll: () => buttons,
    querySelector: (sel: string) =>
      sel === 'p'
        ? {
            after(el: Field) {
              field = el;
            },
          }
        : (buttons.find(b => sel === '[data-k="' + b.dataset.k + '"]') ?? null),
    contains: (t: unknown) => t !== null && (t === field || buttons.includes(t as Button)),
    addEventListener() {},
  };
  const calls: string[] = [];
  const game = { hasPets: false },
    cursor: string[] = [];
  // the store with a cursor that only says when it is held and let go: Input's own tests cover what that does to the lock
  const panels = new Panels({
    cursor: {
      holdCursor: () => void cursor.push('hold'),
      releaseCursor: () => void cursor.push('release'),
      relockLater: () => void cursor.push('relock later'),
    },
  });
  const deps: MenuPlateDeps = {
    kmenu: kmenu as unknown as HTMLElement,
    canvas: { focus: () => void calls.push('focus') },
    doc: {
      createElement: (() => ({
        value: '',
        type: '',
        autocomplete: '',
        spellcheck: true,
        focused: false,
        setAttribute() {},
        focus() {
          this.focused = true;
        },
        select() {},
      })) as unknown as Document['createElement'],
    },
    panels,
    get hasPets() {
      return game.hasPets;
    },
    openPets: () => void calls.push('pets'),
    toast: msg => void calls.push('toast ' + msg),
  };
  const menu = new MenuPlate(deps);
  return { menu, kmenu, calls, cursor, game, panels, field: () => field };
}
function key(code: string, target: unknown = null) {
  const e = {
    code,
    target,
    repeat: false,
    isComposing: false,
    prevented: false,
    preventDefault: () => (e.prevented = true),
  };
  return e as unknown as KeyboardEvent & { prevented: boolean };
}
const YES_NO: MenuItem[] = [
  ['yes', 'Ja'],
  ['no', 'Nej'],
];
function pet(name: string) {
  const renamed: string[] = [];
  const p = {
    name,
    home: false,
    rename: (n: string) => {
      renamed.push(n);
      return n;
    },
    call() {},
    sendHome() {},
    free() {},
  } satisfies Pet;
  return { p, renamed };
}

describe('MenuPlate', () => {
  it('opens, picks a numbered item and closes', () => {
    const { menu, kmenu } = plate(),
      picked: string[] = [];
    menu.openMenu('cat', 'Katt', YES_NO, k => picked.push(k));
    expect(kmenu.hidden).toBe(false);
    expect(menu.menuKind).toBe('cat');
    const e = key('Digit1');
    expect(menu.menuKey(e)).toBe(true);
    expect(e.prevented).toBe(true);
    expect(picked).toEqual(['yes']);
    expect(kmenu.hidden).toBe(true);
    expect(menu.menuKind).toBe(null);
  });

  it('picks no on Esc, and not on the number of the no item', () => {
    const { menu } = plate(),
      picked: string[] = [];
    menu.openMenu('cat', 'Katt', YES_NO, k => picked.push(k));
    menu.menuKey(key('Digit2'));
    expect(picked).toEqual([]);
    menu.menuKey(key('Escape'));
    expect(picked).toEqual(['no']);
  });

  it("picks nothing on a number key's repeat, held since before the menu opened", () => {
    const { menu, kmenu } = plate(),
      picked: string[] = [];
    menu.openMenu('cat', 'Katt', YES_NO, k => picked.push(k));
    // a control that shares the key keeps it held: its repeats reach the menu first, and are kept from the game
    expect(menu.menuKey(Object.assign(key('Digit1'), { repeat: true }))).toBe(true);
    expect(picked).toEqual([]);
    expect(kmenu.hidden).toBe(false);
    menu.menuKey(key('Digit1'));
    expect(picked).toEqual(['yes']);
  });

  it('picks nothing in the next menu on the repeat of the key that opened it', () => {
    const { menu, kmenu } = plate(),
      picked: string[] = [];
    menu.openMenu('pets', 'Dina djur', YES_NO, () => menu.openMenu('pets', 'Misse', YES_NO, k => picked.push(k)));
    menu.menuKey(key('Numpad1')); // opens the pet's menu
    menu.menuKey(Object.assign(key('Numpad1'), { repeat: true }));
    expect(picked).toEqual([]);
    expect(kmenu.hidden).toBe(false);
  });

  it('stays open, with the cursor free, when a choice opens the next menu', () => {
    const { menu, kmenu, cursor, panels } = plate(),
      picked: string[] = [];
    menu.openMenu('pets', 'Dina djur', YES_NO, () => menu.openMenu('pets', 'Säker?', YES_NO, k => picked.push(k)));
    menu.menuKey(key('Digit1'));
    expect(kmenu.hidden).toBe(false);
    expect(panels.screenOpen).toBe(true);
    expect(cursor).toEqual(['hold']);
    menu.menuKey(key('Digit1'));
    expect(picked).toEqual(['yes']);
    expect(kmenu.hidden).toBe(true);
    expect(panels.screenOpen).toBe(false);
    expect(cursor).toEqual(['hold', 'release']);
  });

  it('holds the cursor once while a menu is open, however many menus follow, and lets it go on close', () => {
    const { menu, cursor } = plate();
    menu.openMenu('cat', 'Katt', YES_NO, () => {});
    menu.openMenu('cat', 'Katt igen', YES_NO, () => {}); // already open: doesn't hold it twice
    menu.closeMenu();
    menu.closeMenu(); // closed already: doesn't let go twice
    expect(cursor).toEqual(['hold', 'release']);
  });

  it('closes once what keeps it open no longer holds', () => {
    const { menu, kmenu } = plate();
    let near = true;
    menu.openMenu(
      'kiosk',
      'Kiosken',
      YES_NO,
      () => {},
      () => near,
    );
    menu.closeIfLeft();
    expect(kmenu.hidden).toBe(false);
    near = false;
    menu.closeIfLeft();
    expect(kmenu.hidden).toBe(true);
  });

  it('saves a new name on Enter', () => {
    const { menu, kmenu, calls, field } = plate(),
      { p, renamed } = pet('Misse');
    menu.openRename(p);
    const nameIn = field()!;
    expect(nameIn.value).toBe('Misse');
    expect(nameIn.focused).toBe(true);
    nameIn.value = 'Sotis';
    expect(menu.menuKey(key('KeyS', nameIn))).toBe(true); // typing doesn't reach the game
    expect(renamed).toEqual([]);
    menu.menuKey(key('Enter', nameIn));
    expect(renamed).toEqual(['Sotis']);
    expect(kmenu.hidden).toBe(true);
    expect(calls).toContain('focus');
    expect(calls.some(c => c.startsWith('toast'))).toBe(true);
  });

  it('keeps a key held since before the name field opened from typing in it', () => {
    const { menu, field } = plate(),
      { p } = pet('Misse');
    menu.openRename(p);
    const held = Object.assign(key('Digit3', field()), { repeat: true });
    expect(menu.menuKey(held)).toBe(true);
    expect(held.prevented).toBe(true); // the browser doesn't type it
    // a key pressed in the field types as it's held
    menu.menuKey(key('KeyS', field()));
    const typed = Object.assign(key('KeyS', field()), { repeat: true });
    menu.menuKey(typed);
    expect(typed.prevented).toBe(false);
  });

  it('cancels a rename on Esc, and ignores a blank name', () => {
    const { menu, kmenu, calls, field } = plate(),
      { p, renamed } = pet('Misse');
    menu.openRename(p);
    field()!.value = 'Sotis';
    menu.menuKey(key('Escape', field()));
    expect(kmenu.hidden).toBe(true);
    menu.openRename(p);
    field()!.value = '   ';
    menu.menuKey(key('Enter', field()));
    expect(renamed).toEqual([]);
    expect(calls.some(c => c.startsWith('toast'))).toBe(false);
  });

  it('saves a rename on Enter while focus is in the game', () => {
    const { menu, kmenu, field } = plate(),
      { p, renamed } = pet('Misse');
    menu.openRename(p);
    field()!.value = 'Sotis';
    expect(menu.menuKey(key('Enter'))).toBe(true);
    expect(renamed).toEqual(['Sotis']);
    expect(kmenu.hidden).toBe(true);
  });

  it('toggles your pets on P once you have one', () => {
    const { menu, calls, game } = plate();
    expect(menu.menuKey(key('KeyP'))).toBe(false);
    game.hasPets = true;
    expect(menu.menuKey(key('KeyP'))).toBe(true);
    expect(calls).toEqual(['pets']);
    expect(menu.menuKey(Object.assign(key('KeyP'), { repeat: true }))).toBe(false); // holding P doesn't flicker the menu
    // Ctrl+P and ⌘P are the browser's Print; Option+P, crouched on a Mac, still opens them
    expect(menu.menuKey(Object.assign(key('KeyP'), { ctrlKey: true }))).toBe(false);
    expect(menu.menuKey(Object.assign(key('KeyP'), { metaKey: true }))).toBe(false);
    menu.menuKey(Object.assign(key('KeyP'), { altKey: true }));
    expect(calls).toEqual(['pets', 'pets']);
    menu.closeMenu();
    calls.length = 1;
    menu.openMenu('cat', 'Katt', YES_NO, () => {});
    menu.menuKey(key('KeyP'));
    expect(calls).toEqual(['pets', 'pets']); // from another menu, P opens your pets
    menu.openMenu('pets', 'Dina djur', YES_NO, () => {});
    menu.menuKey(key('KeyP'));
    expect(menu.menuKind).toBe(null);
  });
});

describe('menuOwnsKey', () => {
  it('names every key the plate keeps, open or not, so a control can’t take one', () => {
    for (const code of ['Enter', 'NumpadEnter', 'Escape', 'KeyP']) expect(menuOwnsKey(code), code).toBe(true);
    for (const code of ['Digit1', 'Numpad9', 'KeyX', 'F1']) expect(menuOwnsKey(code), code).toBe(false);
  });
  it('shares the number keys, which pick an option only while a menu is open', () => {
    // a number key closes the menu it picks in, and its next repeat would press a control on it: only a control that
    // ignores repeats may share one
    for (const code of ['Digit1', 'Digit9', 'Numpad1', 'Numpad9']) expect(menuSharesKey(code), code).toBe(true);
    for (const code of ['Digit0', 'Numpad0', 'Enter', 'KeyP']) expect(menuSharesKey(code), code).toBe(false); // no option 0
  });
});

describe('esc', () => {
  it('escapes HTML in a name', () => {
    expect(esc('<b>"Sotis" & co\'</b>')).toBe('&#60;b&#62;&#34;Sotis&#34; &#38; co&#39;&#60;/b&#62;');
  });
});
