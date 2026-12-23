import { describe, expect, it } from 'vitest';
import { MenuTab } from '#game/menu-tab';
import { MenuTabs } from '#game/menu-tabs.svelte';

const tab = (id: MenuTab) => ({ id, title: id, icon: (() => {}) as never });

describe('MenuTabs.orFirst', () => {
  it('gives a tab the bar has, and the first for one it never got, as Friends without the multiplayer lab', () => {
    const tabs = new MenuTabs();
    expect(tabs.orFirst(MenuTab.FRIENDS)).toBeNull(); // nothing to show yet
    tabs.list.push(tab(MenuTab.PLAY), tab(MenuTab.SETTINGS));
    expect(tabs.orFirst(MenuTab.SETTINGS)).toBe(MenuTab.SETTINGS);
    expect(tabs.orFirst(MenuTab.FRIENDS)).toBe(MenuTab.PLAY);
    tabs.list.push(tab(MenuTab.FRIENDS));
    expect(tabs.orFirst(MenuTab.FRIENDS)).toBe(MenuTab.FRIENDS);
  });
});
