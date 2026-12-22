// A heading's id, the one rule for the wiki's #anchors: the Markdown gives each heading its id by it (vite.config.ts), and a
// page's contents list links its headings by it (routes/wiki/[...slug]). The rule GitHub uses too, so an #anchor in docs/
// works on GitHub and on the wiki: lower case, punctuation dropped, spaces to hyphens.

/** A heading's id: `Where to sell` is `where-to-sell`. A page never repeats one: the lore index checks (lore-index.ts). */
export const headingId = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{Nd}\p{Nl}\p{Pc}\p{Alphabetic} -]/gu, '')
    .replace(/ /g, '-');

/** The id of a page's "Linked from" box (routes/wiki/[...slug]): no heading may take it, as the lore index checks. */
export const LINKED_FROM_ID = 'linked-from';

/** The ids every wiki page's layout gives its own elements (routes/wiki/+layout.svelte): the skip link's target and the
 * phone's menu. No heading may take them either. */
export const MAIN_ID = 'main';
export const DRAWER_ID = 'wiki-drawer';

/** Every id a page has before its headings get theirs: the lore index refuses a heading that would repeat one. */
export const PAGE_IDS: readonly string[] = [MAIN_ID, DRAWER_ID, LINKED_FROM_ID];
