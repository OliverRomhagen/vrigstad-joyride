<script lang="ts">
import { LINKED_FROM_ID } from '#lib/anchors';
import Head from '#lib/Head.svelte';
import Infobox from '#lib/kinds/Infobox.svelte';
import PageHead from '#lib/PageHead.svelte';
import { resolve } from '$app/paths';

let { data } = $props();
const entry = $derived(data.entry);

// a stacked table (its rules are in this page's <style>) shows its rows as flex boxes on a phone, and some browsers then stop reading it as a table: its
// roles, said outright, keep it one for a screen reader. Only there: elsewhere they would repeat what the elements say.
const stackedRole = (t: { endsWithSentence?: boolean }, role: string) => (t.endsWithSentence ? role : undefined);
</script>

<Head title={entry.title} description={entry.summary} />

<nav class="crumbs" aria-label="Breadcrumb">
  <a href="{resolve('/(site)/wiki')}/">Wiki</a>
  {#if data.section}
    <span aria-hidden="true">/</span><span>{data.section}</span>
  {/if}
</nav>

<article class={{ 'has-box': data.hasInfobox }}>
  <div class="head"><PageHead label={data.label} title={entry.title} summary={entry.summary} tags={entry.tags} /></div>

  {#if data.hasInfobox}
    <div class="box"><Infobox {entry} facts={data.facts} /></div>
  {/if}

  <div class="prose">
    {#if data.contents.length}
      <nav class="contents" aria-label="On this page">
        <ul>
          {#each data.contents as c (c.id)}
            <li><a href="#{c.id}">{c.text}</a></li>
          {/each}
        </ul>
      </nav>
    {/if}
    {#if data.Page}
      <data.Page />
    {/if}
    <!-- the game's own numbers, read from its code when the wiki was built: after the prose, each under its own heading
         (docs/README.md). A table's headings, rows and cells never change in the page, so their each blocks have no key:
         nothing in a table is sure to be unique. -->
    {#each data.tables as t (t.id)}
      <section>
        <h2 id={t.id}>{t.title}</h2>
        <div class="table-wrap">
          <table class={['data-table', 'game-table', { stacked: t.endsWithSentence }]} role={stackedRole(t, 'table')}>
            <thead role={stackedRole(t, 'rowgroup')}>
              <tr role={stackedRole(t, 'row')}>
                {#each t.head as heading}
                  <th role={stackedRole(t, 'columnheader')}>{heading}</th>
                {/each}
              </tr>
            </thead>
            <tbody role={stackedRole(t, 'rowgroup')}>
              {#each t.rows as [name, ...cells]}
                <tr role={stackedRole(t, 'row')}>
                  <th scope="row" role={stackedRole(t, 'rowheader')}>{name}</th>
                  {#each cells as cell}
                    <td role={stackedRole(t, 'cell')}>{cell}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if t.note}
          <p class="muted">{t.note}</p>
        {/if}
      </section>
    {/each}
    <!-- in the prose's column, so it is as wide as the text above it -->
    {#if data.backlinks.length}
      <aside class="backlinks" aria-labelledby={LINKED_FROM_ID}>
        <h2 id={LINKED_FROM_ID}>Linked from</h2>
        <ul>
          {#each data.backlinks as b (b.slug)}
            <li><a href={resolve('/(site)/wiki/[...slug]', { slug: b.slug })}>{b.title}</a></li>
          {/each}
        </ul>
      </aside>
    {/if}
  </div>
</article>
<style>
.crumbs {
  font-size: 0.875rem;
  color: var(--cream); /* the muted grey reads at only 4:1 this near the sky */
  display: flex;
  gap: 6px;
  margin-bottom: 8px;
}
/* cream too: on a phone the crumbs sit higher, where the gold reads at only 4.3:1 */
.crumbs a {
  color: var(--cream);
}

/* a page with an infobox: the box beside the prose, as on any wiki; across the page above it on a narrower screen */
.has-box {
  display: grid;
  grid-template: "head head" auto "prose box" 1fr / minmax(0, 1fr) 18.75rem;
  gap: 0 36px;
  align-items: start;
}
.head {
  grid-area: head;
}
.box {
  grid-area: box;
}
.has-box .prose {
  grid-area: prose;
}
/* the prose is the page's Markdown, a component of its own */
.has-box .prose > :global(:first-child),
.has-box .contents + :global(*) {
  margin-top: 0;
}
@media (width <= 68.75em) {
  .has-box {
    grid-template: "head" auto "box" auto "prose" 1fr / minmax(0, 1fr);
  }
  .box {
    margin-bottom: 24px;
    max-width: 68ch;
  }
}

/* the page's headings and tables as one line of links, under its summary; wraps on a phone */
.contents ul {
  display: flex;
  flex-wrap: wrap;
  gap: 0 16px;
  margin: 0 0 16px;
  padding: 0;
  list-style: none;
  font-size: 0.9375rem;
}
/* each link a 44 px target: a list of links to tap, not words in a sentence */
.contents a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}

/* a table's note: a sentence under it, with no last line of one word */
.muted {
  text-wrap: pretty;
}

/* the pages that link here, on one line under the prose: "Linked from: Torget · Slättsjön" */
.backlinks {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 4px 10px;
  margin-top: 48px;
  padding: 10px 16px;
  background: var(--panel);
  border: 1.5px solid var(--ink);
  border-radius: 10px;
  box-shadow: var(--ink-lift);
  max-width: 68ch;
}
.backlinks h2 {
  font: 600 0.875rem var(--font);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
  margin: 0;
}
.backlinks h2::after {
  content: ":";
  /* biome-ignore lint/suspicious/noDuplicateProperties: the line above is the fallback for a browser without alt text (Firefox before 128, Safari before 17.4), which drops this one */
  content: ":" / "";
}
.backlinks ul {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 0;
  margin: 0;
  padding: 0;
  list-style: none;
}
/* a dot between two links, not read aloud: a list already says where one ends */
.backlinks li + li::before {
  content: "·";
  /* biome-ignore lint/suspicious/noDuplicateProperties: the same fallback; without it the links would run together */
  content: "·" / "";
  margin: 0 8px;
  color: var(--muted);
}

/* a game table: its cells after the row's name are numbers (a price, a chance), lined up
   on the right with digits of one width; a stacked table's last cell is its sentence, which reads from the left. Not every
   .data-table: the garage's car table has names and paint swatches in its cells */
.game-table :is(td, thead th:not(:first-child)) {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.game-table.stacked :is(td, thead th):last-child {
  text-align: left;
}
/* a table whose last column is a sentence, on a phone: each row a block, its name and numbers on one line and the sentence
   under them at the full width, instead of a column a few words wide. The headings stay for a screen reader, and the
   table's roles, said outright in its markup, keep it a table */
@media (width <= 30em) {
  .data-table.stacked thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  .data-table.stacked tr {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 12px;
    padding: 10px 0;
    border-bottom: 1px solid var(--line);
  }
  .data-table.stacked :is(th, td) {
    padding: 0;
    border: 0;
  }
  .data-table.stacked tbody th {
    flex: 1;
  }
  .data-table.stacked td:last-child {
    flex-basis: 100%;
    min-width: 0;
  }
}
</style>
