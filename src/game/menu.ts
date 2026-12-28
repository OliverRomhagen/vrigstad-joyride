// The menu plate: small menus on one plate over the game (the kiosk's one lucka, a cat, your pets, naming a pet).
// Number keys / Esc, or tap; walking away closes it. DOM over the canvas.
// Moved from src/game/main.ts (#177); main.ts passes in what the plate reads from the rest of the game.
import { PanelId, PanelKind, type Panels } from './panels.svelte';
import type { MenuItem, Pet } from './pets';

// The plate's keys, as KeyboardEvent.code: a number picks an option, Enter saves, Esc closes, and P opens your pets
const NUMBER_KEY = /^(?:Digit|Numpad)([1-9])$/,
  OK_KEYS = ['Enter', 'NumpadEnter'],
  CLOSE_KEY = 'Escape',
  PETS_KEY = 'KeyP';
/** The item keys the plate itself knows: `OK` gets Enter, and `NO`, the last item, gets Esc and closes it. */
export const MenuKey = { OK: 'ok', NO: 'no' } as const;
/** Whether the menus use this key, with a menu open or not: Input then refuses it to a module's control. */
export const menuOwnsKey = (code: string) => OK_KEYS.includes(code) || code === CLOSE_KEY || code === PETS_KEY;
/** Whether the menus use this key only while one is open: the number keys, which a control that ignores repeats may share. */
export const menuSharesKey = (code: string) => NUMBER_KEY.test(code);

/** What the menu plate reads from the rest of the game. The getters are read when used, so main.ts can declare those later. */
export interface MenuPlateDeps {
  kmenu: HTMLElement; // the plate
  canvas: Pick<HTMLElement, 'focus'>; // focus goes back to the game after a tapped choice
  doc: Pick<Document, 'createElement'>;
  panels: Pick<Panels, 'register' | 'open' | 'close'>; // frees the cursor while a menu is open, and closes the dev console
  readonly hasPets: boolean; // P opens your pets only once you have one
  openPets: () => void;
  toast: (msg: string, secs?: number) => void;
}

/** The one menu that can be open at a time: what it shows, what a choice does, and what keeps it open. */
export class MenuPlate {
  private readonly g: MenuPlateDeps;
  private menuPick: ((k: string) => void) | null = null; // what a choice does
  private menuStay: (() => boolean) | null = null; // what keeps the menu open (checked 4 times a second; none: stays open)
  private nameIn: HTMLInputElement | null = null;
  private downInName = new Set<string>(); // keys that went down in the name field: only their repeats type there
  private kind: string | null = null;

  constructor(g: MenuPlateDeps) {
    this.g = g;
    g.panels.register({
      id: PanelId.MENU_PLATE,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.menuKey,
      close: this.closeMenu,
    });
    g.kmenu.addEventListener('click', e => {
      const b = (e.target as Element).closest('button');
      if (b) {
        this.menuChoose(b.dataset.k!);
        g.canvas.focus();
      }
    });
  }

  /** Which menu is open: 'kiosk', 'cat', 'adopt', 'pets', 'gateway', or null. */
  get menuKind() {
    return this.kind;
  }

  // items are [key, label]; the MenuKey.NO item is last and gets Esc. note: a plain line of text under the title (a lab
  // gateway's notice). The title goes in as HTML: the game's own text only, never a name a player typed
  openMenu = (
    kind: string,
    title: string,
    items: MenuItem[],
    pick: (k: string) => void,
    stay: (() => boolean) | null = null,
    note: string | null = null,
  ) => {
    const { kmenu, panels } = this.g;
    this.nameIn = null;
    kmenu.innerHTML =
      '<p id="kmenu-t">' +
      title +
      '</p>' +
      items
        .map(
          ([k, label], i) =>
            '<button type="button" data-k="' +
            k +
            '"><kbd>' +
            (k === MenuKey.NO ? 'Esc' : k === MenuKey.OK ? 'Enter' : i + 1) +
            '</kbd>' +
            label +
            '</button>',
        )
        .join('');
    if (note) {
      const p = document.createElement('p');
      p.className = 'kmenu-note';
      p.textContent = note;
      kmenu.querySelector('#kmenu-t')?.after(p);
    }
    this.kind = kind;
    this.menuPick = pick;
    this.menuStay = stay;
    kmenu.hidden = false;
    panels.open(PanelId.MENU_PLATE); // closes the dev console, and keeps the cursor it freed
  };
  closeMenu = () => {
    const { kmenu, panels } = this.g;
    kmenu.hidden = true;
    this.nameIn = null;
    this.kind = this.menuPick = this.menuStay = null;
    panels.close(PanelId.MENU_PLATE); // locks the mouse again if it was locked before
  };
  // a choice can open the next menu (a pet's "are you sure?"): then the menu stays up, and the cursor stays free
  menuChoose(k: string) {
    const pick = this.menuPick;
    this.menuPick = null;
    if (pick) pick(k);
    if (!this.menuPick) this.closeMenu();
  }
  /** Closes the menu once what keeps it open (walking away, a cat bolting) no longer holds. */
  closeIfLeft() {
    if (this.menuStay && !this.menuStay()) this.closeMenu();
  }

