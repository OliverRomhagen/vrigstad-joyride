// The menu's tabs (#1471; docs/plans/panels.md, "The menu: one screen with tabs"), by id: the address (?menu=) and the
// test hook name them. Plain data; the pause menu (pause-menu.ts) shows them.

/**
 * The menu's tabs. Later work adds to it (the bag). Kebab-case, as the address shows them. Friends is there only with the
 * multiplayer lab on; a tab the menu never added opens its first instead.
 */
export const MenuTab = {
  PLAY: 'play',
  SETTINGS: 'settings',
  LAB: 'lab',
  HELP: 'help',
  ABOUT: 'about',
  FRIENDS: 'friends',
} as const;
export type MenuTab = (typeof MenuTab)[keyof typeof MenuTab];

/** The Lab tab's title, which a lab gateway's tag in the E prompt repeats (gateways.ts), so the two can't drift apart. */
export const LAB_TAB_TITLE = 'Lab';

const TABS: readonly string[] = Object.values(MenuTab);

/** The ids of a tab's button and of its section: the tab bar and the menu both build them, so they can't drift apart. */
export const tabElementId = (tab: MenuTab) => `tab-${tab}`;
export const panelElementId = (tab: MenuTab) => `panel-${tab}`;

/** A tab bar's size: the menu's own, or a tab's sub-tabs, a smaller row at its top (Settings' groups). */
export const TabSize = { MAIN: 'main', SUB: 'sub' } as const;
export type TabSize = (typeof TabSize)[keyof typeof TabSize];

/** Whether a value from the address names a tab. */
export const isMenuTab = (value: string | null): value is MenuTab => value !== null && TABS.includes(value);
