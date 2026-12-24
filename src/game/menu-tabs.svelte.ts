// The menu's state (#1471): which tabs there are and which one shows, and the counts its Play tab shows. Page code:
// the pause menu and main.ts fill it, and src/game/ui/Tabs.svelte and PlayPanel.svelte draw it.
import type { Component } from 'svelte';
import type { MenuTab } from './menu-tab';

/** A tab as a bar shows it: its name, and the Lucide icon beside it. Any bar's: the menu's, or a tab's own sub-tabs. */
export interface TabLabel<Id extends string = MenuTab> {
  readonly id: Id;
  readonly title: string;
  readonly icon: Component;
}

/** What a tab bar draws: its tabs, and the one that shows. */
export interface TabsState<Id extends string = MenuTab> {
  readonly list: readonly TabLabel<Id>[];
  readonly selected: Id | null;
}

export class MenuTabs implements TabsState {
  /** in the order the bar shows them */
  list = $state<TabLabel[]>([]);
  /** the tab that shows; null before any is added */
  selected = $state<MenuTab | null>(null);
  /** how many times the menu has opened: a tab that shows the game as it was at that moment reads it afresh on each */
  opens = $state(0);

  /** `tab` if the bar has it, else its first: Friends is added only with the multiplayer lab on, yet ?menu= can name it */
  orFirst(tab: MenuTab): MenuTab | null {
    return this.list.some(t => t.id === tab) ? tab : (this.list[0]?.id ?? null);
  }
}

/** The trisslott's record, as the kiosk's tickets report it. */
interface TrisslottRecord {
  bought: number;
  won: number;
  wonKr: number;
}

/** The counts the Play tab shows, kept as they change: what used to be HUD plates (#1471). */
export class PlayCounts {
  stolen = $state(0);
  /** null until the first treat: the count then shows, as its plate did */
  treats = $state<number | null>(null);
  /** null until the first ticket */
  trisslott = $state<TrisslottRecord | null>(null);
}

/** The mode a gateway put you in (#2211), as the Play tab offers to leave it: its name, or null when you're in none. */
export class ModeNow {
  name = $state<string | null>(null);
}