  // naming a pet: a text field in the menu; Enter saves, Esc cancels, and game keys don't fire while you type
  openRename = (p: Pet) => {
    const { kmenu, doc, toast } = this.g;
    this.openMenu(
      'pets',
      '”Va ska ' + esc(p.name) + ' heta?”',
      [
        [MenuKey.OK, 'Spara'],
        [MenuKey.NO, 'Avbryt'],
      ],
      k => {
        const n = this.nameIn!.value;
        this.nameIn = null;
        if (k === MenuKey.OK && n.trim()) toast('”' + p.rename(n) + '. Dä ä ett fint namn, dä.”', 2.5);
      },
    );
    const nameIn = doc.createElement('input');
    this.nameIn = nameIn;
    this.downInName.clear();
    nameIn.type = 'text';
    nameIn.value = p.name;
    nameIn.setAttribute('aria-label', 'Name');
    nameIn.autocomplete = 'off';
    nameIn.spellcheck = false;
    kmenu.querySelector('p')!.after(nameIn);
    nameIn.focus();
    nameIn.select();
  };

  // the menus see each key first: typing a pet's name, the menu's number keys and Esc, P for your pets
  menuKey = (e: KeyboardEvent) => {
    const { kmenu, canvas, hasPets, openPets } = this.g,
      { nameIn } = this;
    if (nameIn && e.target === nameIn) {
      if (e.isComposing) return true;
      // a key held since before the field opened (a number for the weapon wheel, the one that chose Byt namn) types nothing
      if (!e.repeat) this.downInName.add(e.code);
      else if (!this.downInName.has(e.code)) {
        e.preventDefault();
        return true;
      }
      if (OK_KEYS.includes(e.code) || e.code === CLOSE_KEY) {
        e.preventDefault();
        this.menuChoose(e.code === CLOSE_KEY ? MenuKey.NO : MenuKey.OK);
        canvas.focus();
      }
      return true;
    } // typing a name
    if (!kmenu.hidden) {
      const n = NUMBER_KEY.exec(e.code);
      // a number key's repeat picks nothing: it was held since before the menu opened, for a control that shares it
      if (n && e.repeat) {
        e.preventDefault();
        return true;
      }
      const b = n && kmenu.querySelectorAll('button')[+n[1] - 1];
      if (e.code === CLOSE_KEY || (b && b.dataset.k !== MenuKey.NO)) {
        e.preventDefault();
        this.menuChoose(e.code === CLOSE_KEY ? MenuKey.NO : b!.dataset.k!);
        return true;
      }
      if (
        OK_KEYS.includes(e.code) &&
        !kmenu.contains(e.target as Node) &&
        kmenu.querySelector('[data-k="' + MenuKey.OK + '"]')
      ) {
        e.preventDefault();
        this.menuChoose(MenuKey.OK);
        return true;
      }
    } // Enter is labelled on Spara, so it saves wherever focus is
    // not with Ctrl or ⌘ held: Ctrl+P and ⌘P stay the browser's Print. Option is crouch's on a Mac, so P opens them then
    if (e.code === PETS_KEY && !e.repeat && hasPets && !e.ctrlKey && !e.metaKey) {
      if (this.kind === 'pets') this.closeMenu();
      else openPets();
      return true;
    }
    return kmenu.contains(e.target as Node); // Enter / Space on a focused menu button: let the button's own click handle it
  };
}

/** Escapes text, such as a pet's name, for the menu's HTML. */
export const esc = (t: string) => t.replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
