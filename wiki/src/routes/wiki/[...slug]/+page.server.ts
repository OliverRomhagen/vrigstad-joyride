import { error } from '@sveltejs/kit';
import { uniqueIds } from '#lib/anchors';
import { GAME_FACTS, GAME_TABLES } from '#lib/game-tables';
import { lore } from '#lib/lore';
import { hasInfobox, kindLabel } from '#lib/lore-index';
import { folderOf, sectionOf } from '#lib/sections';
import type { EntryGenerator, PageServerLoad } from './$types';

export const entries: EntryGenerator = () => lore.all.map(e => ({ slug: e.slug }));

// a page lists its contents at the top once it has this many headings and tables: below it, the page is short enough to scroll
const CONTENTS_FROM = 3;

export const load: PageServerLoad = ({ params }) => {
  const entry = lore.get(params.slug);
  if (!entry) error(404, `No page at ${params.slug}`);
  const folder = folderOf(entry.slug);
  // a table's heading takes the table's id as its own: a game table's id is kebab-case, as a heading's is
  const tables = entry.tables.map(id => ({ id, ...GAME_TABLES[id]() }));
  const contents = [
    ...uniqueIds(entry.headings).map((id, i) => ({ id, text: entry.headings[i] })),
    ...tables.map(t => ({ id: t.id, text: t.title })),
  ];
  return {
    entry,
    // worked out here: the lore index is server only, and the page gets plain data
    label: kindLabel(entry),
    hasInfobox: hasInfobox(entry),
    section: folder ? sectionOf(folder).label : undefined,
    tables,
    facts: entry.facts.map(id => GAME_FACTS[id]()),
    contents: contents.length >= CONTENTS_FROM ? contents : [],
    backlinks: lore.backlinks(entry.slug).map(({ slug, title }) => ({ slug, title })),
  };
};
