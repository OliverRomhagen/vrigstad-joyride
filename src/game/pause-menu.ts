// The menu (#78, #1471; docs/plans/panels.md, "The menu: one screen with tabs"): Esc, or the Menu button, stops the
// game and shows one screen with tabs, Play, Settings, Help and About, where the pause card was. DOM over the canvas.
// Each tab is a panel (Panel, panels.svelte.ts) that mounts itself into its own section; the bar is Tabs.svelte. The
// header names the open tab, and Resume stays in one place whichever is open.
import { flushSync, mount } from 'svelte';
import type { Input } from './input';
import { MenuTab, panelElementId, tabElementId } from './menu-tab';
import { MenuTabs, type TabLabel } from './menu-tabs.svelte';
import { type Panel, PanelId, PanelKind, type Panels } from './panels.svelte';
import type { GameState } from './state';
import Tabs from './ui/Tabs.svelte';

/** Where the menu remembers it has been opened once, so a first-time player gets Help first and nobody gets it again. */
const MENU_SEEN_KEY = 'vrigstad-joyride.menu-seen';

/** What the menu reads from the rest of the game. */
export interface PauseMenuDeps {
  root: HTMLElement; // #pause
  resumeEl: HTMLElement; // Resume, in the same place on every tab
  tabsEl: HTMLElement; // where the tab bar goes
  panelsEl: HTMLElement; // where each tab's section goes
  titleEl: HTMLElement; // the header's name of the open tab
  subtitleEl: HTMLElement; // and its line under it, empty for a tab without one
  canvas: Pick<HTMLElement, 'focus'>;
  behind: Pick<HTMLElement, 'inert'>[]; // the HUD and menus under the panel: Tab and clicks can't reach them while it's open
  game: Pick<GameState, 'started' | 'paused'>;
  readonly input: Pick<Input, 'releaseKeys'>;
  panels: Pick<Panels, 'register' | 'open' | 'close'>; // frees the cursor while it's open
  /** localStorage, or null where site data is blocked: a getter, since reading it can throw */
  storage(): Pick<Storage, 'getItem' | 'setItem'> | null;
}

/** A tab of the menu: a panel, with the icon its tab shows and, if it has one, a line under its name in the header. */
export type MenuPanel = Panel<MenuTab> &
  Pick<TabLabel, 'icon'> & {
    /** read each time the tab shows, as the game is then: Play's says where you are */
    subtitle?(): string;
  };

export class PauseMenu {
  private readonly g: PauseMenuDeps;
  /** the bar's state; its count of openings tells a tab to read the game afresh */
  readonly tabs = new MenuTabs();
  private readonly sections = new Map<MenuTab, HTMLElement>();
  private readonly panelsByTab = new Map<MenuTab, MenuPanel>();

  constructor(g: PauseMenuDeps) {
    this.g = g;
    g.resumeEl.addEventListener('click', this.resume);
    mount(Tabs, {
      target: g.tabsEl,
      props: { tabs: this.tabs, select: this.select, label: 'Menu', tabId: tabElementId, panelId: panelElementId },
    });
    g.panels.register({
      id: PanelId.PAUSE,
      kind: PanelKind.SCREEN,
      needsCursor: true,
      takeKey: this.key,
      close: this.resume,
    });
  }

  get isOpen() {
    return !this.g.root.hidden;
  }

  /** The tab that shows while the menu is open; null while it's closed. */
  get tab() {
    return this.isOpen ? this.tabs.selected : null;
  }

  /** Adds a tab, after the ones added before it: its panel mounts into a section of its own, hidden until picked. */
  addTab(panel: MenuPanel) {
    const section = this.g.root.ownerDocument.createElement('section');
    section.id = panelElementId(panel.id);
    section.setAttribute('role', 'tabpanel');
    section.setAttribute('aria-labelledby', tabElementId(panel.id));
    section.hidden = this.tabs.list.length > 0;
    this.g.panelsEl.append(section);
    this.sections.set(panel.id, section);
    this.panelsByTab.set(panel.id, panel);
    this.tabs.list.push({ id: panel.id, title: panel.title, icon: panel.icon });
    this.tabs.selected ??= panel.id;
    panel.mount(section);
  }

  /** Shows a tab, open or not. */
  select = (asked: MenuTab) => {
    const tab = this.tabs.orFirst(asked);
    if (!tab) return;
    for (const [id, section] of this.sections) section.hidden = id !== tab;
    this.tabs.selected = tab;
    const panel = this.panelsByTab.get(tab);
    this.g.titleEl.textContent = panel?.title ?? '';
    this.g.subtitleEl.textContent = panel?.subtitle?.() ?? '';
  };

  /**
   * Opens the menu, on `tab` if given; else on Play, and on Help the very first time. lockLost: Esc freed a locked
   * mouse (the browser keeps that Esc), so Resume takes the lock back.
   */
  open(lockLost = false, tab?: MenuTab) {
    const { root, game, input, panels } = this.g;
    if (this.isOpen && lockLost) panels.open(PanelId.PAUSE, true); // a browser that also sends the Esc that freed the lock
    if (!game.started || this.isOpen) return;
    panels.open(PanelId.PAUSE, lockLost);
    game.paused = true;
    input.releaseKeys();
    this.tabs.opens++;
    this.select(tab ?? this.firstTab());
    root.hidden = false;
    for (const el of this.g.behind) el.inert = true;
    // the bar draws a new tab on Svelte's next flush, and a replayed Start tap can open the menu before it has
    flushSync();
    if (this.tabs.selected) root.querySelector<HTMLElement>(`#${tabElementId(this.tabs.selected)}`)?.focus();
  }

  resume = () => {
    const { root, game, canvas, panels } = this.g;
    root.hidden = true;
    for (const el of this.g.behind) el.inert = false;
    game.paused = false;
    canvas.focus();
    panels.close(PanelId.PAUSE); // locks the mouse again if it was locked before
  };

  // Help the first time ever, then Play. Where site data is blocked, Play: Help on every open would nag
  private firstTab(): MenuTab {
    try {
      const storage = this.g.storage();
      if (!storage || storage.getItem(MENU_SEEN_KEY)) return MenuTab.PLAY;
      storage.setItem(MENU_SEEN_KEY, '1');
      return MenuTab.HELP;
    } catch {
      return MenuTab.PLAY;
    }
  }

  /** Sees each key first while open: Esc resumes, the game keys wait. True when the menu took the key. */
  private key = (e: KeyboardEvent) => {
    if (!this.isOpen) return false;
    if (e.code === 'Escape' && !e.repeat) {
      e.preventDefault();
      this.resume();
    }
    return true;
  };
}

/** Opens the menu on Play when the tab is hidden, so the police can't catch you while you're away (#78). */
export function pauseWhenHidden(doc: Pick<Document, 'addEventListener' | 'hidden'>, pause: Pick<PauseMenu, 'open'>) {
  doc.addEventListener('visibilitychange', () => {
    if (doc.hidden) pause.open(false, MenuTab.PLAY);
  });
}
