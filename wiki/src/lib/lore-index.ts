// The wiki's content: each Markdown file in docs/lore/ is an entry of one kind, its frontmatter checked against that kind
// when the index is built, so a typo fails the build instead of a page. Read-only: the files are the content, and an entry's
// id is its slug (its path in docs/lore/ without .md), which is also its route. No three.js, no DOM, no Vite: lore.ts reads
// the files and builds the index; tests build one by hand. Server only (node:path): a page gets what its load returns.
import { posix } from 'node:path';
import { headingId, PAGE_IDS } from './anchors';
import { folderOf, sectionOf } from './sections';

type Base = {
  slug: string;
  title: string;
  summary?: string;
  tags: string[];
  /** the game's tables the page shows after its prose, by their ids in wiki/src/lib/game-tables.ts */
  tables: string[];
  /** the game's facts the infobox lists first (a place's hours), by their ids in wiki/src/lib/game-tables.ts */
  facts: string[];
  /** the slugs this entry links to */
  links: string[];
  /** the text of the page's own `##` headings, in order, without their Markdown: what its contents list shows */
  headings: string[];
};

/** One file as read from docs/lore/: its slug, its frontmatter (untyped YAML) and its Markdown source. */
export type LoreFile = { slug: string; meta: Record<string, unknown>; source: string };

/** What the frontmatter is checked against that the index can't know itself. */
export type LoreRules = { models: ReadonlySet<string>; tables: ReadonlySet<string>; facts: ReadonlySet<string> };

/** The frontmatter keys every kind takes; a kind adds its own (KINDS), and any other key is a typo or another kind's. */
const BASE_KEYS = ['kind', 'title', 'summary', 'tags', 'tables', 'facts'];

// a heading's text as it reads: a link's words, and no emphasis or code marks
const plainText = (md: string) =>
  md
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[*`]|(?<![\p{L}\p{N}])_|_(?![\p{L}\p{N}])/gu, '') // an underscore inside a word is text, as headingId keeps it
    .trim();

/** A page's Markdown headings of every level, in order: none from its frontmatter or inside a fenced code block. */
function headingsOf(source: string): { level: number; text: string }[] {
  let fence: string | undefined;
  const found: { level: number; text: string }[] = [];
  for (const line of source.replace(/^---\n[\s\S]*?\n---\n/, '').split('\n')) {
    // a fence closes only on the same mark it opened with, at least as long
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1];
    if (mark && (!fence || (mark[0] === fence[0] && mark.length >= fence.length))) {
      fence = fence ? undefined : mark;
      continue;
    }
    const m = !fence && /^ {0,3}(#{1,6})[ \t]+(.+?)(?:[ \t]+#+)?[ \t]*$/.exec(line);
    if (m) found.push({ level: m[1].length, text: plainText(m[2]) });
  }
  return found;
}

/** An error that names the lore file it's about, so a failed build says which page to fix. */
const loreError = (slug: string, problem: string) => new Error(`docs/lore/${slug}.md: ${problem}`);

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every(x => typeof x === 'string');

function optionalString(file: LoreFile, key: string): string | undefined {
  const v = file.meta[key];
  if (v === undefined) return undefined;
  if (typeof v !== 'string') throw loreError(file.slug, `\`${key}\` should be text`);
  return v;
}

function requiredString(file: LoreFile, key: string): string {
  const v = optionalString(file, key);
  if (v === undefined) throw loreError(file.slug, `needs a \`${key}\``);
  return v;
}

/** A point in the game, [x, z] in metres. */
function optionalPoint(file: LoreFile, key: string): [number, number] | undefined {
  const p = file.meta[key];
  if (p === undefined) return undefined;
  if (!(Array.isArray(p) && p.length === 2 && p.every(n => typeof n === 'number' && Number.isFinite(n))))
    throw loreError(file.slug, `\`${key}\` should be [x, z] in metres`);
  return p as [number, number];
}

function strings(file: LoreFile, key: string): string[] {
  const v = file.meta[key];
  if (v === undefined) return [];
  if (!isStrings(v)) throw loreError(file.slug, `\`${key}\` should be a list of text`);
  return v;
}

