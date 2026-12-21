// A heading's id, the one rule for the wiki's #anchors: the Markdown gives each heading its id by it (vite.config.ts), and a
// page's contents list links its headings by it (routes/wiki/[...slug]). The rule GitHub uses too, so an #anchor in docs/
// works on GitHub and on the wiki: lower case, punctuation dropped, spaces to hyphens.

/** A heading's id: `Where to sell` is `where-to-sell`. A page that repeats a heading numbers the later ones (`uniqueIds`). */
export const headingId = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{Nd}\p{Nl}\p{Pc}\p{Alphabetic} -]/gu, '')
    .replace(/ /g, '-');

/** The ids of a page's headings in order, the second of two alike as `-1`, as the Markdown numbers them. */
export function uniqueIds(texts: readonly string[]): string[] {
  const seen = new Map<string, number>();
  return texts.map(text => {
    const id = headingId(text),
      n = seen.get(id);
    seen.set(id, (n ?? -1) + 1);
    return n === undefined ? id : `${id}-${n + 1}`;
  });
}
