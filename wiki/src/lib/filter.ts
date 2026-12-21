// The sidebar's filter (routes/wiki/+layout.svelte): which of the wiki's pages a few typed words find, by their title, summary
// and tags. Letters match without their accents, so "plat" finds Plåt-Pelle on a keyboard without å.

/** The key that puts the keyboard in the filter from anywhere on a page, and the hint beside the box that says so. */
export const FILTER_KEY = '/';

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
