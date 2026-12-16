// The menu's tabs (#1471; docs/plans/panels.md, "The menu: one screen with tabs"), by id: the address (?menu=) and the
// test hook name them. Plain data; the pause menu (pause-menu.ts) shows them.

/** The menu's tabs. Later work adds to it (the bag, Friends in the multiplayer lab). Kebab-case, as the address shows them. */
export const MenuTab = { PLAY: 'play', SETTINGS: 'settings', HELP: 'help', ABOUT: 'about' } as const;
export type MenuTab = (typeof MenuTab)[keyof typeof MenuTab];

const TABS: readonly string[] = Object.values(MenuTab);

/** The ids of a tab's button and of its section: the tab bar and the menu both build them, so they can't drift apart. */
export const tabElementId = (tab: MenuTab) => `tab-${tab}`;
export const panelElementId = (tab: MenuTab) => `panel-${tab}`;

/** Whether a value from the address names a tab. */
export const isMenuTab = (value: string | null): value is MenuTab => value !== null && TABS.includes(value);