/** A 3D `model` by its name in wiki/src/lib/npc-models.ts. What a character says stays in the game's code. */
function optionalModel(file: LoreFile, rules: LoreRules): { model?: string } {
  const model = optionalString(file, 'model');
  if (model !== undefined && !rules.models.has(model))
    throw loreError(file.slug, `no 3D model "${model}" in wiki/src/lib/npc-models.ts`);
  return { model };
}

/** The relative .md links of a page, as the slugs they point to. */
function linksOf(slug: string, source: string): string[] {
  const out = new Set<string>();
  for (const [, url] of source.matchAll(/\]\(([^)#\s]+\.md)(?:#[^)]*)?\)/g)) {
    if (/^[a-z]+:/i.test(url)) continue;
    out.add(posix.normalize(posix.join(posix.dirname(slug), url)).slice(0, -'.md'.length));
  }
  return [...out];
}

/**
 * The kinds of page, each defined here and nowhere else: the `label` its header shows, the frontmatter `keys` it adds to
 * BASE_KEYS, `parse`, which checks those and returns them typed, and `hasInfobox`, whether an entry has what its infobox
 * shows. A new kind is an entry here and a branch in kinds/Infobox.svelte, which tsc asks for.
 */
const KINDS = {
  /**
   * A place in Vrigstad: `position` is where it is in the game, in metres from Torget (x east, z south), and the map's pin.
   * `start` is where "Drive here" puts you, when that isn't the position: a lake's position is in the water.
   */
  place: {
    label: 'Place',
    keys: ['position', 'start'],
    parse(file: LoreFile): { position?: [number, number]; start?: [number, number] } {
      const position = optionalPoint(file, 'position');
      const start = optionalPoint(file, 'start');
      // the infobox, and with it "Drive here", shows only for a place with a position
      if (start && !position) throw loreError(file.slug, '`start` needs a `position`, the place it starts you near');
      return { position, start };
    },
    hasInfobox: (e: { position?: unknown }) => e.position !== undefined,
  },
  /** A person. */
  character: {
    label: 'Character',
    keys: ['model'],
    parse: optionalModel,
    hasInfobox: (e: { model?: unknown }) => e.model !== undefined,
  },
  /** An animal of Vrigstad's. */
  animal: {
    label: 'Animal',
    keys: ['model'],
    parse: optionalModel,
    hasInfobox: (e: { model?: unknown }) => e.model !== undefined,
  },
  /** Prose with nothing kind-specific: what an entry without a `kind` is. */
  note: { label: undefined, keys: [], parse: () => ({}), hasInfobox: () => false },
} satisfies Record<
  string,
  {
    label: string | undefined;
    keys: readonly string[];
    parse(file: LoreFile, rules: LoreRules): object;
    hasInfobox(entry: never): boolean;
  }
>;

export type Kind = keyof typeof KINDS;
/** An entry of each kind: what every entry has, its kind, and what its kind's `parse` returns. */
export type Entry = { [K in Kind]: Base & { kind: K } & ReturnType<(typeof KINDS)[K]['parse']> }[Kind];

const isKind = (kind: unknown): kind is Kind => typeof kind === 'string' && Object.hasOwn(KINDS, kind);

/** What a page's header calls an entry's kind, if anything. */
export const kindLabel = (entry: Entry): string | undefined => KINDS[entry.kind].label;
/** Whether the entry has what its kind's infobox shows: a place its position, a character their model. */
export const hasInfobox = (entry: Entry): boolean =>
  entry.facts.length > 0 || (KINDS[entry.kind].hasInfobox as (e: Entry) => boolean)(entry);

/** A file as an entry of its kind; throws, naming the file, on frontmatter its kind can't use. */
export function parseEntry(file: LoreFile, rules: LoreRules): Entry {
  const { slug, meta, source } = file;
  // one folder deep: a folder is a section of the wiki (sections.ts), and a folder inside one would be a section of its own
  if (slug.split('/').length > 2)
    throw loreError(slug, 'is more than one folder deep; a page goes in docs/lore/ or in one folder of it');
  const kind = meta.kind ?? 'note';
  if (!isKind(kind))
    throw loreError(
      slug,
      `unknown kind "${String(kind)}"; the wiki knows ${Object.keys(KINDS).join(', ')} (wiki/src/lib/lore-index.ts)`,
    );
  const known = [...BASE_KEYS, ...KINDS[kind].keys];
  for (const key of Object.keys(meta))
    if (!known.includes(key))
      throw loreError(
        slug,
        `\`${key}\` isn't a key for kind ${kind}; it takes ${known.map(k => `\`${k}\``).join(', ')}`,
      );
  const headings = headingsOf(source);
  const base: Base = {
    slug,
    // always from the frontmatter: the page's header shows it as the page's one h1
    title: requiredString(file, 'title'),
    summary: optionalString(file, 'summary'),
    tags: strings(file, 'tags'),
    tables: strings(file, 'tables'),
    facts: strings(file, 'facts'),
    links: linksOf(slug, source),
    headings: headings.filter(h => h.level === 2).map(h => h.text),
  };
  for (const [ids, known, what] of [
    [base.tables, rules.tables, 'table'],
    [base.facts, rules.facts, 'fact'],
  ] as const)
    for (const [i, id] of ids.entries()) {
      if (!known.has(id)) throw loreError(slug, `no game ${what} "${id}" in wiki/src/lib/game-tables.ts`);
      if (ids.indexOf(id) !== i) throw loreError(slug, `the game ${what} "${id}" is listed twice`);
    }
  // every heading's id and every table's (which its heading takes) once on the page: the Markdown would number a repeat
  // (`prices-1`), and the contents list would link the wrong one. The page's own ids (its main, its menu, its "Linked from" box) are taken already
  const ids = new Set<string>([...PAGE_IDS, ...base.tables]);
  for (const { text } of headings) {
    const id = headingId(text);
    if (ids.has(id))
      throw loreError(
        slug,
        `the heading "${text}" has the id "${id}", which another heading, a game table or the page itself has too`,
      );
    ids.add(id);
  }
  // the kind's own fields, checked by the kind; `kind` says which member of Entry they make
  return { ...base, kind, ...KINDS[kind].parse(file, rules) } as Entry;
}

/** The lore, built once from its files and then queried. */
export class LoreIndex {
  private readonly entries: readonly Entry[];
  private readonly bySlug: ReadonlyMap<string, Entry>;

  constructor(files: readonly LoreFile[], rules: LoreRules) {
    this.entries = files.map(f => parseEntry(f, rules)).sort((a, b) => a.title.localeCompare(b.title, 'sv'));
    this.bySlug = new Map(this.entries.map(e => [e.slug, e]));
  }

  /** Every entry, by title. */
  get all(): readonly Entry[] {
    return this.entries;
  }

  get(slug: string): Entry | undefined {
    return this.bySlug.get(slug);
  }

  /** The entries of a kind and, optionally, of a section's folder (`places`), by title. */
  find<K extends Kind>(query: { kind: K; folder?: string }): Extract<Entry, { kind: K }>[];
  find(query?: { folder?: string }): Entry[];
  find(query: { kind?: Kind; folder?: string } = {}): Entry[] {
    return this.entries.filter(
      e =>
        (query.kind === undefined || e.kind === query.kind) &&
        (query.folder === undefined || folderOf(e.slug) === query.folder),
    );
  }

  /** The entries that link to this one: links are one-way in Markdown, so the wiki works out the other direction. */
  backlinks(slug: string): Entry[] {
    return this.entries.filter(e => e.links.includes(slug));
  }

  /** The entries by section, in the sidebar's order (sections.ts). */
  sections(): { folder: string; label: string; entries: Entry[] }[] {
    const folders = [...new Set(this.entries.map(e => folderOf(e.slug)))];
    return folders
      .map(folder => ({ folder, ...sectionOf(folder), entries: this.find({ folder }) }))
      .sort((a, b) => a.rank - b.rank || a.folder.localeCompare(b.folder, 'sv'))
      .map(({ folder, label, entries }) => ({ folder, label, entries }));
  }
}
