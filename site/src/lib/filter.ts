// The sidebar's filter (routes/wiki/+layout.svelte): which of the wiki's pages a few typed words find, by their title, summary
// and tags. Letters match without their accents, so "plat" finds Plåt-Pelle on a keyboard without å.

/** What the filter reads of a page. */
export type Filterable = { title: string; summary?: string; tags?: readonly string[] };

/** Text as the filter compares it: lower case, accents off (å to a, é to e). */
const fold = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Whether a page has every word of the query somewhere in its title, summary or tags; an empty query finds every page. */
export function matchesFilter(query: string, page: Filterable): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const text = fold([page.title, page.summary ?? '', ...(page.tags ?? [])].join(' '));
  return words.every(w => text.includes(w));
}

/** The letter that, held with ⌘ on a Mac or Ctrl elsewhere, puts the keyboard in the filter from anywhere on a page. */
const FILTER_KEY = 'K';

/** The filter's shortcut on a Mac or elsewhere: as the hint beside the box shows it, and as `aria-keyshortcuts` names it. */
export const filterShortcut = (isMac: boolean) =>
  isMac
    ? { hint: `⌘${FILTER_KEY}`, aria: `Meta+${FILTER_KEY}` }
    : { hint: `Ctrl ${FILTER_KEY}`, aria: `Control+${FILTER_KEY}` };

/**
 * Whether a key press is the filter's shortcut: the letter with ⌘ on a Mac, with Ctrl elsewhere, and no other modifier. A
 * keyboard without Latin letters (Russian, Greek) is read by where the key is, the K of a QWERTY layout.
 */
export function isFilterShortcut(
  e: Pick<KeyboardEvent, 'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'>,
  isMac: boolean,
): boolean {
  const letter = /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : e.code.replace(/^Key/, '');
  return (
    letter === FILTER_KEY && (isMac ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey) && !e.altKey && !e.shiftKey
  );
}
