// The keys of the menu plate's items that the plate itself knows (menu.ts), apart from it: plain data, so a rules module
// that opens a menu (the pantmaskin's, pant.ts) can name them without the page's DOM.

/** The item keys the plate itself knows: `OK` gets Enter, and `NO`, the last item, gets Esc and closes it. */
export const MenuKey = { OK: 'ok', NO: 'no' } as const;
