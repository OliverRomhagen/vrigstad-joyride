// The menu's tab bar (#1471): which tabs there are and which one shows. Page code: the pause menu fills it, and
// src/game/ui/Tabs.svelte draws it.
import type { Component } from 'svelte';
import type { MenuTab } from './menu-tab';

/** A tab as the bar shows it: its name, and the Lucide icon beside it. */
export interface TabLabel {
  readonly id: MenuTab;
  readonly title: string;
  readonly icon: Component;
}

export class MenuTabs {
  /** in the order the bar shows them */
  list = $state<TabLabel[]>([]);
  /** the tab that shows; null before any is added */
  selected = $state<MenuTab | null>(null);
}
